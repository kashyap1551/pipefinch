import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page, type Request, type TestInfo } from "@playwright/test";
import { UI } from "../app/wording";
import { demoEmail } from "../lib/demo/emails";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLES } from "../lib/demo/examples";
import { preparedDraft, readPrepared } from "../lib/demo/prepared";
import { emailLookupFor } from "../lib/email/lookup";
import { record, type Severity } from "./findings";
import { LIVE_URL, LOCAL_URL } from "./targets";

// PF-64: the real site, read only, at 1440 by 900 and at 390 by 844. Every request that is not a read is aborted before it leaves the
// browser, and so is every call to the site's own API: nothing here can write to the live site or spend a call. Never pressed: "Send to
// my CRM", "Delete everything", anything that saves in Settings, "Add to outreach", and "Find email" or "Draft first email" on a lead
// that has no prepared answer. The leads are invented. No access code is typed.

const PAGES = [
  { name: "home", path: "/" },
  { name: "find leads with the US example", path: "/start?example=US" },
  { name: "leads", path: "/results" },
  { name: "saved lists", path: "/workspace" },
  { name: "outreach", path: "/outreach" },
  { name: "import CSV (opened only)", path: "/import" },
  { name: "settings (read only)", path: "/settings" },
  { name: "privacy", path: "/privacy" },
  { name: "plans", path: "/plans" },
];

const FIRST_VALUE_SLOW_SECONDS = 5;
const QA_ROUND_SECONDS = 1.4; // PF-61, local production build

/** Runs one check, records it with its evidence, and remembers a failed "block" check so that the test can fail at its end. */
function checks(info: TestInfo) {
  const failedBlocks: string[] = [];
  return {
    async run(check: string, severity: Severity, fn: () => Promise<string | void>) {
      try {
        record({ project: info.project.name, check, severity, ok: true, evidence: (await fn()) || "ok" });
      } catch (error) {
        const evidence = (error as Error).message.split("\n").find((line) => line.trim()) ?? String(error);
        record({ project: info.project.name, check, severity, ok: false, evidence: evidence.slice(0, 1200) });
        if (severity === "block") failedBlocks.push(check);
      }
    },
    finish: () => expect(failedBlocks, "checks that must pass").toEqual([]),
  };
}

/** What a page did while it was open: requests of ours that failed or were refused, other hosts, and console errors. */
function watchLive(page: Page) {
  const own: string[] = [];
  const blocked: string[] = [];
  const outside = new Set<string>();
  const errors: string[] = [];
  const ignored: string[] = [];
  const asked: string[] = [];
  const demoSearches: string[] = [];
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const from = m.location().url;
    const text = m.text().replace(/\s+/g, " ").slice(0, 160);
    if (from && !from.startsWith(LIVE_URL) && !from.startsWith(LOCAL_URL)) ignored.push(`${text} (from ${new URL(from).host})`);
    else errors.push(text);
  });
  page.on("pageerror", (e) => errors.push(`page: ${e.message.slice(0, 160)}`));
  page.on("response", (r) => {
    if (r.url().startsWith(LIVE_URL) && r.status() >= 400) own.push(`${r.status()} ${new URL(r.url()).pathname}`);
  });
  page.on("requestfailed", (r) => {
    if (r.url().startsWith(LIVE_URL) && !blocked.includes(`${r.method()} ${new URL(r.url()).pathname}`)) own.push(`failed ${new URL(r.url()).pathname}: ${r.failure()?.errorText}`);
  });
  const ready = page.route("**/*", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.url().startsWith(LIVE_URL)) {
      asked.push(`${request.method()} ${url.pathname}`);
      if (isDemoSearch(request)) {
        // The one request let through that is not a read: what "Confirm" sends for an example profile. Without an access code or a key
        // the server answers it with the invented leads of that example and calls no lead database (lib/search/service.ts, loadLeads).
        demoSearches.push(`${request.method()} ${url.pathname}`);
        return route.continue();
      }
      if (!["GET", "HEAD"].includes(request.method()) || url.pathname.startsWith("/api/")) {
        blocked.push(`${request.method()} ${url.pathname}`);
        return route.abort();
      }
    } else if (!request.url().startsWith("data:") && !request.url().startsWith("blob:") && !request.url().startsWith(LOCAL_URL)) outside.add(url.host);
    return route.continue();
  });
  return { own, blocked, outside, errors, ignored, asked, demoSearches, ready };
}

