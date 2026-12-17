import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

// PF-98: the landing before and after, computer and phone (invented demo data only; nothing paid, nothing sent).
//   npm run dev -- -p 3297    then    PF98_OUT=screenshots/pf-98/before npx tsx scripts/pf98-shots.ts
const BASE = process.env.PF98_BASE ?? "http://127.0.0.1:3297";
const OUT = process.env.PF98_OUT ?? "screenshots/pf-98/after";
mkdirSync(OUT, { recursive: true });

async function main() {
  const browser = await chromium.launch();
  for (const [size, viewport] of [["computer", { width: 1280, height: 800 }], ["phone", { width: 390, height: 844 }]] as const) {
    const context = await browser.newContext({ viewport, colorScheme: "light", ...(size === "phone" ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
    await context.addInitScript("window.__name = (f) => f;");
    const page = await context.newPage();
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/landing-${size}.jpg`, type: "jpeg", quality: 60 });
    await page.screenshot({ path: `${OUT}/landing-${size}-full.jpg`, type: "jpeg", quality: 50, fullPage: true });
    await context.close();
  }
  await browser.close();
}
void main();
