import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

// PF-97: the pictures for the round, before and after (invented demo data only; nothing paid, nothing sent).
//   npm run dev -- -p 3297    then    PF97_OUT=screenshots/pf-97/before npx tsx scripts/pf97-shots.ts
const BASE = process.env.PF97_BASE ?? "http://127.0.0.1:3297";
const OUT = process.env.PF97_OUT ?? "screenshots/pf-97/after";
mkdirSync(OUT, { recursive: true });

async function main() {
  const browser = await chromium.launch();
  for (const [size, viewport] of [["computer", { width: 1280, height: 800 }], ["phone", { width: 390, height: 844 }]] as const) {
    const context = await browser.newContext({ viewport, colorScheme: "light", ...(size === "phone" ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
    await context.addInitScript("window.__name = (f) => f;");
    const page = await context.newPage();
    const shot = async (name: string, full = false) => {
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${OUT}/${name}-${size}.jpg`, type: "jpeg", quality: 60, fullPage: full });
    };
    await page.goto(`${BASE}/start?example=US`, { waitUntil: "networkidle" });
    await page.waitForTimeout(4000); // the page must be hydrated before the press
    await page.getByRole("button", { name: "Confirm profile and find leads" }).click();
    await page.waitForURL("**/results", { timeout: 120_000 });
    await page.waitForLoadState("networkidle");
    await shot("leads");
    await page.getByRole("button", { name: "Alex Sample", exact: true }).click();
    const panel = page.getByRole("dialog");
    await panel.waitFor();
    await panel.getByText("Show the record", { exact: true }).click();
    await shot("record");
    await panel.getByRole("button", { name: "Research this company" }).click();
    await page.waitForTimeout(900);
    await panel.getByRole("button", { name: "Draft first email" }).scrollIntoViewIfNeeded();
    await panel.getByRole("button", { name: "Draft first email" }).click();
    await page.waitForTimeout(900);
    await panel.getByRole("heading", { name: /Email draft for/ }).scrollIntoViewIfNeeded();
    await shot("draft");
    // A lead with no prepared draft: the template, which now starts from the company's own words (the "before" run has only Alex Sample).
    if (process.env.PF97_CASEY) {
      await panel.getByRole("button", { name: "Close" }).click();
      await page.getByRole("button", { name: "Casey Demo", exact: true }).click();
      await panel.getByRole("button", { name: "Draft first email" }).scrollIntoViewIfNeeded();
      await panel.getByRole("button", { name: "Draft first email" }).click();
      await page.waitForTimeout(900);
      await panel.getByRole("heading", { name: /Email draft for/ }).scrollIntoViewIfNeeded();
      await shot("draft-casey");
    }
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await shot("home-bottom", true);
    await page.goto(`${BASE}/privacy`, { waitUntil: "networkidle" });
    await shot("privacy-footer", true);
    await page.goto(`${BASE}/settings`, { waitUntil: "networkidle" });
    await shot("settings", true);
    await page.goto(`${BASE}/start?example=US#access-code`, { waitUntil: "networkidle" });
    await shot("access-code");
    await context.close();
  }
  await browser.close();
}
void main();
