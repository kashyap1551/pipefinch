import { existsSync } from "node:fs";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { UI } from "../app/wording";
import { closeLead, names, openLead, rowsOf, watch } from "./helpers";

// The pictures in README.md, taken of the public demo: every person and company is invented. They go to docs/img/ (kept in git), are
// taken when missing, and are taken again with: npx playwright test e2e/readme.e2e.ts --project=desktop --update-snapshots=all
// Desktop is 1280 wide, a phone 390. The first five are light and wide (the fifth is a lead's draft, shown in place after one press);
// then the dark theme; then a phone, light and dark, with the draft shown in place on a phone too. Each stays under 300 KB (tests/readmeLinks.test.ts).

/** These three are JPEG: the dark hero and the wide panels do not shrink as PNG, and a README picture stays under 300 KB. */
const JPEG = new Set(["first-page", "lead-panel", "lead-draft"]);

async function picture(page: Page, name: string, info: TestInfo) {
  const jpeg = JPEG.has(name);
  const path = `docs/img/${name}.${jpeg ? "jpg" : "png"}`;
  await page.evaluate(() => document.fonts.ready);
  if (info.config.updateSnapshots === "all" || !existsSync(path)) {
    await page.screenshot({ path, animations: "disabled", ...(jpeg ? { type: "jpeg" as const, quality: 80 } : {}) });
  }
}

/** Opens the first lead and presses "Draft first email": the draft is shown in place, its heading near the top of the screen. */
async function draftShown(page: Page) {
  const rows = rowsOf(page, UI.listName);
  await expect(rows.first()).toBeVisible();
  const open = await openLead(page, (await names(rows).first().innerText()).trim());
  await open.getByRole("button", { name: UI.draftEmail }).click();
  const heading = open.getByRole("region", { name: new RegExp(`^(${UI.draftHeading}|${UI.savedDraftFor}) `) }).getByRole("heading", { level: 3 });
  await expect(heading).toBeInViewport();
  const viewport = page.viewportSize()!;
  expect((await heading.boundingBox())!.y, "the draft's heading is in the top third").toBeLessThan(viewport.height / 3);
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
  // PF-68: the short answer shows first; the picture also has the reasons one by one open, to show what each rests on.
  await open.getByText(UI.whyReasonsFold, { exact: true }).click();
  await expect(open.getByRole("list", { name: UI.whyFit }).getByRole("listitem").first()).toBeInViewport();
  await picture(page, "lead-panel", info);

  // The draft, in place.
  await closeLead(page);
  await draftShown(page);
  await picture(page, "lead-draft", info);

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

  // A phone: the draft in place, dark first (the theme is on now), then light.
  await draftShown(page);
  await picture(page, "lead-draft-phone-dark", info);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/results", { waitUntil: "networkidle" });
  await draftShown(page);
  await picture(page, "lead-draft-phone", info);

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});
