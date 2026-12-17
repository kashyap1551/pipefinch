import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

// PF-99: the pictures the README uses, from the running app (invented demo data only; nothing paid, nothing sent).
//   npm run build && npm run start -- -p 3297    then    npx tsx scripts/pf99-shots.ts
const BASE = process.env.PF99_BASE ?? "http://127.0.0.1:3297";
const OUT = process.env.PF99_OUT ?? "docs/pictures/current";
mkdirSync(OUT, { recursive: true });

async function main() {
  const browser = await chromium.launch();
  for (const [size, viewport] of [["desktop", { width: 1280, height: 800 }], ["phone", { width: 390, height: 844 }]] as const) {
    const context = await browser.newContext({ viewport, colorScheme: "light", ...(size === "phone" ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
    await context.addInitScript("window.__name = (f) => f;");
    const page = await context.newPage();
    const shot = async (name: string, full = false) => {
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/${name}-${size}.jpg`, type: "jpeg", quality: 70, fullPage: full });
    };
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    await shot("landing");
    await page.goto(`${BASE}/start?example=US`, { waitUntil: "networkidle" });
    await page.waitForTimeout(4000);
    await page.getByRole("button", { name: "Confirm profile and find leads" }).click();
    await page.waitForURL("**/results", { timeout: 120_000 });
    await page.waitForLoadState("networkidle");
    await shot("leads");
    await page.getByRole("button", { name: "Casey Demo", exact: true }).click();
    const panel = page.getByRole("dialog");
    await panel.waitFor();
    await panel.getByRole("button", { name: "Research this company" }).click();
    await page.waitForTimeout(900);
    await panel.getByRole("button", { name: "Draft first email" }).scrollIntoViewIfNeeded();
    await panel.getByRole("button", { name: "Draft first email" }).click();
    await page.waitForTimeout(900);
    await panel.getByRole("heading", { name: /Email draft for/ }).scrollIntoViewIfNeeded();
    await shot("draft");
    await context.close();
  }
  await browser.close();
}
void main();
