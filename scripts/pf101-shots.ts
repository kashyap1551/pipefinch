import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

// PF-101: pictures of the first page's hero, for the owner to look at (private/review/, which git ignores). Invented demo data only;
// nothing is sent.   npm run build && npm run start -- -p 3297    then    npx tsx scripts/pf101-shots.ts
const BASE = process.env.PF101_BASE ?? "http://127.0.0.1:3297";
const OUT = process.env.PF101_OUT ?? "private/review";
mkdirSync(OUT, { recursive: true });

async function main() {
  const browser = await chromium.launch();
  for (const [size, viewport] of [["desktop", { width: 1280, height: 800 }], ["phone", { width: 390, height: 844 }]] as const) {
    const context = await browser.newContext({ viewport, colorScheme: "light", ...(size === "phone" ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
    await context.addInitScript("window.__name = (f) => f;");
    const page = await context.newPage();
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `${OUT}/pf-101-hero-${size}.png`, type: "png" });
    await context.close();
  }
  await browser.close();
}

void main();
