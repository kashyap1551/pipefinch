import AxeBuilder from "@axe-core/playwright";
import { chromium, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { UI } from "../app/wording";
import { BASE, goto, PAGES, STATES } from "./night-states";

// PF-102: the measures of the night plan's bars, on the PRODUCTION build with AI and data switched off. Invented data only, and nothing
// is paid: a request to any other host is blocked and counted.
//   DATA_ENABLED=false AI_ENABLED=false npm run build && DATA_ENABLED=false AI_ENABLED=false npm run start -- -p 3200
//   npx tsx scripts/night-measure.ts <out.json> [axe,widths,speed,basics]
// The speed numbers are one computer's, with the processor slowed 4 times and Chrome's "Slow 4G": not real visitors.

const OUT = process.argv[2] ?? "night-measure.json";
const PARTS = (process.argv[3] ?? "axe,widths,speed,basics").split(",");
const SHOTS = process.env.NIGHT_SHOTS ?? "";

const errors: string[] = [];
const outside = new Set<string>();

async function open(browser: Browser, width: number, height: number, dark = false) {
  const phone = width < 700;
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: dark ? "dark" : "light", ...(phone ? { hasTouch: true, isMobile: true } : {}), acceptDownloads: true });
  await context.addInitScript("window.__name = (f) => f;");
  await context.route("**/*", (route) => {
    const url = route.request().url();
    if (url.startsWith(BASE) || url.startsWith("blob:") || url.startsWith("data:")) return route.continue();
    outside.add(url);
    return route.abort();
  });
  const page = await context.newPage();
  page.on("console", (m) => {
    // The page that does not exist answers 404 itself; the browser's line about it is not a fault of the app.
    if ((m.type() === "error" || m.type() === "warning") && !page.url().includes("no-such-page")) errors.push(`${m.type()} ${page.url().replace(BASE, "")}: ${m.text().slice(0, 200)}`);
  });
  page.on("pageerror", (e) => errors.push(`page ${page.url().replace(BASE, "")}: ${e.message}`));
  return { context, page };
}

async function axe(browser: Browser) {
  const found: string[] = [];
  let scans = 0;
  const states: string[] = [];
  for (const [width, height] of [[1280, 800], [390, 844]]) {
    for (const dark of [false, true]) {
      for (const [name, act] of STATES) {
        const { context, page } = await open(browser, width, height, dark);
        try {
          await act(page);
          await page.waitForTimeout(500);
          const { violations } = await new AxeBuilder({ page }).analyze();
          scans++;
          for (const v of violations) found.push(`${width} ${dark ? "dark" : "light"} ${name}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target.join(" ")}`);
        } catch (e) {
          states.push(`${width} ${dark ? "dark" : "light"} ${name}: could not reach (${(e as Error).message.split("\n")[0].slice(0, 120)})`);
        }
        await context.close();
      }
    }
  }
  return { scans, findings: found.length, found, unreached: states };
}

async function widths(browser: Browser) {
  const wide: string[] = [];
  const small: string[] = [];
  for (const width of [320, 390, 768, 1280, 1920]) {
    for (const [name, act] of STATES) {
      const { context, page } = await open(browser, width, width < 700 ? 844 : 900);
      try {
        await act(page);
        const r = await page.evaluate(() => {
          const over = document.documentElement.scrollWidth - window.innerWidth;
          const small = [...document.querySelectorAll<HTMLElement>("a[href], button, select, input, summary, textarea")]
            .filter((e) => {
              const b = e.getBoundingClientRect();
              const s = getComputedStyle(e);
              if (!b.width || !b.height || s.visibility === "hidden" || e.closest(".sr-only, [inert]") || e.classList.contains("sr-only")) return false;
              // A link inside a sentence is excepted by WCAG 2.2 (2.5.8).
              if (s.display === "inline" && e.closest("p, li")) return false;
              const target = e.closest("label") ?? e;
              const t = target.getBoundingClientRect();
              return t.width < 24 || t.height < 24;
            })
            .map((e) => `${e.tagName.toLowerCase()} "${(e.getAttribute("aria-label") ?? e.textContent ?? "").trim().slice(0, 30)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`);
          return { over, small };
        });
        if (r.over > 0) wide.push(`${width} ${name}: ${r.over}px`);
        for (const s of r.small) small.push(`${width} ${name}: ${s}`);
        if (SHOTS) {
          mkdirSync(SHOTS, { recursive: true });
          await page.screenshot({ path: `${SHOTS}/${width}-${name.replace(/[^a-z0-9]+/gi, "-")}.png`, fullPage: true });
        }
      } catch (e) {
        wide.push(`${width} ${name}: could not reach (${(e as Error).message.split("\n")[0].slice(0, 100)})`);
      }
      await context.close();
    }
  }
  return { sticksOut: wide, under24px: small };
}