/** "Confirm" on an example profile: POST /api/search with a `demoSet`, and no access code and no key in any header. */
function isDemoSearch(request: Request): boolean {
  if (request.method() !== "POST" || new URL(request.url()).pathname !== "/api/search") return false;
  if (Object.keys(request.headers()).some((name) => /access|key|authorization|cookie/i.test(name))) return false;
  try {
    return typeof JSON.parse(request.postData() ?? "").demoSet === "string";
  } catch {
    return false;
  }
}

const picture = (page: Page, name: string, info: TestInfo) =>
  page.screenshot({ path: `screenshots/pf-64/${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${info.project.name}.jpg`, type: "jpeg", quality: 70, animations: "disabled" });

const settled = (page: Page) =>
  page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect!.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));

async function axeOf(page: Page) {
  await settled(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  const words = (list: typeof violations) => list.map((v) => `${v.id} (${v.nodes.length})`).join(", ");
  const critical = violations.filter((v) => v.impact === "critical");
  const serious = violations.filter((v) => v.impact === "serious");
  return { critical, serious, words, total: violations.length, other: violations.length - critical.length - serious.length };
}

for (const { name, path } of PAGES) {
  test(`${name}: loads, no errors, accessible`, async ({ page }, info) => {
    const c = checks(info);
    const watched = watchLive(page);
    await watched.ready;
    await c.run(`${name}: loads with status 200, no failed request to the site's own host`, "block", async () => {
      const response = await page.goto(path, { waitUntil: "networkidle" });
      const status = response?.status() ?? 0;
      expect(status, "status").toBe(200);
      expect(watched.own, "requests of the site's own host that failed").toEqual([]);
      expect(watched.blocked, "requests that were not reads (aborted)").toEqual([]);
      return `status ${status}, ${watched.asked.length} requests to the site, none failed, none aborted`;
    });
    await c.run(`${name}: no console errors, no other host`, "fix", async () => {
      expect(watched.errors, "console errors and page errors").toEqual([]);
      expect([...watched.outside], "requests to other hosts").toEqual([]);
      return watched.ignored.length ? `0 errors; ignored third-party noise: ${watched.ignored.join(" | ")}` : "0 errors, no third-party request";
    });
    const scan = await axeOf(page);
    await c.run(`${name}: axe, no critical violation`, "block", async () => {
      expect(scan.words(scan.critical), "critical").toBe("");
      return `axe found ${scan.total} violation(s) in all, 0 critical`;
    });
    await c.run(`${name}: axe, no serious violation`, "fix", async () => {
      expect(scan.words(scan.serious), "serious").toBe("");
      return `0 serious (${scan.other} minor or moderate)`;
    });
    await picture(page, name, info);
    c.finish();
  });
}

// The leads the panel steps use: the first of the US example with a prepared draft, and one whose email answer is prepared (nothing is sent).
const US = EXAMPLES.find((example) => example.id === "US")!;
const prepared = readPrepared(JSON.parse(readFileSync("lib/demo/preparedDrafts.json", "utf8")));
const withDraft = EXAMPLE_LEADS.US.find((lead) => preparedDraft(lead, "en", US.description, prepared))!;
const withAddress = EXAMPLE_LEADS.US.find((lead) => !lead.email && emailLookupFor(lead).offered && demoEmail(lead)?.found)!;

const firstLead = (page: Page): Locator => page.getByRole("table", { name: UI.listName }).locator("tbody > tr").first().locator("button[data-name]");

/** Home, "Try the demo", "Confirm": the seconds until the first lead is in view. */
async function firstValue(page: Page, origin: string) {
  await page.goto(`${origin}/`, { waitUntil: "networkidle" });
  const started = Date.now();
  await page.getByRole("link", { name: UI.tryDemo }).click();
  const confirm = page.getByRole("button", { name: UI.confirm });
  await expect(confirm, "the next thing to press is in view").toBeInViewport({ ratio: 1 });
  await confirm.click();
  await expect(firstLead(page), "the first lead is in view").toBeInViewport({ ratio: 1 });
  return (Date.now() - started) / 1000;
}

test("the core flow: demo, leads, a lead's panel, its address and its draft, each showing its result in view", async ({ page }, info) => {
  const c = checks(info);
  const watched = watchLive(page);
  await watched.ready;
  await page.goto("/", { waitUntil: "networkidle" });

  const confirm = page.getByRole("button", { name: UI.confirm });
  await c.run("core: 'Try the demo' shows 'Confirm' in view", "block", async () => {
    await page.getByRole("link", { name: UI.tryDemo }).click();
    await expect(confirm).toBeInViewport({ ratio: 1 });
  });
  await c.run("core: 'Confirm' shows the first lead in view", "block", async () => {
    await confirm.click();
    await expect(firstLead(page)).toBeInViewport({ ratio: 1 });
    return `the first lead is in view; ${watched.demoSearches.length} demo search sent (no code, no key), the only request that was not a read`;
  });
  await picture(page, "core leads", info);

  const panel = page.getByRole("dialog", { name: UI.panelName });
  await c.run(`core: a click on ${withDraft.person.fullName} opens the panel with its reasons`, "block", async () => {
    await page.getByRole("button", { name: withDraft.person.fullName, exact: true }).click();
    await expect(panel.getByRole("heading", { level: 2, name: withDraft.person.fullName })).toBeVisible();
    // PF-68: the reasons are folded under a short answer; open the fold, then read the first one.
    await panel.getByText(UI.whyReasonsFold, { exact: true }).click();
    await expect(panel.getByRole("list", { name: UI.whyFit }).getByRole("listitem").first()).toBeVisible();
  });
  await c.run("core: 'Show the record' brings its lines into view", "block", async () => {
    await panel.locator("summary", { hasText: UI.showRecord }).click();
    await expect(panel.locator("[data-record]")).toBeInViewport();
  });
  await picture(page, "core panel", info);

  await c.run("core: 'Draft first email' shows the prepared draft under its heading, in view, with no request to the server", "block", async () => {
    await panel.getByRole("button", { name: UI.draftEmail }).click();
    const draft = panel.getByRole("region", { name: new RegExp(`^(${UI.draftHeading}|${UI.savedDraftFor}) `) });
    const heading = draft.getByRole("heading", { level: 3 });
    await expect(heading).toBeInViewport({ ratio: 1 });
    expect((await heading.boundingBox())!.y, "the heading is in the top third").toBeLessThan(page.viewportSize()!.height / 3);
    await expect(draft.getByText(UI.draftPrepared)).toBeVisible();
    expect(watched.blocked, "requests that were refused").toEqual([]);
    return "the heading is in the top third, the note says it was prepared in advance, and no request left for the server";
  });
  await picture(page, "core draft", info);
  const scan = await axeOf(page);
  await c.run("core: the open panel with its draft, axe, no critical violation", "block", async () => {
    expect(scan.words(scan.critical)).toBe("");
    return `${scan.total} violation(s) in all, 0 critical`;
  });
  await c.run("core: the open panel with its draft, axe, no serious violation", "fix", async () => {
    expect(scan.words(scan.serious)).toBe("");
  });

  await c.run(`core: 'Find email' on ${withAddress.person.fullName} (a prepared answer) shows the address in place, no request to the server`, "block", async () => {
    if (withAddress.person.fullName !== withDraft.person.fullName) {
      await panel.getByRole("button", { name: UI.closePanel }).click();
      await page.getByRole("button", { name: withAddress.person.fullName, exact: true }).click();
    }
    await panel.getByRole("button", { name: UI.findEmail }).click();
    await expect(panel.locator("[data-lookup-answer]")).toBeInViewport();
    expect(watched.blocked, "requests that were refused").toEqual([]);
  });
  await c.run("core: the whole flow raised no console error", "fix", async () => {
    expect(watched.errors).toEqual([]);
  });
  c.finish();
});

test("time to first value, live and local", async ({ page, context }, info) => {
  const c = checks(info);
  const live = watchLive(page);
  await live.ready;
  const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
  const liveSeconds: number[] = [];
  const localSeconds: number[] = [];
  await c.run("timing: the live site reaches the first lead in two clicks, in a few seconds", "fix", async () => {
    for (let i = 0; i < 3; i++) liveSeconds.push(await firstValue(page, LIVE_URL));
    expect(median(liveSeconds), `the median of 3 runs, in seconds (slow: over ${FIRST_VALUE_SLOW_SECONDS})`).toBeLessThanOrEqual(FIRST_VALUE_SLOW_SECONDS);
    return `live median ${median(liveSeconds).toFixed(1)} s (runs: ${liveSeconds.map((s) => s.toFixed(1)).join(", ")}); 2 clicks`;
  });
  const local = await context.newPage();
  await c.run("timing: the same path on the local build, for comparison", "fix", async () => {
    for (let i = 0; i < 3; i++) localSeconds.push(await firstValue(local, LOCAL_URL));
    return `local median ${median(localSeconds).toFixed(1)} s (runs: ${localSeconds.map((s) => s.toFixed(1)).join(", ")}); the QA round measured ${QA_ROUND_SECONDS} s`;
  });
  c.finish();
});

/** The words a visitor can read, one line each, with the spaces made even. */
const words = async (page: Page) =>
  (await page.locator("body").innerText())
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);

