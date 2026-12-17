import { chromium } from "@playwright/test";

// PF-98: opens every page at computer and phone width as a first-time visitor and says what each one has: the top menu (the sidebar, or
// on a phone the menu button; on the first page its header), the footer, a way onward, and whether the page scrolls sideways.
//   npm run dev -- -p 3297    then    npx tsx scripts/pf98-audit.ts
const BASE = process.env.PF98_BASE ?? "http://127.0.0.1:3297";
const PAGES = ["/", "/start", "/start?example=US", "/profile", "/results", "/workspace", "/outreach", "/import", "/settings", "/plans", "/privacy", "/no-such-page"];

async function main() {
  const browser = await chromium.launch();
  for (const [size, viewport] of [["computer", { width: 1280, height: 800 }], ["phone", { width: 390, height: 844 }]] as const) {
    const context = await browser.newContext({ viewport, ...(size === "phone" ? { hasTouch: true, isMobile: true } : {}) });
    await context.addInitScript("window.__name = (f) => f;");
    const page = await context.newPage();
    for (const path of PAGES) {
      await page.goto(BASE + path, { waitUntil: "networkidle" });
      await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        const vis = (e: Element) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
        const nav = [...document.querySelectorAll("nav")].filter(vis).map((n) => n.getAttribute("aria-label") ?? "");
        const menuButton = [...document.querySelectorAll("button")].some((b) => vis(b) && /menu/i.test(b.getAttribute("aria-label") ?? b.textContent ?? ""));
        const footer = document.querySelector("footer");
        const main = document.querySelector("main");
        const links = [...(main?.querySelectorAll("a") ?? [])].filter(vis).map((a) => a.textContent?.trim()).filter(Boolean);
        return {
          h1: document.querySelector("h1")?.textContent?.trim() ?? "(none)",
          nav: nav.join(" | ") || "(none)",
          menuButton,
          footer: footer ? (footer.textContent ?? "").includes("Built by") : false,
          wide: document.documentElement.scrollWidth - window.innerWidth,
          mainLinks: links.slice(0, 6).join(" | ") || "(none)",
        };
      });
      console.log(size.padEnd(8), path.padEnd(20), JSON.stringify(r));
    }
    await context.close();
  }
  await browser.close();
}
void main();
