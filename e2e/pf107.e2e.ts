import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { fill } from "../app/fill";
import { UI } from "../app/wording";
import { SAMPLE_FILE_NAME } from "../lib/csv/sample";
import { accessible, rowsOf, watch } from "./helpers";

// PF-107: "Rank your own list", from the first page to the file for a CRM. Computer and phone. AI and data are off in the server.
// The network is watched the whole way: nothing of the file may leave the browser. Every name is invented.

const WORDS = ["Quillfeder", "Brombeerhof", "Nachtigall", "brombeerhof.example.com", "quillfeder@example.org"];

const FILE = [
  "Messekontakte (erfunden);;;;;;;",
  ";;;;;;;",
  "Vorname;Nachname;Firma;Funktion;Branche;Mitarbeiter;Land;E-Mail",
  "Quillfeder;Sample;Brombeerhof GmbH;Betriebsleiter;Molkerei;120;Deutschland;quillfeder@example.org",
  ";;;;;;;",
  "Nachtigall;Test;Brombeerhof GmbH;Einkauf;Molkerei;120;Deutschland;",
  "=1+1;Muster;Brombeerhof GmbH;Praktikant;Molkerei;9;Deutschland;",
  ";;Brombeerhof GmbH;;;;;",
].join("\r\n");

const upload = (page: Page, text: string) => page.getByLabel(UI.importFile).setInputFiles({ name: "messe.csv", mimeType: "text/csv", buffer: Buffer.from(text, "latin1") });

/** Every request the page makes, with all of it as text. */
function everySent(page: Page) {
  const sent: { method: string; url: string; all: string }[] = [];
  page.on("request", (r) => sent.push({ method: r.method(), url: r.url(), all: `${decodeURIComponent(r.url())}\n${r.postData() ?? ""}\n${JSON.stringify(r.headers())}` }));
  return sent;
}

/** Who is looked for: dairies with 51 to 200 people in Germany, and who runs operations there. */
async function fillProfile(page: Page) {
  await page.getByRole("button", { name: UI.fillMyself }).click();
  await page.getByRole("group", { name: UI.profileIndustries, exact: true }).getByRole("checkbox", { name: UI.anyIndustry }).check();
  for (const [field, list, value] of [
    [UI.profileSizes, UI.addSize, "51-200"],
    [UI.profileCountries, UI.addCountry, "germany"],
    [UI.profileBuyers, UI.addBuyer, "operations"],
  ]) {
    await page.getByRole("group", { name: field, exact: true }).getByRole("combobox", { name: list }).selectOption(value);
  }
}

test("from the first page to the file for a CRM, and nothing of the list leaves the browser", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const sent = everySent(page);

  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByText(UI.ownPrivacy)).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: UI.rankOwnList, exact: true }).first().click();
  await page.waitForURL("**/import");
  await expect(page.getByRole("list", { name: UI.importStepsName }).getByRole("listitem")).toHaveCount(3);
  await accessible(page);

  const [sample] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: UI.importSample }).click()]);
  expect(sample.suggestedFilename()).toBe(SAMPLE_FILE_NAME);

  await upload(page, FILE);
  // "Land" is asked about, not guessed.
  await page.getByRole("button", { name: UI.importAskYes }).click();
  await expect(page.getByText(`${UI.importRead}: 3. ${UI.importSkipped}: 1.`)).toBeVisible();
  await accessible(page);

  await page.getByRole("link", { name: UI.profileLink }).click();
  await expect(page.getByText(UI.forListLine)).toBeVisible();
  await expect(page.getByRole("link", { name: UI.rankOwnList })).toHaveCount(0);
  await fillProfile(page);
  await page.getByRole("button", { name: UI.confirmForList }).click();
  await page.waitForURL("**/import");

  const rows = rowsOf(page, UI.importListName);
  await expect(rows).toHaveCount(3);
  await expect(rows.first()).toContainText("Quillfeder Sample");
  for (const row of await rows.all()) await expect(row.locator('[data-line="why"]').filter({ visible: true })).toHaveText(/All match|Misses:|Unknown:/);
  await accessible(page);

  for (const [choice, name] of [
    [UI.hubspot, "pipefinch-hubspot.csv"],
    [UI.pipedrive, "pipefinch-pipedrive.csv"],
  ]) {
    // On this page "Export" stands above the list, not in the top bar.
    await page.locator("summary", { hasText: UI.exportTop }).first().click();
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: choice, exact: true }).click()]);
    expect(file.suggestedFilename()).toBe(name);
    const text = readFileSync(await file.path(), "utf8");
    expect(text).toContain("Brombeerhof GmbH");
    // A cell that begins like a formula is given to a spreadsheet as text.
    expect(text).not.toMatch(/(^|,)"?=1\+1/m);
  }

  // The proof: nothing was posted anywhere, and no word of the file is in any request.
  expect(sent.filter((r) => r.method !== "GET").map((r) => r.url), "nothing was posted").toEqual([]);
  for (const word of WORDS) expect(sent.filter((r) => r.all.includes(word)).map((r) => r.url), word).toEqual([]);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("a list of 2,000 rows is ranked, drawn a hundred at a time, searched, and exported whole", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/start?for=list", { waitUntil: "networkidle" });
  await page.getByLabel(UI.exampleLabel).selectOption("UK");
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
  await page.goto("/import", { waitUntil: "networkidle" });
  // A full load forgot the profile; the saved one is chosen again, as a person would.
  const many = ["Full Name,Company,Title,Company Country", ...Array.from({ length: 2000 }, (_, i) => `Person ${i + 1} Test,Works ${i + 1},Operations Director,United Kingdom`)].join("\n");
  await upload(page, many);
  await page.locator("#saved-profile").selectOption({ index: 1 });

  const rows = rowsOf(page, UI.importListName);
  await expect(rows).toHaveCount(100);
  await expect(page.getByText(fill(UI.importSavedFirst, { max: 200, count: 2000 }))).toBeVisible();
  await page.getByRole("button", { name: fill(UI.showMore, { count: 100, left: 1900 }) }).click();
  await expect(rows).toHaveCount(200);
  await expect(rows.nth(100).locator("button[data-name]")).toBeFocused();

  await page.getByLabel(UI.searchList).fill("Person 1999 ");
  await expect(rows).toHaveCount(1);
  await page.getByLabel(UI.searchList).fill("");

  await page.locator("summary", { hasText: UI.exportTop }).first().click();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: UI.hubspot, exact: true }).click()]);
  expect(readFileSync(await file.path(), "utf8").trim().split("\n")).toHaveLength(2001);
});
