import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { fill } from "../app/fill";
import { UI } from "../app/wording";
import { bulkBar, confirmExample, goTo, names, openLead, rowsOf, settled, tick } from "./helpers";

// PF-56: what a screen reader is given. One h1 on each page, the landmarks (header, navigation, main), headings that skip no level,
// every control named, the shape of the three main pages pinned with Playwright's aria snapshots, and changing results said aloud
// by a region that was there before they changed. Every person here is invented.

const PAGES = ["/", "/start", "/start?example=US", "/results", "/workspace", "/outreach", "/import", "/settings", "/privacy", "/plans", "/nothing-here"];

const RULES = [
  "button-name",
  "link-name",
  "label",
  "select-name",
  "summary-name",
  "aria-command-name",
  "aria-input-field-name",
  "aria-toggle-field-name",
  "aria-dialog-name",
  "image-alt",
  "svg-img-alt",
  "aria-allowed-attr",
  "aria-valid-attr-value",
  "aria-required-children",
  "heading-order",
  "page-has-heading-one",
  "empty-heading",
  "landmark-one-main",
  "landmark-unique",
  "landmark-no-duplicate-banner",
  "region",
];

const onPhone = (info: TestInfo) => info.project.name === "phone";

/** What is wrong by these rules, in words. */
async function broken(page: Page) {
  await settled(page);
  const { violations } = await new AxeBuilder({ page }).withRules(RULES).analyze();
  return violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
}

/** The levels of the headings a screen reader finds, in order. */
const levels = (page: Page, inside = "body") =>
  page.locator(inside).locator("h1, h2, h3, h4, h5, h6").evaluateAll((all) => all.filter((h) => h.checkVisibility({ visibilityProperty: true })).map((h) => Number(h.tagName[1])));

const skips = (found: number[]) => found.filter((level, i) => i > 0 && level > found[i - 1] + 1);

async function withData(page: Page) {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
  const first = (await names(rowsOf(page, UI.listName)).first().innerText()).trim();
  await tick(page, first).check();
  await bulkBar(page).getByRole("button", { name: UI.addToOutreach }).click();
  await expect(page.getByText(fill(UI.addedToOutreach, { count: 1 }))).toBeVisible();
  return first;
}

test("every page has one h1, a header, a navigation and a main part, headings in order, and a name on every control", async ({ page }, info) => {
  test.slow();
  await withData(page);
  for (const path of PAGES) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.locator("h1"), path).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 }), path).toHaveCount(1);
    await expect(page.getByRole("banner"), `${path}: header`).toHaveCount(1);
    await expect(page.getByRole("main"), `${path}: main`).toHaveCount(1);
    const navs = await page.getByRole("navigation").all();
    expect(navs.length, `${path}: navigation`).toBeGreaterThan(0);
    for (const nav of navs) expect(await nav.getAttribute("aria-label"), `${path}: a navigation without a name`).toBeTruthy();
    // On a phone the app's places are behind the menu button.
    if (!onPhone(info) && path !== "/") await expect(page.getByRole("navigation", { name: UI.navName }), path).toBeVisible();
    const found = await levels(page);
    expect(found[0], `${path}: the first heading is the h1`).toBe(1);
    expect(skips(found), `${path}: no heading level is skipped in ${found}`).toEqual([]);
    expect(await broken(page), path).toEqual([]);
  }
});

test("a lead's panel, the outreach panel and the menu are named, with headings in order", async ({ page }, info) => {
  const lead = await withData(page);
  const open = await openLead(page, lead);
  const inLead = await levels(page, "dialog[open]");
  expect(inLead[0]).toBe(2);
  expect(skips(inLead), `headings ${inLead}`).toEqual([]);
  expect(await broken(page)).toEqual([]);
  await open.getByRole("button", { name: UI.closePanel }).click();

  await goTo(page, UI.navOutreach);
  await page.getByRole("button", { name: lead }).click();
  await expect(page.getByRole("dialog", { name: UI.boardPanel })).toBeVisible();
  expect(await broken(page)).toEqual([]);
  await page.keyboard.press("Escape");

  if (onPhone(info)) {
    await page.getByRole("button", { name: UI.openMenu }).click();
    await expect(page.getByRole("dialog", { name: UI.menuName }).getByRole("navigation", { name: UI.navName })).toBeVisible();
    expect(await broken(page)).toEqual([]);
  }
});

/** A name as an aria snapshot writes it. */
const q = (name: string) => JSON.stringify(name);

