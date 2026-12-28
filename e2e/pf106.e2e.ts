import { expect, test, type Page } from "@playwright/test";
import { SLOW_AFTER_MS } from "../app/SlowNote";
import { UI } from "../app/wording";
import { E2E_ACCESS_CODE } from "../playwright.config";
import { fill } from "../app/fill";
import { accessible, apiRequests, confirmExample, goTo, openLead, openMore, panel, rowsOf, tick } from "./helpers";

// PF-106: the repairs of the night (docs/rounds/PF-103-issues.md; the number is in each test's name). Computer and phone. AI and
// data are off in the server, and every name is invented.

const openUs = async (page: Page) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
};

test("74. an answer of the wrong shape is told as a failure, for a search and for a draft", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/api/search", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.goto("/start?example=US", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: UI.confirm }).click();
  await expect(page.getByRole("alert").filter({ hasText: UI.requestFailed })).toBeVisible();
  await expect(page.getByRole("button", { name: UI.confirm })).toBeEnabled();

  await page.unroute("**/api/search");
  await page.route("**/api/draft", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await confirmExample(page, "US");
  await openLead(page, "Alex Sample");
  await panel(page).getByRole("button", { name: UI.draftEmail }).click();
  await expect(panel(page).getByText(UI.requestFailed)).toBeVisible();
  await expect(panel(page).getByRole("button", { name: UI.draftEmail })).toBeEnabled();
  expect(errors).toEqual([]);
});

test("76. a slow answer says that it is slow, and what to do", async ({ page }) => {
  await page.route("**/api/search", async (route) => {
    await new Promise((done) => setTimeout(done, SLOW_AFTER_MS + 3000));
    await route.continue();
  });
  await page.goto("/start?example=US", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: UI.confirm }).click();
  await expect(page.getByText(UI.slowAnswer)).toBeHidden();
  await expect(page.getByRole("alert").filter({ hasText: UI.slowAnswer })).toBeVisible({ timeout: SLOW_AFTER_MS + 2000 });
  await page.waitForURL("**/results", { timeout: 15_000 });
});

test("77. with the connection lost, the screen says so, and stops saying it when it is back", async ({ page, context }) => {
  await openUs(page);
  await context.setOffline(true);
  await expect(page.getByRole("alert").filter({ hasText: UI.offline })).toBeVisible();
  await accessible(page);
  await context.setOffline(false);
  await expect(page.getByText(UI.offline)).toHaveCount(0);
});

test("78. a reload keeps what was typed and chosen on Find leads", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: UI.fillMyself }).click();
  await openMore(page);
  await page.getByLabel(UI.descriptionLabel).fill("We sell invented cold-room sensors.");
  await page.getByLabel(UI.companyNameLabel).fill("Invented Sensors");
  await page.getByLabel(UI.leaveOutLabel).fill("Sample GmbH");
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByLabel(UI.descriptionLabel)).toHaveValue("We sell invented cold-room sensors.");
  await expect(page.getByLabel(UI.companyNameLabel)).toHaveValue("Invented Sensors");
  await expect(page.getByLabel(UI.leaveOutLabel)).toHaveValue("Sample GmbH");
  await expect(page.getByRole("heading", { name: UI.proposalHeading })).toBeVisible();
});

test("75 and 82. a list and a description longer than is used are said to be", async ({ page }) => {
  await page.goto("/start?example=UK", { waitUntil: "networkidle" });
  await openMore(page);
  await page.getByLabel(UI.leaveOutLabel).fill(Array.from({ length: 130 }, (_, i) => `company-${i}.example.com`).join("\n"));
  await expect(page.getByRole("alert").filter({ hasText: fill(UI.leaveOutOver, { max: 100, n: 30 }) })).toBeVisible();
  await page.getByLabel(UI.descriptionLabel).fill("x".repeat(2500));
  await expect(page.getByRole("alert").filter({ hasText: UI.descriptionFull })).toBeVisible();
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
  // The leads page names the first ten of the list, not all hundred.
  const fold = page.getByRole("button", { name: UI.resultsProfile, exact: true });
  if ((await fold.getAttribute("aria-expanded")) === "false") await fold.click();
  await expect(page.getByText(fill(UI.andMore, { n: 90 }))).toBeVisible();
});

test("83. a double press makes one file, and never says that nothing was added", async ({ page }) => {
  await openUs(page);
  await tick(page, "Alex Sample").check();
  let files = 0;
  page.on("download", () => files++);
  const bar = page.getByRole("region", { name: UI.bulkName });
  await bar.getByRole("button", { name: UI.download, exact: true }).dblclick();
  await page.waitForTimeout(700);
  expect(files).toBe(1);
  await bar.getByRole("button", { name: UI.addToOutreach }).dblclick();
  await expect(page.getByRole("status").filter({ hasText: UI.alreadyOnOutreach })).toBeVisible();
});

