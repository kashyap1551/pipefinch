import { existsSync } from "node:fs";
import { expect, test, type Browser, type Page, type TestInfo } from "@playwright/test";
import sharp from "sharp";
import { fill } from "../app/fill";
import { UI } from "../app/wording";
import { confirmExample, openLead, rowsOf, watch } from "./helpers";

// SHOWCASE-1: the pictures at the top of README.md, taken of this build's demo: every person and company is invented, AI and live
// data are off. Light theme. They go to docs/pictures/showcase/ (kept in git), stored with 256 colours so that a picture of twice
// or three times the screen's size stays quick to load; they are taken when missing, and taken again with:
//   npx playwright test e2e/showcase.e2e.ts --project=desktop --update-snapshots=all

const FOLDER = "docs/pictures/showcase";
const DESKTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

async function visit(browser: Browser, baseURL: string, size: typeof DESKTOP | typeof PHONE) {
  const context = await browser.newContext({ ...size, baseURL, colorScheme: "light" });
  const page = await context.newPage();
  const seen = watch(page, baseURL);
  await seen.start();
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
  await expect(rowsOf(page, UI.listName).first()).toBeVisible();
  return { context, page, seen };
}

async function picture(page: Page, name: string, info: TestInfo) {
  const path = `${FOLDER}/${name}.png`;
  // No row or button lit up under a resting mouse.
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  if (info.config.updateSnapshots !== "all" && existsSync(path)) return;
  await sharp(await page.screenshot({ animations: "disabled" })).png({ palette: true, quality: 90, compressionLevel: 9, effort: 10 }).toFile(path);
}

test("the showcase pictures: the leads, a company's research, and the leads on a phone", async ({ browser, baseURL }, info) => {
  test.skip(info.project.name !== "desktop", "one run takes every picture, and sets each size itself");

  const wide = await visit(browser, baseURL!, DESKTOP);
  await picture(wide.page, "desktop-hero", info);
  // The invented lead whose saved research has the most to show.
  const panel = await openLead(wide.page, "Alex Sample");
  await panel.getByRole("button", { name: UI.researchButton }).click();
  await expect(panel.getByRole("heading", { name: fill(UI.researchScore, { score: 10 }) })).toBeInViewport();
  await expect(panel.getByRole("heading", { name: UI.signalsHeading })).toBeInViewport();
  // From the section's own heading down, not from the middle of a line.
  await panel.locator("[data-research]").evaluate((section) => section.scrollIntoView({ block: "start" }));
  await expect(panel.getByRole("heading", { name: UI.researchHeading })).toBeInViewport();
  await picture(wide.page, "desktop-new", info);
  expect([...wide.seen.outside, ...wide.seen.problems]).toEqual([]);
  await wide.context.close();

  const phone = await visit(browser, baseURL!, PHONE);
  // End on a whole lead: scroll the few pixels its last line hangs below the screen. Not the whole row: its padding would push
  // the headline under the bar at the top.
  await rowsOf(phone.page, UI.listName).evaluateAll((rows) => {
    const cut = rows.map((row) => row.getBoundingClientRect()).find((box) => box.top < window.innerHeight && box.bottom > window.innerHeight);
    if (cut) window.scrollBy(0, cut.bottom - window.innerHeight - 7);
  });
  await picture(phone.page, "phone", info);
  expect([...phone.seen.outside, ...phone.seen.problems]).toEqual([]);
  await phone.context.close();
});