test("same build: the live words match the local build's, on the home page and the demo", async ({ page, context }, info) => {
  const c = checks(info);
  const live = watchLive(page);
  await live.ready;
  const local = await context.newPage();
  const idle = (p: Page) => p.waitForLoadState("networkidle");
  const places = [
    { name: "home", path: "/", then: idle },
    { name: "find leads with the US example", path: "/start?example=US", then: idle },
    {
      name: "the demo's leads after 'Confirm'",
      path: "/start?example=US",
      then: async (p: Page) => {
        await p.getByRole("button", { name: UI.confirm }).click();
        await p.waitForURL("**/results");
        await expect(firstLead(p)).toBeVisible();
      },
    },
    { name: "privacy", path: "/privacy", then: idle },
    { name: "plans", path: "/plans", then: idle },
  ];
  for (const place of places) {
    await c.run(`same build: ${place.name}`, "fix", async () => {
      await page.goto(`${LIVE_URL}${place.path}`, { waitUntil: "networkidle" });
      await place.then(page);
      await local.goto(`${LOCAL_URL}${place.path}`, { waitUntil: "networkidle" });
      await place.then(local);
      const [a, b] = [await words(page), await words(local)];
      const onlyLive = a.filter((line) => !b.includes(line));
      const onlyLocal = b.filter((line) => !a.includes(line));
      const said = (list: string[]) => list.slice(0, 5).map((line) => `"${line.slice(0, 110)}"`).join(", ") + (list.length > 5 ? ` and ${list.length - 5} more` : "");
      if (onlyLive.length || onlyLocal.length) {
        throw new Error(`only on the live site: ${onlyLive.length ? said(onlyLive) : "none"}; only in the local build: ${onlyLocal.length ? said(onlyLocal) : "none"}`);
      }
      return `${a.length} lines on both sides, no difference`;
    });
  }
  c.finish();
});
