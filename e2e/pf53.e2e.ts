import { existsSync } from "node:fs";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { fill } from "../app/fill";
import { UI } from "../app/wording";
import { ALL_EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLE_IDS, type ExampleId } from "../lib/demo/examples";
import { rankLeads } from "../lib/ranking/rank";
import { E2E_ACCESS_CODE } from "../playwright.config";
import { accessible, goTo, ownerSummary, rowsOf, watch } from "./helpers";

// PF-53: the Leads page after a real search, which says more above the list than a demo does (the leads left this month and the
// free-version sentence). The search is STUBBED: the browser's call to /api/search is answered here, in the shape of a live answer,
// with invented leads. No provider is reached. Pictures go to screenshots/pf-53/; one is taken only where none is there yet
// (`--update-snapshots=all` takes them again).

const LEFT = 61;
const LEFT_LINE = fill(UI.leadsLeft, { n: LEFT });
const FREE_LINE = `${UI.freeVersionBefore}${UI.freeVersionLink}${UI.freeVersionAfter}`;
const RAISED = { light: "rgb(255, 255, 255)", dark: "rgb(12, 20, 48)" };

const onPhone = (info: TestInfo) => info.project.name === "phone";

/** Five invented leads in the shape of a live answer, ranked against the profile asked for. */
const stubLiveSearch = (page: Page) =>
  page.route("**/api/search", (route) => {
    const body = route.request().postDataJSON() as { icp: Parameters<typeof rankLeads>[1] };
    const leads = ALL_EXAMPLE_LEADS.map((lead) => ({ ...lead, source: "pdl" as const }));
    return route.fulfill({ json: { ok: true, mode: "live", total: 120, realLeadsLeft: LEFT, ranked: rankLeads(leads, body.icp).ranked.slice(0, 5), excluded: [] } });
  });

async function liveSearch(page: Page, example: ExampleId) {
  await page.goto(`/start?example=${example}`, { waitUntil: "networkidle" });
  await ownerSummary(page).click();
  await page.getByLabel(UI.ownerLabel, { exact: true }).fill(E2E_ACCESS_CODE);
  await page.getByLabel(UI.ownerSize).selectOption("5");
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
  await expect(rowsOf(page, UI.liveListName)).toHaveCount(5);
  await page.evaluate(() => document.fonts.ready);
}

/** The note about the list. */
const noteOf = (page: Page) => page.locator("main [data-note]");

/** How many lines of text an element takes on screen. */
const lines = (text: Locator) =>
  text.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const middles = [...range.getClientRects()].map((box) => box.top + box.height / 2).sort((a, b) => a - b);
    return middles.filter((middle, i) => i === 0 || middle - middles[i - 1] > 8).length;
  });

/**
 * GitHub's Linux draws text a little wider than a Mac and keeps room for a scroll bar, so a sentence that fits on one line here can
 * take two there. This makes the note take two lines on any machine, by narrowing it until it does. (A phone wraps it anyway.)
 */
async function twoLines(text: Locator) {
  for (let width = Math.floor((await text.boundingBox())!.width); (await lines(text)) < 2; width -= 20) await text.evaluate((el, w) => (el.style.maxWidth = `${w}px`), width);
  expect(await lines(text), "two lines").toBe(2);
}

/** PF-9's rule: at 1280 x 800 the fifth lead ends inside the window; on a phone the first lead starts in the upper half. */
async function startsHigh(page: Page, table: string, info: TestInfo, what: string) {
  const rows = rowsOf(page, table);
  expect(await page.evaluate(() => window.scrollY), "nothing has been scrolled").toBe(0);
  if (onPhone(info)) {
    const top = (await rows.first().boundingBox())!.y;
    console.log(`${what}: the first row starts at ${top}px`);
    expect(top, `${what}: the first row starts in the upper half`).toBeLessThan(422);
  } else {
    expect(page.viewportSize()).toEqual({ width: 1280, height: 800 });
    const fifth = (await rows.nth(4).boundingBox())!;
    console.log(`${what}: the fifth row ends at ${fifth.y + fifth.height}px`);
    expect(fifth.y + fifth.height, `${what}: five rows without scrolling`).toBeLessThanOrEqual(800);
  }
}