// The shape of the three main pages, as Playwright's aria snapshots read them: landmarks, headings with their levels and the names
// of the controls. A computer's size: on a phone the app's places and the home page's links are not on show.
const SHAPES: Record<string, string> = {
  "/": `
    - banner:
      - navigation ${q(UI.brand)}:
        - link ${q(UI.stepsHeading)}
        - link ${q(UI.footerPlans)}
        - link ${q(UI.navPrivacy)}
      - link ${q(UI.landingAccess)}
      - link ${q(UI.navFind)}
    - main:
      - heading ${q(UI.landingPromise)} [level=1]
      - link ${q(UI.tryDemo)}
      - link ${q(UI.navFind)}
      - paragraph:
        - link ${q(UI.viewGitHub)}
      - figure ${q(UI.previewName)}:
        - 'img ${q(UI.previewAlt)}'
        - link ${q(UI.openDemo)}
      - region ${q(UI.stepsHeading)}:
        - heading ${q(UI.stepsHeading)} [level=2]
        - list:
          - listitem:
            - heading [level=3]
          - listitem:
            - heading [level=3]
          - listitem:
            - heading [level=3]
      - region ${q(UI.ruleHeading)}:
        - heading ${q(UI.ruleHeading)} [level=2]
        - list:
          - listitem
          - listitem
          - listitem
      - link ${q(UI.navFind)}
    - contentinfo:
      - navigation ${q(UI.footerName)}`,
  "/start?example=US": `
    - navigation ${q(UI.navName)}
    - banner:
      - heading ${q(UI.findHeading)} [level=1]
    - main:
      - combobox ${q(UI.exampleLabel)}
      - textbox ${q(UI.descriptionLabel)}
      - combobox ${q(UI.knownIndustries)}
      - button ${q(UI.fillMyself)}
      - link ${q(UI.rankOwnList)}
      - status: ${UI.proposalReady}
      - region ${q(UI.proposalHeading)}:
        - heading ${q(UI.proposalHeading)} [level=2]
        - group ${q(UI.profileIndustries)}
        - group ${q(UI.profileSizes)}
        - group ${q(UI.profileCountries)}
        - group ${q(UI.profileBuyers)}
        - group ${q(UI.excludedIndustries)}
      - button ${q(UI.confirm)}
    - contentinfo:
      - navigation ${q(UI.footerName)}`,
  "/results": `
    - navigation ${q(UI.navName)}
    - banner:
      - heading ${q(UI.leadsHeading)} [level=1]
      - group: ${UI.exportTop}
      - button /./
    - main:
      - heading /strong lead/ [level=2]
      - region ${q(UI.profileHeading)}:
        - heading ${q(UI.profileHeading)} [level=2]:
          - button ${q(UI.profileHeading)} [expanded]
      - list:
        - listitem
        - listitem
        - listitem
        - listitem
      - region ${q(UI.listName)}:
        - heading ${q(UI.listName)} [level=2]
        - group ${q(UI.filtersName)}:
          - combobox ${q(UI.filterFit)}
          - combobox ${q(UI.filterCountry)}
          - combobox ${q(UI.filterIndustry)}
          - status: /\\d+ of \\d+ leads/
        - table ${q(UI.listName)}
    - contentinfo:
      - navigation ${q(UI.footerName)}`,
};

for (const [path, shape] of Object.entries(SHAPES)) {
  test(`the shape of ${path} as a screen reader finds it`, async ({ page }, info) => {
    test.skip(onPhone(info), "pinned at a computer's size");
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.locator("body")).toMatchAriaSnapshot(shape);
  });
}

test("the end of a search and the number of leads are said by a region that was there before", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  const said = page.locator("[data-announcer]");
  await expect(said).toHaveAttribute("role", "status");
  await expect(said).toHaveText("");
  const region = await said.elementHandle();
  await confirmExample(page, "US");
  const rows = await rowsOf(page, UI.listName).count();
  await expect(said).toHaveText(fill(UI.searchDone, { count: rows }));
  // The same region as before the search, not a new one with the words already in it: only then are they read out.
  expect(await region!.evaluate((el) => el.isConnected)).toBe(true);

  // The count beside the filters is such a region too.
  const count = page.getByRole("status").filter({ hasText: fill(UI.shownOf, { shown: rows, total: rows }) });
  const before = await count.elementHandle();
  await page.getByRole("combobox", { name: UI.filterFit }).selectOption("high");
  const strong = await rowsOf(page, UI.listName).count();
  expect(strong).toBeLessThan(rows);
  expect(await before!.evaluate((el) => el.textContent)).toBe(fill(UI.shownOf, { shown: strong, total: rows }));

  // Gone once the user has moved on, so that it is not read again as part of another page.
  await goTo(page, UI.navSettings);
  await expect(said).toHaveText("");
});
