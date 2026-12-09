// PF-67: a recruiter's walk through the LIVE site, read only. Not part of `npm run verify`. Run: `npx tsx scripts/live-walk.ts`.
// Every request that is not a GET, and every call to the site's own /api, is aborted before it leaves the browser. No code is typed.
// Pictures and a JSON summary go to private/live-check/ (git ignores private/).
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, type BrowserContext, type Page } from "@playwright/test";

const LIVE = process.env.LIVE_URL ?? "https://pipefinch.vercel.app";
const OUT = "private/live-check";
mkdirSync(OUT, { recursive: true });

const SIZES = [
  { name: "1280x800", width: 1280, height: 800, mobile: false },
  { name: "390x844", width: 390, height: 844, mobile: true },
];
const PAGES = [
  { name: "home", path: "/" },
  { name: "start", path: "/start" },
  { name: "start-example", path: "/start?example=US" },
  { name: "results", path: "/results" },
  { name: "workspace", path: "/workspace" },
  { name: "outreach", path: "/outreach" },
  { name: "import", path: "/import" },
  { name: "settings", path: "/settings" },
  { name: "privacy", path: "/privacy" },
  { name: "plans", path: "/plans" },
  { name: "profile-redirect", path: "/profile" },
  { name: "not-found", path: "/no-such-page-pf67" },
];

type Report = Record<string, unknown>;
const report: Report = {};

async function guard(context: BrowserContext) {
  // tsx adds a helper called __name to functions; the page does not have it.
  await context.addInitScript("window.__name = (f) => f;");
  await context.route("**/*", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    // The one request let through that is not a read: the demo's search ("Confirm" on an example), as in smoke/live.smoke.ts. It carries a
    // `demoSet`, no access code and no key, and the server answers it from invented leads.
    let demoSet = false;
    try {
      demoSet = request.method() === "POST" && url.pathname === "/api/search" && typeof JSON.parse(request.postData() ?? "").demoSet === "string";
    } catch {}
    if (demoSet && !Object.keys(request.headers()).some((n) => /access|key|authorization|cookie/i.test(n))) return route.continue();
    if (request.method() !== "GET" && request.method() !== "HEAD") return route.abort();
    if (url.origin === LIVE && url.pathname.startsWith("/api/")) return route.abort();
    return route.continue();
  });
}