/** Invented, on reserved addresses: forty people, one of them with an address in the file, and one row without a name. */
const OWN_FILE = [
  "Full Name,Company,Website,Title,Industry,# Employees,Company Country,Email",
  "Mara Sample,Example Molkerei,molkerei.example.com,Operations Director,Dairy,120,United Kingdom,mara@molkerei.example.com",
  ...Array.from({ length: 39 }, (_, i) => `Person ${i + 1} Test,Test Works ${i + 1},works${i + 1}.example.org,Sales Intern,Banking,9,France,`),
  ",Nameless Works,nameless.example.net,Buyer,Dairy,50,Ireland,",
].join("\r\n");

/** A profile first (an example's), then the own file on the import page. */
async function ownList(page: Page) {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "UK");
  await goTo(page, UI.navImport);
  await page.getByLabel(UI.importFile).setInputFiles({ name: "invented.csv", mimeType: "text/csv", buffer: Buffer.from(OWN_FILE, "utf8") });
}

test("57, 60, 70, 72, 73. one's own list is called so, can be searched, and its skipped rows are a file", async ({ page }) => {
  await ownList(page);
  const phone = test.info().project.name === "phone";
  await expect(page.getByText(phone ? UI.ownBadgeShort : UI.ownBadge, { exact: true }).filter({ visible: true })).toBeVisible();
  await page.getByRole("button", { name: fill(UI.seeRanked, { count: 40 }) }).click();
  await expect(rowsOf(page, UI.importListName).first()).toBeInViewport();
  await page.getByLabel(UI.searchList).fill("molkerei");
  await expect(rowsOf(page, UI.importListName)).toHaveCount(1);
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: UI.importSkippedDownload }).click()]);
  expect(file.suggestedFilename()).toBe("pipefinch-skipped-rows.csv");
  await accessible(page);
});

test("53, 54. a draft for one of one's own list is made in the browser, and an address in the file is just shown", async ({ page }) => {
  await ownList(page);
  const asked = apiRequests(page);
  await openLead(page, "Mara Sample");
  await expect(panel(page).getByText("mara@molkerei.example.com")).toBeVisible();
  await expect(panel(page).getByText(UI.draftNoticeOwn)).toBeVisible();
  await panel(page).getByRole("button", { name: UI.draftEmail }).click();
  await expect(panel(page).locator("[data-draft-area] h3")).toBeVisible();
  expect(asked.map((r) => r.path), "nothing about this person is sent").toEqual([]);
});

test("44. scrolled to its end, the panel still shows the name and the way out", async ({ page }) => {
  await openUs(page);
  await openLead(page, "Alex Sample");
  await panel(page).evaluate((dialog) => dialog.scrollTo(0, dialog.scrollHeight));
  await expect(panel(page).getByRole("heading", { level: 2, name: "Alex Sample" })).toBeInViewport();
  await expect(panel(page).getByRole("button", { name: UI.closePanel })).toBeInViewport();
});

test("12, 45. every row says why, and the card of strong fits shows the strong fits only", async ({ page }) => {
  await openUs(page);
  const rows = rowsOf(page, UI.listName);
  // A row holds the line twice in the page, and shows the one that fits the screen.
  for (const row of await rows.all()) await expect(row.locator('[data-line="why"]').filter({ visible: true })).toHaveText(new RegExp(`${UI.rowAll}|Misses:|Unknown:`));
  const all = await rows.count();
  const card = page.getByRole("button", { name: /^Show only: \d+ strong/i }).filter({ visible: true });
  await card.click();
  await expect(card).toHaveAttribute("aria-pressed", "true");
  expect(await rows.count()).toBeLessThan(all);
  await card.click();
  await expect(rows).toHaveCount(all);
});

test("46. on a phone, no word of a saved list breaks apart", async ({ page }) => {
  test.skip(test.info().project.name !== "phone", "the five columns fit a wide screen");
  await openUs(page);
  await goTo(page, UI.navSaved);
  for (const name of [UI.openProfile, UI.renameProfile, UI.deleteProfile]) {
    const button = page.getByRole("button", { name: new RegExp(`^${name}:`) }).first();
    expect((await button.boundingBox())!.height, `${name} on one line`).toBeLessThanOrEqual(48);
  }
  await accessible(page);
});

test("63, 64. the site sends its safety headers, refuses an oversized request, and no key is in the files it serves", async ({ page, request }) => {
  const scripts: string[] = [];
  page.on("response", (response) => {
    if (response.request().resourceType() === "script") void response.text().then((text) => scripts.push(text));
  });
  const home = await page.goto("/start", { waitUntil: "networkidle" });
  const headers = home!.headers();
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-powered-by"]).toBeUndefined();

  const refused = await request.post("/api/search", { data: `{"x":"${"a".repeat(200_000)}"}`, headers: { "content-type": "application/json" } });
  expect(refused.status()).toBe(400);

  expect(scripts.length).toBeGreaterThan(0);
  for (const text of scripts) expect(text).not.toContain(E2E_ACCESS_CODE);
});