// PF-106 gave each row a line that says what it misses. GitHub's Linux wraps one of them where a Mac does not, which pushed the
// fifth lead to 810px there. This wraps one on any machine.
test("the fifth lead is on the first screen even when one row's line about the fit takes two lines", async ({ page }, info) => {
  test.skip(onPhone(info), "a phone cuts that line short instead");
  await stubLiveSearch(page);
  await liveSearch(page, "US");
  const why = rowsOf(page, UI.liveListName).first().locator('[data-line="why"]').filter({ visible: true });
  await why.evaluate((el) => Object.assign(el.style, { width: "auto", minWidth: "0" }));
  await twoLines(why);
  await startsHigh(page, UI.liveListName, info, "US, one row on two lines");
});

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: after a search the leads are on the first screen, with every line the search adds`, async ({ page, baseURL }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();
    await stubLiveSearch(page);
    for (const example of EXAMPLE_IDS) {
      await liveSearch(page, example);
      await expect(page.getByText(LEFT_LINE, { exact: true })).toBeVisible();
      if (!onPhone(info)) await twoLines(noteOf(page));
      await startsHigh(page, UI.liveListName, info, `${example}, searched`);
    }
    await accessible(page);
    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems, "console errors and page errors").toEqual([]);
  });

  test(`${theme}: a saved list of a real search starts as high`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    await stubLiveSearch(page);
    await liveSearch(page, "US");
    await goTo(page, UI.navSaved);
    await page.getByRole("button", { name: new RegExp(`^${UI.openProfile}: `) }).first().click();
    await page.waitForURL("**/results");
    await expect(page.getByText(UI.openedNote, { exact: true })).toBeVisible();
    if (!onPhone(info)) await twoLines(noteOf(page));
    await startsHigh(page, UI.savedListName, info, "US, saved from a search");
  });

  test(`${theme}: the list's heading, its note and its filters stand in one raised card with the list`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await stubLiveSearch(page);
    await liveSearch(page, "US");
    const card = page.getByRole("region", { name: UI.liveListName, exact: true });
    await expect(card).toHaveCSS("background-color", RAISED[theme]);
    await expect(card.getByRole("heading", { level: 2, name: UI.liveListName })).toBeVisible();
    await expect(card.getByText(LEFT_LINE, { exact: true })).toBeVisible();
    await expect(card.getByText(FREE_LINE)).toBeVisible();
    await expect(card.getByRole("group", { name: UI.filtersName })).toBeVisible();
    await expect(card.getByRole("table", { name: UI.liveListName })).toBeVisible();
    await accessible(page);
  });

  // PF-54: after a reload the page offers the kept search. The offer stood above everything and pushed the fifth lead to 830.5px.
  test(`${theme}: after a reload the kept search is offered in the list's card, and the leads are still on the first screen`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    await stubLiveSearch(page);
    await liveSearch(page, "US");
    await page.reload({ waitUntil: "networkidle" });
    const card = page.getByRole("region", { name: UI.listName, exact: true });
    await expect(card.getByText(UI.lastSearchKept)).toBeVisible();
    await expect(card.getByRole("button", { name: UI.lastSearchOpen })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await startsHigh(page, UI.listName, info, "US, reloaded");
    await accessible(page);
  });

  // PF-54: the two sentences ran on with only a gap. A thin upright line now stands between them.
  test(`${theme}: the two sentences of a real search have a line between them`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await stubLiveSearch(page);
    await liveSearch(page, "US");
    const sentences = noteOf(page).locator("p");
    await expect(sentences).toHaveText([LEFT_LINE, FREE_LINE]);
    await expect(sentences.first()).toHaveCSS("border-left-width", "0px");
    await expect(sentences.last()).toHaveCSS("border-left-width", "1px");
    await expect(sentences.last()).toHaveCSS("border-left-style", "solid");
  });

  test(`pictures of Leads after a search, ${theme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    await stubLiveSearch(page);
    await liveSearch(page, "US");
    const path = `screenshots/pf-53/leads-searched-${info.project.name}-${theme}.png`;
    if (info.config.updateSnapshots !== "all" && existsSync(path)) return;
    await page.mouse.move(0, 0);
    // The window as it is: what a person sees without scrolling.
    await page.screenshot({ path, animations: "disabled" });
  });
}