const PRESSES: Record<string, (page: Page) => Promise<void>> = {
  "/": (page) => page.locator("h1").click(),
  "/start": (page) => page.getByRole("button", { name: UI.fillMyself }).click(),
  "/start?example=US": (page) => page.getByRole("button", { name: UI.confirm }).click(),
  "/results": (page) => page.locator("button[data-name]").first().click(),
  "/import": (page) => page.getByRole("button", { name: UI.importSample }).click(),
  "/plans": (page) => page.locator("h1").first().click(),
  "/privacy": (page) => page.locator("h1").first().click(),
  "/settings": (page) => page.locator("h1").first().click(),
  "/workspace": (page) => page.locator("h1").first().click(),
  "/outreach": (page) => page.locator("h1").first().click(),
};

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

async function speed(browser: Browser) {
  const rows: Record<string, { lcp: number; cls: number; inp: number }> = {};
  for (const [path, press] of Object.entries(PRESSES)) {
    const tries: { lcp: number; cls: number; inp: number }[] = [];
    for (let i = 0; i < 5; i++) {
      const { context, page } = await open(browser, 390, 844);
      await context.addInitScript(`
        window.__m = { lcp: 0, cls: 0, inp: 0 };
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) window.__m.inp = Math.max(window.__m.inp, e.duration); }).observe({ type: "event", durationThreshold: 16, buffered: true });
      `);
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 562.5, downloadThroughput: (1.6 * 1000 * 1000 * 0.9) / 8, uploadThroughput: (750 * 1000 * 0.9) / 8 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await page.goto(BASE + path, { waitUntil: "networkidle", timeout: 90_000 });
      await page.waitForTimeout(800);
      const lcp = await page.evaluate("window.__m.lcp");
      await press(page);
      await page.waitForTimeout(1500);
      const m = (await page.evaluate("window.__m")) as { cls: number; inp: number };
      tries.push({ lcp: Math.round(lcp as number), cls: Number(m.cls.toFixed(3)), inp: Math.round(m.inp) });
      await context.close();
    }
    rows[path] = { lcp: median(tries.map((t) => t.lcp)), cls: median(tries.map((t) => t.cls)), inp: median(tries.map((t) => t.inp)) };
    console.log(path, JSON.stringify(rows[path]));
  }
  return rows;
}

async function basics(browser: Browser) {
  const headers = await fetch(BASE + "/start").then((r) => Object.fromEntries(["content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy"].map((h) => [h, r.headers.get(h)])));
  const sharing: Record<string, unknown> = {};
  for (const path of PAGES) {
    const { context, page } = await open(browser, 1280, 800);
    await goto(page, path);
    sharing[path] = await page.evaluate(() => ({
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute("content") ?? null,
      ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute("content") ?? null,
      ogImage: Boolean(document.querySelector('meta[property="og:image"]')),
      icon: Boolean(document.querySelector('link[rel="icon"]')),
    }));
    await context.close();
  }
  const big = await fetch(BASE + "/api/search", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ junk: "x".repeat(3_000_000) }) }).then((r) => r.status);
  return { headers, sharing, threeMegabyteRequestStatus: big };
}

async function main() {
  const browser = await chromium.launch();
  const result: Record<string, unknown> = {};
  if (PARTS.includes("axe")) result.axe = await axe(browser);
  if (PARTS.includes("widths")) result.widths = await widths(browser);
  if (PARTS.includes("speed")) result.speed = await speed(browser);
  if (PARTS.includes("basics")) result.basics = await basics(browser);
  result.console = [...new Set(errors)];
  result.otherHosts = [...outside];
  await browser.close();
  writeFileSync(OUT, JSON.stringify(result, null, 2));
  console.log(`written ${OUT}`);
}
void main();