function watch(page: Page) {
  const messages: { type: string; text: string; url: string }[] = [];
  const failed: string[] = [];
  const bad: string[] = [];
  const hosts = new Set<string>();
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") messages.push({ type: m.type(), text: m.text().slice(0, 300), url: page.url() });
  });
  page.on("pageerror", (e) => messages.push({ type: "pageerror", text: String(e).slice(0, 300), url: page.url() }));
  page.on("requestfailed", (r) => failed.push(`${r.method()} ${r.url()} ${r.failure()?.errorText}`));
  page.on("response", (r) => {
    if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`);
    hosts.add(new URL(r.url()).host);
  });
  return { messages, failed, bad, hosts };
}

async function inspect(page: Page) {
  return page.evaluate(() => {
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    };
    const controls = [...document.querySelectorAll("a[href], button, input, select, textarea, summary, [role=button]")].filter(visible);
    const small = controls
      .map((el) => {
        const r = el.getBoundingClientRect();
        const inline = el.tagName === "A" && getComputedStyle(el).display === "inline" && !!el.closest("p, li");
        return { tag: el.tagName, text: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), inline };
      })
      .filter((c) => (c.w < 40 || c.h < 40) && !(c.tag === "INPUT" && c.w < 40 && c.h >= 20 && false));
    const metas: Record<string, string> = {};
    for (const m of document.querySelectorAll("meta[name], meta[property]")) metas[m.getAttribute("name") || m.getAttribute("property") || ""] = m.getAttribute("content") || "";
    const links = [...document.querySelectorAll("a[href]")].map((a) => (a as HTMLAnchorElement).href);
    const imgs = [...document.images].filter(visible).map((i) => ({ src: i.currentSrc, ok: i.complete && i.naturalWidth > 0, alt: i.alt }));
    const headings = [...document.querySelectorAll("h1,h2")].filter(visible).map((h) => `${h.tagName} ${h.textContent?.trim().slice(0, 60)}`);
    return {
      title: document.title,
      lang: document.documentElement.lang,
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      small,
      metas,
      links,
      brokenImages: imgs.filter((i) => !i.ok),
      noAlt: imgs.filter((i) => i.alt === "" && false),
      h1Count: document.querySelectorAll("h1").length,
      headings: headings.slice(0, 6),
      canonical: document.querySelector("link[rel=canonical]")?.getAttribute("href") ?? null,
      icons: [...document.querySelectorAll("link[rel*=icon]")].map((l) => l.getAttribute("href")),
    };
  });
}

/** Tab through the first stops and say which show no focus ring. */
async function focusRings(page: Page, stops = 30) {
  const missing: string[] = [];
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (let i = 0; i < stops; i += 1) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const ring = (parseFloat(s.outlineWidth) > 0 && s.outlineStyle !== "none") || (s.boxShadow !== "none" && s.boxShadow !== "");
      const r = el.getBoundingClientRect();
      return { ring, label: `${el.tagName} ${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)}`, visible: r.width > 0 && r.height > 0 };
    });
    if (info && info.visible && !info.ring) missing.push(info.label);
  }
  return missing;
}

async function walk() {
  const browser = await chromium.launch();
  const allLinks = new Set<string>();

  for (const size of SIZES) {
    const sizeReport: Report = {};
    report[size.name] = sizeReport;
    for (const p of PAGES) {
      // A fresh context for every page: no stored data, like a first visit.
      const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, hasTouch: size.mobile, isMobile: size.mobile });
      await guard(context);
      const page = await context.newPage();
      const w = watch(page);
      const started = Date.now();
      const response = await page.goto(LIVE + p.path, { waitUntil: "load" });
      const loadMs = Date.now() - started;
      await page.waitForTimeout(800);
      const info = await inspect(page);
      const rings = await focusRings(page);
      await page.screenshot({ path: `${OUT}/${size.name}-${p.name}.png`, fullPage: true });
      if (size.name === SIZES[0].name) writeFileSync(`${OUT}/text-${p.name}.txt`, await page.locator("body").innerText());
      for (const l of info.links) allLinks.add(l);
      sizeReport[p.name] = {
        status: response?.status(),
        finalUrl: page.url().replace(LIVE, ""),
        loadMs,
        ...info,
        links: undefined,
        focusRingMissing: rings,
        console: w.messages,
        failed: w.failed,
        badResponses: w.bad,
        hosts: [...w.hosts],
      };
      await context.close();
    }
  }

  // The first minute: a cold visit to the main job on demo data.
  for (const size of SIZES) {
    const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, hasTouch: size.mobile, isMobile: size.mobile });
    await guard(context);
    const page = await context.newPage();
    const w = watch(page);
    const t0 = Date.now();
    await page.goto(LIVE + "/", { waitUntil: "load" });
    const firstScreenMs = Date.now() - t0;
    const log: string[] = [];
    let clicks = 0;
    const demo = page.getByRole("link", { name: /demo/i }).first();
    log.push(`home shows a link "${(await demo.textContent())?.trim()}"`);
    await demo.click();
    clicks += 1;
    await page.waitForURL(/\/start/);
    const confirm = page.getByRole("button", { name: /confirm/i }).first();
    await confirm.waitFor({ state: "visible" });
    log.push(`after click ${clicks}: ${page.url().replace(LIVE, "")}, button "${(await confirm.textContent())?.trim()}" visible`);
    await page.screenshot({ path: `${OUT}/${size.name}-minute-1-start.png` });
    await confirm.click();
    clicks += 1;
    await page.waitForURL(/\/results/);
    // The first lead, by its row or its name in the list.
    const firstLead = page.locator("[data-name]").first();
    await firstLead.waitFor({ state: "visible", timeout: 15000 });
    const mainMs = Date.now() - t0;
    const inView = await firstLead.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= window.innerHeight;
    });
    log.push(`after click ${clicks}: /results, first lead "${(await firstLead.textContent())?.trim().slice(0, 50)}" visible, in first screen: ${inView}`);
    await page.screenshot({ path: `${OUT}/${size.name}-minute-2-results.png` });
    // Open a lead panel and see its draft (prepared, no request).
    await firstLead.click();
    clicks += 1;
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/${size.name}-minute-3-panel.png` });
    report[`firstMinute-${size.name}`] = { clicksToLeads: 2, clicksToPanel: clicks, firstScreenMs, msFromHomeToLeads: mainMs, log, console: w.messages, failed: w.failed, bad: w.bad };
    await context.close();
  }

  // Links: every distinct link found on the pages.
  const context = await browser.newContext();
  const results: { url: string; status: number | string }[] = [];
  const own = [...allLinks].filter((l) => l.startsWith(LIVE));
  const ext = [...allLinks].filter((l) => !l.startsWith(LIVE));
  for (const url of [...new Set([...own.map((l) => l.split("#")[0]), ...ext])]) {
    if (url.startsWith("mailto:")) {
      results.push({ url, status: "mailto (not opened)" });
      continue;
    }
    try {
      const r = await context.request.get(url, { timeout: 20000 });
      results.push({ url, status: r.status() });
    } catch (e) {
      results.push({ url, status: `error ${String(e).slice(0, 80)}` });
    }
  }
  report.links = results;
  await context.close();
  await browser.close();
  writeFileSync(`${OUT}/walk.json`, JSON.stringify(report, null, 2));
  console.log("written", `${OUT}/walk.json`);
}

walk().catch((e) => {
  console.error(e);
  process.exit(1);
});
