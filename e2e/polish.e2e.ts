import { existsSync } from "node:fs";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { CONTACT, PRIVACY } from "../app/privacy/text";
import { UI } from "../app/wording";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLE_IDS, EXAMPLES, type ExampleId } from "../lib/demo/examples";
import { formToIcp, proposalToForm } from "../lib/icp/form";
import { countryName, industryName, sizeName } from "../lib/leads/display";
import { rankLeads } from "../lib/ranking/rank";
import { accessible, closeLead, confirmExample, goTo, names, openLead, panel, rowsOf, tick, watch, ownerSummary } from "./helpers";

// Launch polish (PF-9): where the leads table starts, its rows on a phone, a saved list's name, a demo lead's LinkedIn line and the
// contact on the privacy page, in light and dark. Every person here is invented.
//
// The pictures of /results go to docs/rounds/pf-9/ (kept in git). They are taken when missing; to take them again:
// npx playwright test e2e/polish.e2e.ts --update-snapshots=all

function ranking(id: ExampleId) {
  const read = formToIcp(proposalToForm(EXAMPLES.find((e) => e.id === id)!.proposal));
  if (!read.ok) throw new Error("the example should be complete");
  return { icp: read.icp, ...rankLeads(EXAMPLE_LEADS[id], read.icp) };
}

const onPhone = (info: TestInfo) => info.project.name === "phone";
const profileButton = (page: Page, heading: string) => page.getByRole("button", { name: heading, exact: true });
const profileFacts = (page: Page, heading: string) => page.getByRole("region", { name: heading, exact: true }).locator("dl");
const boxOf = async (page: Page, text: string) => (await page.getByText(text, { exact: true }).boundingBox())!;

/** At 390 x 844 the first lead row starts in the upper half and no row is over 76px; at 1280 x 800 five rows need no scrolling. */
async function startsHigh(page: Page, table: string, info: TestInfo) {
  const rows = rowsOf(page, table);
  await expect(rows.first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => window.scrollY), "nothing has been scrolled").toBe(0);
  if (onPhone(info)) {
    expect(page.viewportSize()).toEqual({ width: 390, height: 844 });
    const top = (await rows.first().boundingBox())!.y;
    console.log(`${table}: the first row starts at ${top}px`); // CI's fonts differ from a Mac's: its log shows how much room is left
    expect(top, `${table}: the first row starts in the upper half`).toBeLessThan(422);
    for (const row of await rows.all()) expect((await row.boundingBox())!.height, `${table}: a compact row`).toBeLessThanOrEqual(76);
    const box = page.getByRole("table", { name: table }).locator("..");
    expect(await box.evaluate((el) => el.scrollWidth - el.clientWidth), `${table}: nothing scrolls sideways`).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  } else {
    expect(page.viewportSize()).toEqual({ width: 1280, height: 800 });
    const fifth = (await rows.nth(4).boundingBox())!;
    console.log(`${table}: the fifth row ends at ${fifth.y + fifth.height}px`);
    expect(fifth.y + fifth.height, `${table}: five rows without scrolling`).toBeLessThanOrEqual(800);
  }
}

