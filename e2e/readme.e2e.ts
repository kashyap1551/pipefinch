import { existsSync } from "node:fs";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { UI } from "../app/wording";
import { names, openLead, rowsOf, watch } from "./helpers";

// The three pictures in README.md: light, 1280 wide, every person and company invented. They go to docs/img/ (kept in git), are taken
// when missing, and are taken again with: npx playwright test e2e/readme.e2e.ts --project=desktop --update-snapshots=all

async function picture(page: Page, name: string, info: TestInfo) {
  const path = `docs/img/${name}.png`;
  await page.evaluate(() => document.fonts.ready);
  if (info.config.updateSnapshots === "all" || !existsSync(path)) await page.screenshot({ path, animations: "disabled" });
}

test("the README's pictures: the first page, the leads table, a lead's panel with why it fits", async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== "desktop", "the pictures are of a wide screen");
  const seen = watch(page, baseURL!);
  await seen.start();
  await page.emulateMedia({ colorScheme: "light" });

  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1, name: UI.landingPromise })).toBeVisible();
  await picture(page, "first-page", info);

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

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});
