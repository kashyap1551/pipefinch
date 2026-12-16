import AxeBuilder from "@axe-core/playwright";
import { chromium, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { EXAMPLES } from "../lib/demo/examples";

// PF-86: a first-time seller's walk through the demo, on a computer and a phone, light and dark. It takes a picture at each step and
// writes down what a machine can measure (sideways scroll, small touch targets, the smallest text, axe findings, console errors).
// The pictures go to screenshots/pf-86 (small JPEGs, invented demo data only). Nothing paid: the server has data and AI off.
//
//   npm run build && DATA_ENABLED=false AI_ENABLED=false npm run start -- -p 3202    then    npx tsx scripts/pf86-walk.ts

const BASE = process.env.WALK_BASE ?? "http://127.0.0.1:3202";
// After the fixes the walk is taken again for the steps they touch only: WALK_OUT=screenshots/pf-86-after WALK_LOOKS=light WALK_KEEP=home,find-leads-empty,...
const OUT = process.env.WALK_OUT ?? "screenshots/pf-86";
const KEEP = process.env.WALK_KEEP?.split(",");
const DOWNLOADS = process.env.WALK_DOWNLOADS ?? "/private/tmp/claude-501/s/280816228116/scratchpad/walk-downloads";
mkdirSync(OUT, { recursive: true });
mkdirSync(DOWNLOADS, { recursive: true });

const SIZES = { computer: { width: 1280, height: 800 }, phone: { width: 390, height: 844 } } as const;
const LOOKS = (process.env.WALK_LOOKS?.split(",") ?? ["light", "dark"]) as ("light" | "dark")[];

type Measure = { step: string; pass: string; sideways: boolean; smallTargets: string[]; smallestText: number; axe: string[]; problems: string[] };
const measures: Measure[] = [];

/** What can be measured on the page as it is: sideways scroll, controls under 24 px (and under 44 px on a phone), the smallest text. */
async function measure(page: Page, step: string, pass: string, problems: string[]) {
  const facts = await page.evaluate((phone) => {
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    };
    const small: string[] = [];
    for (const el of document.querySelectorAll("a[href], button, summary, input:not([type=hidden]), select, textarea, [role=button]")) {
      if (!visible(el)) continue;
      if (el.closest("[inert]")) continue;
      const r = el.getBoundingClientRect();
      const limit = phone ? 44 : 24;
      if (r.width < limit || r.height < limit) {
        const text = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
        small.push(`${el.tagName.toLowerCase()} "${text}" ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
    }
    let smallest = 99;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const parent = n.parentElement;
      if (!parent || !n.textContent?.trim() || !visible(parent)) continue;
      if (parent.closest("script,style,noscript")) continue;
      smallest = Math.min(smallest, parseFloat(getComputedStyle(parent).fontSize));
    }
    return { sideways: document.documentElement.scrollWidth > window.innerWidth, small, smallest };
  }, page.viewportSize()!.width < 500);
  const axe = (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.impact} ${v.id} (${v.nodes.length})`);
  measures.push({ step, pass, sideways: facts.sideways, smallTargets: facts.small.slice(0, 12), smallestText: facts.smallest, axe, problems: [...problems] });
}

async function walk(size: keyof typeof SIZES, look: (typeof LOOKS)[number], browser: Awaited<ReturnType<typeof chromium.launch>>) {
  const pass = `${size}-${look}`;
  const context = await browser.newContext({
    viewport: SIZES[size],
    colorScheme: look,
    ...(size === "phone" ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}),
    acceptDownloads: true,
  });
  // tsx adds a small helper to named functions; the page has none, so it is given an empty one.
  await context.addInitScript("window.__name = (f) => f;");
  const page = await context.newPage();
  const problems: string[] = [];
  page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text().slice(0, 120)}`));
  page.on("pageerror", (e) => problems.push(`page error: ${e.message.slice(0, 120)}`));
  const outside: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith(BASE) && !r.url().startsWith("data:") && !r.url().startsWith("blob:")) outside.push(r.url());
  });

  let n = 0;
  async function shot(step: string, options: { full?: boolean } = {}) {
    n++;
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(250);
    if (KEEP && !KEEP.includes(step)) return;
    const name = `${String(n).padStart(2, "0")}-${step}`;
    await page.screenshot({ path: `${OUT}/${name}-${pass}.jpg`, type: "jpeg", quality: 55, fullPage: options.full ?? false });
    await measure(page, name, pass, problems);
  }
  const menu = async () => {
    const button = page.getByRole("button", { name: "Open menu" });
    if (await button.isVisible()) await button.click();
  };
  const note = (line: string) => writeFileSync(`${OUT}/notes-${pass}.txt`, `${line}\n`, { flag: "a" });
  writeFileSync(`${OUT}/notes-${pass}.txt`, "");

  // 1. The first page.
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await shot("home", { full: true });

  // 2. "Find leads" opened plainly (what the top button does).
  await page.goto(BASE + "/start", { waitUntil: "networkidle" });
  await shot("find-leads-empty", { full: true });

  // 3. "Try the demo" from the first page.
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Try the demo" }).first().click();
  await page.waitForURL("**/start?example=US");
  await shot("find-leads-example", { full: true });

  // 4. The same screen asked as a server with AI on would show it: the seller types two sentences, the answer is made here (not paid).
  const example = EXAMPLES.find((e) => e.id === "US")!;
  const mine = "We sell shared-inbox software to freight forwarders in the US. Our buyers are heads of operations and customer service managers.";
  await page.route("**/start**", async (route) => {
    if (route.request().resourceType() !== "document") return route.fallback();
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace(/aiOn(\\*)":false/g, 'aiOn$1":true') });
  });
  await page.route("**/api/profile", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, proposal: example.proposal }) }));
  await page.goto(BASE + "/start", { waitUntil: "networkidle" });
  await shot("describe-empty-ai-on", { full: true });
  await page.getByLabel("What does your business sell, and to whom?").fill(mine).catch(() => note("describe box not found by label"));
  await shot("describe-typed-ai-on");
  await page.getByRole("button", { name: /Suggest my customer profile/i }).click().catch(() => note("suggest button not found"));
  await page.waitForTimeout(600);
  await shot("describe-profile-ai-on", { full: true });
  await page.unroute("**/start**");
  await page.unroute("**/api/profile");

  // 5. Back on the plain demo path: the example's profile, confirmed.
  await page.goto(BASE + "/start?example=US", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Confirm profile and find leads" }).scrollIntoViewIfNeeded();
  await shot("confirm-bar");
  await page.getByRole("button", { name: "Confirm profile and find leads" }).click();
  await page.waitForURL("**/results");
  await shot("leads", { full: true });

  // 6. One lead.
  await page.getByRole("button", { name: "Alex Sample", exact: true }).click();
  await page.getByRole("dialog").waitFor();
  await shot("lead-panel");

  // 7. Research.
  await page.getByRole("dialog").getByRole("button", { name: "Research this company" }).click();
  await page.waitForTimeout(800);
  await shot("research");
  await page.getByRole("dialog").locator("[data-research]").scrollIntoViewIfNeeded();
  await shot("research-result");

  // 8. The email: English, then German.
  await page.getByRole("dialog").getByRole("button", { name: "Draft first email" }).scrollIntoViewIfNeeded();
  await page.getByRole("dialog").getByRole("button", { name: "Draft first email" }).click();
  await page.waitForTimeout(800);
  await page.getByRole("dialog").getByRole("heading", { name: /Email draft for/ }).scrollIntoViewIfNeeded();
  await shot("draft-en");
  const german = page.getByRole("dialog").getByLabel("German");
  if (await german.count()) {
    await german.check({ force: true });
    await page.getByRole("dialog").getByRole("button", { name: "Draft first email" }).click();
    await page.waitForTimeout(800);
    await shot("draft-de");
  } else note("no German choice found");
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();

  // 9. Pick leads, open the export menu.
  const picks = page.getByRole("checkbox", { name: /^Select / });
  const count = await picks.count();
  note(`rows with a checkbox: ${count}`);
  for (let i = 0; i < Math.min(3, count); i++) await picks.nth(i).check({ force: true });
  await shot("picked");
  await page.locator("summary", { hasText: "Export" }).first().click();
  await shot("export-menu");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "HubSpot" }).click()]);
  const file = `${DOWNLOADS}/${pass}-${download.suggestedFilename()}`;
  await download.saveAs(file);
  const text = readFileSync(file, "utf8");
  note(`export file: ${download.suggestedFilename()}, ${text.split("\n").length - 1} lines, header: ${text.split("\n")[0].slice(0, 300)}`);
  await shot("after-export");

  // 10. The other screens in the sidebar.
  for (const [label, step] of [["Saved lists", "saved-lists"], ["Outreach", "outreach"], ["Import CSV", "import"], ["Settings", "settings"]] as const) {
    await menu();
    const link = page.getByRole("navigation", { name: /./ }).getByRole("link", { name: new RegExp(label, "i") }).first();
    if (await link.count()) {
      await link.click();
      await shot(step, { full: true });
    } else note(`no sidebar link: ${label}`);
  }
  for (const [path, step] of [["/plans", "plans"], ["/privacy", "privacy"], ["/nope", "not-found"]] as const) {
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    await shot(step, { full: true });
  }
  if (outside.length) note(`requests to other hosts: ${[...new Set(outside)].join(", ")}`);
  await context.close();
}

async function main() {
  const browser = await chromium.launch();
  for (const size of ["computer", "phone"] as const) for (const look of LOOKS) await walk(size, look, browser);
  await browser.close();
  writeFileSync(`${OUT}/measures.json`, JSON.stringify(measures, null, 1));
  console.log(`done: ${measures.length} steps measured`);
}
void main();
