import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { UI } from "../app/wording";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLES } from "../lib/demo/examples";
import { formToIcp, proposalToForm } from "../lib/icp/form";
import { countryName } from "../lib/leads/display";
import { rankLeads } from "../lib/ranking/rank";
import { ALL_FILTER, filterRows, sortRows, tableRows, type Filters, type Sort } from "../lib/results/table";
import { accessible, apiRequests, bulkBar, closeLead, names, openLead, panel, rowsOf, tick, watch } from "./helpers";

// The leads table (PF-8): sorting, filtering, opening a lead, the bar for ticked leads, and all of it by keyboard. The list is the
// first example's, as on a first visit. Every person here is invented.

const example = EXAMPLES[0];
const read = formToIcp(proposalToForm(example.proposal));
if (!read.ok) throw new Error("the example should be complete");
const { ranked } = rankLeads(EXAMPLE_LEADS[example.id], read.icp);

const expected = (sort: Sort, filters: Partial<Filters> = {}) => sortRows(filterRows(tableRows(ranked), { ...ALL_FILTER, ...filters }), sort).map((r) => r.item.lead.person.fullName);
const shownNames = (page: Page) => names(rowsOf(page, UI.listName));
const header = (page: Page, name: string) => page.getByRole("table", { name: UI.listName }).getByRole("columnheader", { name });
const filter = (page: Page, name: string) => page.getByRole("group", { name: UI.filtersName }).getByLabel(name, { exact: true });
const count = (shown: number) => UI.shownOf.replace("{shown}", String(shown)).replace("{total}", String(ranked.length));

async function exported(page: Page, press: () => Promise<void>) {
  const [file] = await Promise.all([page.waitForEvent("download"), press()]);
  return { name: file.suggestedFilename(), lines: readFileSync(await file.path(), "utf8").trimEnd().split("\r\n").slice(1) };
}

test.beforeEach(async ({ page }) => {
  await page.goto("/results", { waitUntil: "networkidle" });
});

test("sorted by fit at first; a column header sorts by it, and again the other way round", async ({ page }, info) => {
  await expect(shownNames(page)).toHaveText(expected({ key: "fit", direction: "asc" }));
  await expect(header(page, UI.colFit)).toHaveAttribute("aria-sort", "ascending");

  for (const [column, key] of [
    [UI.colName, "name"],
    [UI.colCompany, "company"],
    ...(info.project.name === "desktop" ? ([[UI.colIndustry, "industry"], [UI.colSize, "size"], [UI.colCountry, "country"]] as const) : []),
  ] as const) {
    await header(page, column).getByRole("button").click();
    await expect(header(page, column)).toHaveAttribute("aria-sort", "ascending");
    await expect(shownNames(page)).toHaveText(expected({ key, direction: "asc" }));
    await header(page, column).getByRole("button").click();
    await expect(header(page, column)).toHaveAttribute("aria-sort", "descending");
    await expect(shownNames(page)).toHaveText(expected({ key, direction: "desc" }));
  }
  await header(page, UI.colFit).getByRole("button").click();
  await expect(shownNames(page)).toHaveText(expected({ key: "fit", direction: "asc" }));
});

test("filtered by fit, country and industry, in the browser only", async ({ page }) => {
  const asked = apiRequests(page);
  const byFit: Sort = { key: "fit", direction: "asc" };
  await expect(page.getByText(count(ranked.length))).toBeVisible();

  await filter(page, UI.filterFit).selectOption("high");
  await expect(shownNames(page)).toHaveText(expected(byFit, { fit: "high" }));
  await expect(page.getByText(count(expected(byFit, { fit: "high" }).length))).toBeVisible();

  await filter(page, UI.filterFit).selectOption("");
  const country = ranked.find((r) => r.lead.company.hqCountry !== ranked[0].lead.company.hqCountry)!.lead.company.hqCountry!;
  await filter(page, UI.filterCountry).selectOption({ label: countryName(country) });
  await expect(shownNames(page)).toHaveText(expected(byFit, { country }));

  const industry = ranked[0].lead.company.industry!;
  await filter(page, UI.filterCountry).selectOption("");
  await filter(page, UI.filterIndustry).selectOption(industry);
  await expect(shownNames(page)).toHaveText(expected(byFit, { industry }));

  // A pair that no lead passes says so.
  await filter(page, UI.filterCountry).selectOption({ label: countryName(country) });
  const left = expected(byFit, { country, industry });
  await expect(shownNames(page)).toHaveCount(left.length);
  await expect(page.getByText(UI.noRows)).toHaveCount(left.length ? 0 : 1);
  await accessible(page);
  expect(asked).toEqual([]);
});

