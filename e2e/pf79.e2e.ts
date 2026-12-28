import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Route } from "@playwright/test";
import { UI } from "../app/wording";
import { IMPORT_MESSAGES } from "../lib/csv/messages";
import { DRAFT_MESSAGES, DRAFT_NEXT } from "../lib/email/draftMessages";
import { PROFILE_MESSAGES } from "../lib/icp/messages";
import { PROVIDER_MESSAGES } from "../lib/providers/messages";
import { RESEARCH_MESSAGES } from "../lib/research/messages";
import { bulkBar, closeLead, confirmExample, goTo, names, openLead, openMore, ownerSummary, panel, rowsOf, serverAiOn, settled, tick } from "./helpers";

// PF-79: every page and every state behind a click, scanned by axe in light and in dark, on a computer and a phone (the two
// projects). A state that should say something also has its sentence checked. Error answers are made here, in the browser: the
// test server has data and AI off, and nothing leaves the machine. Every person and company is invented.

const SCHEMES = ["light", "dark"] as const;

/** Scans what is on screen. Soft: one run lists every finding. A picture is kept (e2e/screenshots, not committed). */
async function scan(page: Page, state: string) {
  await settled(page);
  const found = (await new AxeBuilder({ page }).analyze()).violations;
  const lines = found.map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes[0]?.target.join(" ")}`);
  expect.soft(lines, state).toEqual([]);
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), `${state}: no sideways scroll`).toBeLessThanOrEqual(page.viewportSize()!.width);
  const { colorScheme, name } = { colorScheme: await page.evaluate(() => (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")), name: test.info().project.name };
  await page.screenshot({ path: `e2e/screenshots/pf-79/${name}-${colorScheme}-${state.replaceAll(/[^a-z0-9]+/gi, "-")}.png` });
}

const answer = (status: number, body: object) => (route: Route) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
const refusal = (status: number, kind: string, message: string) => answer(status, { ok: false, error: { kind, message } });

const csv = (name: string, text: string) => ({ name, mimeType: "text/csv", buffer: Buffer.from(text, "utf8") });
const IMPORTED = [
  "Full Name,Job Title,Company,Website,Industry,Company Country,Company Size",
  "Ada Sample,Operations Director,Café Beispiel Hof,hof.example.com,food production,United Kingdom,80",
  "Ben Muster,Marketing Manager,Bäckerei Muster Tor,tor.example.net,food & beverages,Austria,20",
  ",Chef,Leer Beispiel,leer.example.org,restaurants,Germany,5",
].join("\r\n");

for (const scheme of SCHEMES) {
  test.describe(scheme, () => {
    test.use({ colorScheme: scheme });

    test("every page as it first loads", async ({ page }) => {
      for (const path of ["/", "/start", "/results", "/workspace", "/outreach", "/import", "/settings", "/privacy", "/plans", "/no-such-page"]) {
        await page.goto(path, { waitUntil: "networkidle" });
        await scan(page, `page ${path}`);
      }
      await expect(page.getByText(UI.notFoundText)).toBeVisible();
    });

    test("find leads: empty, filled and refused", async ({ page }) => {
      await page.route("**/api/search", refusal(402, "out_of_credits", PROVIDER_MESSAGES.pdl.out_of_credits));
      await page.goto("/start", { waitUntil: "networkidle" });
      await expect(page.getByText(UI.profileEmptyNoAi)).toBeVisible();
      await openMore(page);
      await page.getByRole("combobox", { name: UI.knownIndustries }).fill("zzzz");
      await expect(page.getByText(UI.pickerEmpty)).toBeVisible();
      await scan(page, "picker with no match");
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: UI.fillMyself }).click();
      await page.getByRole("button", { name: UI.confirm }).click();
      await expect(page.getByRole("alert").filter({ hasText: UI.missingIntro })).toBeVisible();
      await scan(page, "own form with fields missing");

      await page.getByLabel(UI.exampleLabel).selectOption("SE");
      await ownerSummary(page).click();
      await scan(page, "access code box open");
      await page.getByRole("button", { name: UI.confirm }).click();
      await expect(page.getByRole("alert").filter({ hasText: PROVIDER_MESSAGES.pdl.out_of_credits })).toBeVisible();
      await scan(page, "search refused");
    });

    test("find leads with AI on: a suggestion that cannot be made", async ({ page }) => {
      await serverAiOn(page);
      await page.route("**/api/profile", refusal(503, "not_set_up", PROFILE_MESSAGES.not_set_up));
      await page.goto("/start", { waitUntil: "networkidle" });
      await expect(page.getByText(UI.profileEmpty)).toBeVisible();
      await page.getByLabel(UI.descriptionLabel).fill("We sell invented route planning software to hauliers.");
      await page.getByRole("button", { name: UI.suggest }).click();
      await expect(page.getByRole("alert").filter({ hasText: PROFILE_MESSAGES.not_set_up })).toBeVisible();
      await scan(page, "no suggestion");
    });

    test("leads: filters, export, a lead's panel, its research and a note", async ({ page }) => {
      await page.goto("/start", { waitUntil: "networkidle" });
      await confirmExample(page, "US");
      await scan(page, "leads");

      await page.getByLabel(UI.filterFit, { exact: true }).selectOption({ label: UI.bandHigh });
      await page.getByLabel(UI.filterIndustry, { exact: true }).selectOption({ label: "Computer software" });
      await expect(page.getByText(UI.noRows)).toBeVisible();
      await scan(page, "filters that hide every lead");
      await page.getByLabel(UI.filterFit, { exact: true }).selectOption({ label: UI.filterAll });
      await page.getByLabel(UI.filterIndustry, { exact: true }).selectOption({ label: UI.filterAll });

      await page.getByRole("banner").getByText(UI.exportTop, { exact: true }).click();
      await scan(page, "export choices");
      await page.keyboard.press("Escape");

      const open = await openLead(page, "Alex Sample");
      await scan(page, "lead panel");
      await open.getByText(UI.showRecord, { exact: true }).click();
      await open.getByRole("button", { name: UI.findEmail }).click();
      await open.getByRole("button", { name: UI.draftEmail }).click();
      await expect(open.getByRole("region", { name: `${UI.draftHeading} Alex Sample` })).toBeVisible();
      await scan(page, "lead panel with record, address and draft");
      await open.getByRole("button", { name: UI.researchButton }).click();
      await open.getByText(UI.briefSource).first().click();
      await scan(page, "company research");
      await open.getByRole("button", { name: UI.reportResearch }).click();
      await open.getByRole("button", { name: UI.reportLead }).click();
      await scan(page, "both report forms");
    });

    test("leads: a draft and an address that cannot be given", async ({ page }) => {
      const rejected = `${DRAFT_MESSAGES.rejected} It names a city that is not in the record or your description: “munich”.`;
      await page.route("**/api/draft", refusal(422, "rejected", rejected));
      await page.goto("/start", { waitUntil: "networkidle" });
      await confirmExample(page, "DE");
      const name = (await names(rowsOf(page, UI.listName)).first().innerText()).trim();
      const open = await openLead(page, name);
      await open.getByRole("button", { name: UI.draftEmail }).click();
      await expect(open.getByRole("alert").filter({ hasText: `${rejected} ${DRAFT_NEXT.rejected}` })).toBeVisible();
      await scan(page, "rejected draft");
    });

    test("import: the files it refuses, the rows it skips, and a lead without answers", async ({ page }) => {
      await page.goto("/import", { waitUntil: "networkidle" });
      const file = page.getByLabel(UI.importFile);
      for (const [state, given, says] of [
        ["empty file", csv("a.csv", ""), IMPORT_MESSAGES.empty_file],
        ["no name column", csv("b.csv", "Company\r\nMuster"), IMPORT_MESSAGES.no_name_column],
        ["no company column", csv("c.csv", "Full Name\r\nJane Sample"), IMPORT_MESSAGES.no_company_column],
        ["file too large", csv("d.csv", "x".repeat(2_000_001)), UI.importTooBig],
      ] as const) {
        await file.setInputFiles(given);
        await expect(page.getByRole("alert").filter({ hasText: says })).toBeVisible();
        await scan(page, state);
      }
      await file.setInputFiles(csv("e.csv", "Full Name,Company\r\n,Muster"));
      await expect(page.getByText(UI.importNoLeads)).toBeVisible();
      await expect(page.getByText(UI.importSkippedNext)).toBeVisible();
      await scan(page, "no lead could be read");

      await file.setInputFiles(csv("f.csv", IMPORTED));
      await expect(page.getByText(UI.importNeedsProfile)).toBeVisible();
      await scan(page, "rows skipped and no profile");
      await page.getByRole("link", { name: UI.profileLink }).click();
      await confirmExample(page, "UK");
      await goTo(page, UI.navImport);

      await page.route("**/api/email", refusal(402, "out_of_credits", PROVIDER_MESSAGES.hunter.out_of_credits));
      await page.route("**/api/research", refusal(422, "site_forbids", RESEARCH_MESSAGES.site_forbids));
      const open = await openLead(page, "Ada Sample");
      await open.getByRole("button", { name: UI.findEmail }).click();
      await expect(open.getByText(PROVIDER_MESSAGES.hunter.out_of_credits)).toBeVisible();
      await open.getByRole("button", { name: UI.researchButton }).click();
      await expect(open.getByText(RESEARCH_MESSAGES.site_forbids)).toBeVisible();
      await scan(page, "no address and no research");
      await closeLead(page);

      await page.route("**/api/research", answer(200, { ok: true, research: { pages: [], signals: [], droppedSignals: 1, brief: null, droppedSentences: 0, noBrief: "failed" } }));
      const second = await openLead(page, "Ben Muster");
      await second.getByRole("button", { name: UI.researchButton }).click();
      await expect(second.getByText(UI.signalsNone)).toBeVisible();
      await expect(second.getByText(UI.briefFailed)).toBeVisible();
      await scan(page, "research with no reason and no brief");
    });

    test("saved lists, outreach and settings: empty, filled and asked", async ({ page }) => {
      await page.goto("/workspace", { waitUntil: "networkidle" });
      await expect(page.getByText(UI.logEmpty)).toBeVisible();
      await page.goto("/start", { waitUntil: "networkidle" });
      await confirmExample(page, "DE");
      await expect(page.getByText(UI.savedHere)).toBeVisible();
      await goTo(page, UI.navSaved);
      await page.getByRole("button", { name: new RegExp(`^${UI.openProfile}: `) }).click();
      await page.waitForURL("**/results");
      await goTo(page, UI.navSaved);
      await scan(page, "a saved list");
      await page.getByRole("button", { name: new RegExp(`^${UI.renameProfile}: `) }).click();
      await scan(page, "renaming a list");
      await page.getByRole("button", { name: UI.cancel }).click();
      await page.getByRole("button", { name: new RegExp(`^${UI.deleteProfile}: `) }).click();
      await scan(page, "asked before deleting a list");
      await page.getByRole("button", { name: UI.cancel }).click();

      await goTo(page, UI.navLeads);
      const first = names(rowsOf(page, UI.savedListName)).first();
      const name = (await first.innerText()).trim();
      await tick(page, name).check();
      await scan(page, "a ticked lead");
      await bulkBar(page).getByRole("button", { name: UI.addToOutreach, exact: true }).click();
      await goTo(page, UI.navOutreach);
      await scan(page, "outreach with a lead");
      await page.getByRole("button", { name, exact: true }).click();
      await scan(page, "outreach details");
      await page.keyboard.press("Escape");

      await goTo(page, UI.navSettings);
      const address = page.getByLabel(UI.crmAddressLabel);
      for (const [given, says] of [
        ["http://hooks.example.com/a", UI.crmNotHttps],
        ["https://someone:secret@hooks.example.com/a", UI.crmHasCredentials],
        ["not an address", UI.crmBadAddress],
      ] as const) {
        await address.fill(given);
        await page.getByRole("button", { name: UI.settingsSave }).click();
        await expect(page.getByRole("alert").filter({ hasText: says })).toBeVisible();
      }
      await scan(page, "settings with a refused address");
      await page.getByRole("button", { name: UI.eraseEverything, exact: true }).click();
      await scan(page, "asked before deleting everything");
      await page.getByRole("button", { name: UI.eraseYes }).click();
      await expect(page.getByText(UI.erased)).toBeVisible();
      await scan(page, "everything deleted");
    });

    test("a browser that keeps nothing says so, and what to do", async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(window, "localStorage", {
          get() {
            throw new DOMException("blocked", "SecurityError");
          },
        });
      });
      await page.goto("/workspace", { waitUntil: "networkidle" });
      await expect(page.getByText(UI.workspaceBlocked)).toBeVisible();
      await scan(page, "saved lists with storage blocked");
      await page.goto("/settings", { waitUntil: "networkidle" });
      await scan(page, "settings with storage blocked");
    });

    test("a page that breaks says so, and comes back on 'Try again'", async ({ page }) => {
      // The Leads page asks the browser for its width while it is drawn; here that one question fails, until it is allowed again.
      await page.addInitScript(() => {
        const real = window.matchMedia.bind(window);
        window.matchMedia = (query: string) => {
          if (query === "(width >= 48rem)" && !document.documentElement.dataset.mended) throw new Error("invented failure");
          return real(query);
        };
      });
      await page.goto("/results");
      await expect(page.getByRole("heading", { level: 2, name: UI.crashHeading })).toBeVisible();
      await expect(page.getByText(UI.crashText)).toBeVisible();
      await scan(page, "a broken page");
      await page.evaluate(() => (document.documentElement.dataset.mended = "yes"));
      await page.getByRole("button", { name: UI.crashRetry }).click();
      await expect(page.getByRole("heading", { level: 2, name: UI.crashHeading })).toHaveCount(0);
      await expect(panel(page)).toHaveCount(0);
      await expect(page.getByRole("table", { name: UI.listName })).toBeVisible();
    });
  });
}
