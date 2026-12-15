import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { UI } from "../app/wording";
import { fill } from "../app/fill";
import { TITLE_LOG_FILE, TITLE_LOG_KEY } from "../lib/ranking/titleLog";
import { accessible } from "./helpers";

// PF-84: the job titles the AI read, kept in this browser and downloadable from Settings. On a computer and on a phone (the two
// projects). The test server has AI off, so the log is put in the browser's storage here, as a live search would have left it.

const LOG = [
  { title: "Growth Hacker", role: "marketing", level: null, approved: false },
  { title: "Head of Revenue Excellence", role: "sales", level: "director", approved: false },
];

test("with no job title read by AI, Settings says so and offers nothing to download", async ({ page }) => {
  await page.goto("/settings", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: UI.titlesHeading })).toBeVisible();
  await expect(page.getByText(UI.titlesNote)).toBeVisible();
  await expect(page.getByTestId("titles-count")).toHaveText(UI.titlesNone);
  await expect(page.getByRole("button", { name: UI.titlesDownload })).toHaveCount(0);
  await accessible(page);
});

test("the kept job titles are counted, downloaded as a file marked approved: false, and cleared", async ({ page }) => {
  await page.goto("/settings", { waitUntil: "networkidle" });
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [TITLE_LOG_KEY, JSON.stringify(LOG)]);
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByTestId("titles-count")).toHaveText(fill(UI.titlesCount, { n: 2 }));
  await accessible(page);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: UI.titlesDownload }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe(TITLE_LOG_FILE);
  const path = await file.path();
  expect(JSON.parse(readFileSync(path, "utf8"))).toEqual(LOG);

  await page.getByRole("button", { name: UI.titlesClear }).click();
  await expect(page.getByText(UI.titlesCleared)).toBeVisible();
  await expect(page.getByTestId("titles-count")).toHaveText(UI.titlesNone);
  expect(await page.evaluate((key) => localStorage.getItem(key), TITLE_LOG_KEY)).toBeNull();
});

test("'Delete everything' removes the kept job titles too", async ({ page }) => {
  await page.goto("/settings", { waitUntil: "networkidle" });
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [TITLE_LOG_KEY, JSON.stringify(LOG)]);
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: UI.eraseEverything }).click();
  await page.getByRole("button", { name: UI.eraseYes }).click();
  await expect(page.getByText(UI.erased)).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), TITLE_LOG_KEY)).toBeNull();
  await expect(page.getByTestId("titles-count")).toHaveText(UI.titlesNone);
});