test("a press on a row opens that lead's panel; the close button and a press beside the panel close it", async ({ page }) => {
  const { lead } = ranked[1];
  await rowsOf(page, UI.listName).nth(1).getByText(lead.company.name).filter({ visible: true }).click(); // a column of its own, or on a phone the second line
  await expect(panel(page).getByRole("heading", { level: 2, name: lead.person.fullName })).toBeVisible();
  await expect(panel(page)).toContainText(lead.company.name);
  await accessible(page);
  await closeLead(page);

  // A tick box is not a way into the panel.
  await tick(page, lead.person.fullName).check();
  await expect(panel(page)).toHaveCount(0);

  await openLead(page, lead.person.fullName);
  if (page.viewportSize()!.width > 600) {
    await page.mouse.click(10, 300); // the shaded page beside the panel
    await expect(panel(page)).toHaveCount(0);
  } else {
    await closeLead(page);
  }
});

test("ticked leads: a bar with their number, a file of them, and 'Clear'", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  await expect(bulkBar(page)).toHaveCount(0);
  const [a, , c] = ranked.map((r) => r.lead.person.fullName);

  await tick(page, c).check();
  await tick(page, a).check();
  await expect(bulkBar(page)).toContainText(`2 ${UI.pickedCount}`);
  await expect(bulkBar(page).getByRole("button", { name: UI.crmSend })).toBeVisible();
  await expect(bulkBar(page).getByText(UI.crmWhat)).toBeVisible();
  await accessible(page);

  // A filter hides rows, not ticks.
  await filter(page, UI.filterFit).selectOption("low");
  await expect(bulkBar(page)).toContainText(`2 ${UI.pickedCount}`);
  await expect(bulkBar(page)).toContainText(UI.pickedHidden.replace("{count}", "2"));
  await filter(page, UI.filterFit).selectOption("");

  await bulkBar(page).getByLabel(UI.exportTarget).selectOption("pipedrive");
  const two = await exported(page, () => bulkBar(page).getByRole("button", { name: UI.download }).click());
  expect(two.name).toBe("pipefinch-pipedrive.csv");
  expect(two.lines).toHaveLength(2);
  expect(two.lines[0]).toContain(a); // the ranking's order
  expect(two.lines[1]).toContain(c);

  await bulkBar(page).getByRole("button", { name: UI.clearPicks }).click();
  await expect(bulkBar(page)).toHaveCount(0);
  await expect(tick(page, a)).not.toBeChecked();

  // The box over the column ticks every row shown.
  await filter(page, UI.filterFit).selectOption("high");
  const high = expected({ key: "fit", direction: "asc" }, { fit: "high" });
  await page.getByRole("checkbox", { name: UI.selectAll }).check();
  await expect(bulkBar(page)).toContainText(`${high.length} ${UI.pickedCount}`);
  await page.getByRole("checkbox", { name: UI.selectAll }).uncheck();
  await expect(bulkBar(page)).toHaveCount(0);

  // "Export" in the top bar: with nothing ticked the leads shown, else the ticked ones.
  await page.getByRole("banner").getByText(UI.exportTop, { exact: true }).click();
  await expect(page.getByText(UI.exportAllShown.replace("{count}", String(high.length)))).toBeVisible();
  await accessible(page);
  const shown = await exported(page, () => page.getByRole("banner").getByRole("button", { name: UI.hubspot }).click());
  expect(shown.name).toBe("pipefinch-hubspot.csv");
  expect(shown.lines).toHaveLength(high.length);

  await tick(page, high[0]).check();
  await page.getByRole("banner").getByText(UI.exportTop, { exact: true }).click();
  await expect(page.getByText(UI.exportTicked.replace("{count}", "1"))).toBeVisible();
  const one = await exported(page, () => page.getByRole("banner").getByRole("button", { name: UI.hubspot }).click());
  expect(one.lines).toHaveLength(1);

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("by keyboard: sort, tick, move between names, open the panel, stay in it, close it, and be back", async ({ page }) => {
  const order = expected({ key: "name", direction: "asc" });
  await header(page, UI.colName).getByRole("button").focus();
  await page.keyboard.press("Enter");
  await expect(shownNames(page)).toHaveText(order);

  await tick(page, order[0]).focus();
  await page.keyboard.press("Space");
  await expect(tick(page, order[0])).toBeChecked();
  await page.keyboard.press("Tab");
  const name = (index: number) => page.getByRole("button", { name: order[index], exact: true });
  await expect(name(0)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(name(1)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await expect(name(1)).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(panel(page).getByRole("heading", { level: 2, name: order[1] })).toBeVisible();
  await expect(panel(page).getByRole("button", { name: UI.closePanel })).toBeFocused();
  // The page behind the panel cannot be reached with Tab.
  for (let step = 0; step < 14; step++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement === document.body || Boolean(document.activeElement?.closest("dialog[open]")))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect(name(1)).toBeFocused();
});
