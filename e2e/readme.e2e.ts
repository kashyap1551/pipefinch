import { existsSync } from "node:fs";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { UI } from "../app/wording";
import { names, openLead, rowsOf, watch } from "./helpers";

// The pictures in README.md, taken of the public demo: every person and company is invented. They go to docs/img/ (kept in git), are
// taken when missing, and are taken again with: npx playwright test e2e/readme.e2e.ts --project=desktop --update-snapshots=all
// Desktop is 1280 wide, a phone 390. The first four are light and wide; then the dark theme; then a phone, light and dark.

async function picture(page: Page, name: string, info: TestInfo) {
  const path = `docs/img/${name}.png`;
  await page.evaluate(() => document.fonts.ready);
  if (info.config.updateSnapshots === "all" || !existsSync(path)) await page.screenshot({ path, animations: "disabled" });
}

const DESKTOP = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 844 };

test("the README's pictures: the pages, wide and on a phone, light and dark", async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== "desktop", "one run takes every picture, and sets each size itself");
  const seen = watch(page, baseURL!);
  await seen.start();

  // Wide, light.
  await page.setViewportSize(DESKTOP);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1, name: UI.landingPromise })).toBeVisible();
  await picture(page, "first-page", info);

  await page.goto("/start", { waitUntil: "networkidle" });
  await page.getByLabel(UI.exampleLabel).selectOption("US");
  await expect(page.getByRole("button", { name: UI.confirm })).toBeVisible();
  await picture(page, "start", info);

  await page.goto("/results", { waitUntil: "networkidle" });
  const rows = rowsOf(page, UI.listName);
  await expect(rows.first()).toBeVisible();
  await picture(page, "leads", info);

  // A little taller, so that the panel shows the reasons.
  await page.setViewportSize({ width: 1280, height: 900 });
  const open = await openLead(page, (await names(rows).first().innerText()).trim());
  await expect(open.getByRole("heading", { name: UI.whyFit })).toBeInViewport();
  await expect(open.getByRole("list", { name: UI.whyFit }).getByRole("listitem").first()).toBeInViewport();
  await picture(page, "lead-panel", info);

  // Wide, dark.
  await page.setViewportSize(DESKTOP);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/results", { waitUntil: "networkidle" });
  await expect(rowsOf(page, UI.listName).first()).toBeVisible();
  await picture(page, "leads-dark", info);

  // A phone, light, then dark.
  await page.setViewportSize(PHONE);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1, name: UI.landingPromise })).toBeVisible();
  await picture(page, "first-page-phone", info);
  await page.goto("/results", { waitUntil: "networkidle" });
  await expect(rowsOf(page, UI.listName).first()).toBeVisible();
  await picture(page, "leads-phone", info);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/results", { waitUntil: "networkidle" });
  await expect(rowsOf(page, UI.listName).first()).toBeVisible();
  await picture(page, "leads-phone-dark", info);

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});