for (const theme of ["light", "dark"] as const) {
  test.describe(theme, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
    });

    test("the leads page: the table starts high, with the profile, the rule and owner mode folded above it", async ({ page, baseURL }, info) => {
      const seen = watch(page, baseURL!);
      await seen.start();
      await page.goto("/results", { waitUntil: "networkidle" });
      await startsHigh(page, UI.listName, info);

      const notice = await boxOf(page, UI.notice);
      if (!onPhone(info)) expect(notice.height, "the demo notice is one line").toBeLessThan(25);

      // Open on a computer, closed on a phone.
      const toggle = profileButton(page, UI.profileHeading);
      const facts = profileFacts(page, UI.profileHeading);
      await expect(page.getByRole("heading", { name: UI.profileHeading })).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-expanded", String(!onPhone(info)));
      await expect(facts).toBeVisible({ visible: !onPhone(info) });
      // Its arrow says the same to the eye: turned down when open.
      const arrow = toggle.locator('[aria-hidden="true"]');
      await expect(arrow).toHaveCSS("rotate", onPhone(info) ? "none" : "90deg");
      await expect(arrow).toHaveCSS("font-size", "12px");

      const [first, rule, owner] = [(await toggle.boundingBox())!, await boxOf(page, UI.ruleHeading), (await ownerSummary(page).boundingBox())!];
      if (onPhone(info)) {
        expect(rule.y, "stacked").toBeGreaterThanOrEqual(first.y + first.height);
        expect(owner.y).toBeGreaterThanOrEqual(rule.y + rule.height);
        expect(owner.y + owner.height - first.y, "and small").toBeLessThanOrEqual(120);
      } else {
        const middle = (box: { y: number; height: number }) => box.y + box.height / 2;
        for (const other of [rule, owner]) expect(Math.abs(middle(other) - middle(first)), "on one row").toBeLessThanOrEqual(4);
        expect(rule.x).toBeGreaterThan(first.x + first.width);
        expect(owner.x).toBeGreaterThan(rule.x + rule.width);
      }
      await accessible(page);

      const size = page.viewportSize()!;
      const picture = `docs/rounds/pf-9/results-${size.width}x${size.height}-${theme}.png`;
      if (info.config.updateSnapshots === "all" || !existsSync(picture)) await page.screenshot({ path: picture });

      // The button says whether the profile is open, by pointer and by keyboard.
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", String(onPhone(info)));
      await expect(facts).toBeVisible({ visible: onPhone(info) });
      await toggle.press("Enter");
      await expect(toggle).toHaveAttribute("aria-expanded", String(!onPhone(info)));
      if (onPhone(info)) await toggle.press("Enter");
      await expect(facts).toBeVisible();
      await expect(facts).toContainText(UI.profileBuyers);

      await expect(page.getByText(UI.ruleHigh)).toBeHidden();
      await page.getByText(UI.ruleHeading, { exact: true }).click();
      await expect(page.getByText(UI.ruleHigh)).toBeVisible();
      await ownerSummary(page).click();
      await expect(page.getByLabel(UI.ownerLabel, { exact: true })).toBeVisible();
      await accessible(page);

      expect(seen.outside, "requests to other hosts").toEqual([]);
      expect(seen.problems, "console errors and page errors").toEqual([]);
    });

    test("a searched list of each example, and a saved one, start high too", async ({ page }, info) => {
      for (const id of EXAMPLE_IDS) {
        await page.goto("/start", { waitUntil: "networkidle" });
        await confirmExample(page, id);
        await expect(names(rowsOf(page, UI.listName)).first()).toHaveText(ranking(id).ranked[0].lead.person.fullName);
        await expect(page.getByText(UI.savedHere, { exact: true })).toBeVisible();
        await startsHigh(page, UI.listName, info);
        await accessible(page);
      }
      await goTo(page, UI.navSaved);
      await page.getByRole("button", { name: new RegExp(`^${UI.openProfile}: `) }).first().click();
      await page.waitForURL("**/results");
      await startsHigh(page, UI.savedListName, info);
      await accessible(page);
    });

    test("on a phone a lead is a compact row: name and fit, job title and company, country", async ({ page }, info) => {
      test.skip(!onPhone(info), "a wide screen keeps its columns");
      await page.goto("/results", { waitUntil: "networkidle" });
      const { ranked } = ranking(EXAMPLES[0].id);
      const rows = rowsOf(page, UI.listName);
      // Still a table: a header row and one row for each lead.
      await expect(page.getByRole("table", { name: UI.listName }).getByRole("row")).toHaveCount(ranked.length + 1);

      const { lead } = ranked[0];
      const row = rows.first();
      const name = row.getByRole("button", { name: lead.person.fullName, exact: true });
      const who = row.locator('[data-line="who"]');
      const where = row.locator('[data-line="where"]');
      await expect(who).toHaveText(`${lead.person.jobTitle} · ${lead.company.name}`, { useInnerText: true });
      await expect(where).toHaveText(countryName(lead.company.hqCountry), { useInnerText: true });
      await expect(row).not.toContainText(lead.company.industry!, { useInnerText: true });
      await expect(row).not.toContainText(sizeName(lead.company.sizeRange), { useInnerText: true });

      const middle = async (locator: ReturnType<Page["locator"]>) => {
        const box = (await locator.boundingBox())!;
        return box.y + box.height / 2;
      };
      const line = await middle(name);
      for (const beside of [tick(page, lead.person.fullName), row.getByText(UI.bandHigh, { exact: true })]) expect(Math.abs((await middle(beside)) - line), "on the first line").toBeLessThanOrEqual(4);
      expect((await who.boundingBox())!.y).toBeGreaterThan((await name.boundingBox())!.y);
      expect((await where.boundingBox())!.y).toBeGreaterThan((await who.boundingBox())!.y);

      // A press on the row opens the panel, which holds what the row leaves out.
      await where.click();
      await expect(panel(page).getByRole("heading", { level: 2, name: lead.person.fullName })).toBeVisible();
      await expect(panel(page)).toContainText(lead.company.industry!);
      await expect(panel(page)).toContainText(sizeName(lead.company.sizeRange));
      await closeLead(page);
    });

    test("a saved list gets a short name, and opened it still shows the whole profile", async ({ page }, info) => {
      await page.goto("/start", { waitUntil: "networkidle" });
      await confirmExample(page, "US");
      await expect(page.getByText(UI.savedHere, { exact: true })).toBeVisible();
      await goTo(page, UI.navSaved);
      const short = "Transportation, trucking and… +1 · United States";
      await expect(rowsOf(page, UI.savedProfiles).getByRole("rowheader")).toHaveText(short);
      await accessible(page);

      await page.getByRole("button", { name: `${UI.openProfile}: ${short}` }).click();
      await page.waitForURL("**/results");
      const heading = `${UI.openedHeading}: ${short}`;
      if (onPhone(info)) await profileButton(page, heading).click();
      for (const industry of ranking("US").icp.industries) await expect(profileFacts(page, heading)).toContainText(industryName(industry));
      await accessible(page);
    });

    test("a demo lead's LinkedIn line is words; a real lead keeps its link", async ({ page, baseURL }) => {
      const seen = watch(page, baseURL!);
      await seen.start();
      await page.goto("/start", { waitUntil: "networkidle" });
      await confirmExample(page, "UK");
      const demo = ranking("UK").ranked.find((r) => r.lead.person.linkedinUrl)!.lead;
      let open = await openLead(page, demo.person.fullName);
      await expect(open.getByText(UI.linkedinInvented, { exact: true })).toBeVisible();
      await expect(open.getByRole("link", { name: UI.linkedin })).toHaveCount(0);
      await expect(page.locator('a[href*="linkedin.example.com"]')).toHaveCount(0);
      await accessible(page);
      await closeLead(page);

      // A lead from the user's own file is a real one: its link stays. It is not pressed here.
      const address = "https://www.linkedin.com/in/demo-nobody";
      const file = ["Full Name,Job Title,Company,Website,Industry,Company Country,Company Size,LinkedIn URL", `Ada Sample,Operations Director,Café Beispiel Hof,hof.example.com,food production,United Kingdom,80,${address}`].join("\r\n");
      await goTo(page, UI.navImport);
      await page.getByLabel(UI.importFile).setInputFiles({ name: "invented.csv", mimeType: "text/csv", buffer: Buffer.from(file, "utf8") });
      open = await openLead(page, "Ada Sample");
      await expect(open.getByRole("link", { name: UI.linkedin })).toHaveAttribute("href", address);
      await expect(open.getByText(UI.linkedinInvented)).toHaveCount(0);
      await accessible(page);

      expect(seen.outside, "requests to other hosts").toEqual([]);
      expect(seen.problems, "console errors and page errors").toEqual([]);
    });

    test("the privacy page gives a contact address as a mail link", async ({ page, baseURL }) => {
      const seen = watch(page, baseURL!);
      await seen.start();
      await page.goto("/privacy", { waitUntil: "networkidle" });
      const who = page.getByRole("region", { name: PRIVACY.sections[0].heading });
      await expect(who.getByRole("listitem").nth(1)).toHaveText(`Contact: ${CONTACT}`);
      await expect(who.getByRole("link", { name: CONTACT })).toHaveAttribute("href", `mailto:${CONTACT}`);
      await accessible(page);
      expect(seen.outside, "requests to other hosts").toEqual([]);
      expect(seen.problems, "console errors and page errors").toEqual([]);
    });
  });
}
