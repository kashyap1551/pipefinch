import { expect, test, type Locator, type Page } from "@playwright/test";
import { UI } from "../app/wording";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLES, type ExampleId } from "../lib/demo/examples";
import { leadForDraft } from "../lib/email/draftRequest";
import { templateDraft } from "../lib/email/template";
import { formToIcp, proposalToForm } from "../lib/icp/form";
import { rankLeads } from "../lib/ranking/rank";
import { PREFIX, WORKSPACE_KEY } from "../lib/workspace/store";
import { E2E_ACCESS_CODE } from "../playwright.config";
import { accessible, closeLead, confirmExample, goTo, names, openLead, rowsOf, watch } from "./helpers";

// What is saved in the browser, with data and AI switched off in the server. Every person here is invented.

function ranking(id: ExampleId) {
  const read = formToIcp(proposalToForm(EXAMPLES.find((e) => e.id === id)!.proposal));
  if (!read.ok) throw new Error("the example should be complete");
  return rankLeads(EXAMPLE_LEADS[id], read.icp);
}

const profiles = (page: Page) => rowsOf(page, UI.savedProfiles);
const stored = (page: Page) => page.evaluate(() => ({ ...localStorage }) as Record<string, string>);
/** The quiet note itself: the line by the confirm button ends in the same words. */
const savedNote = (scope: Page | Locator) => scope.getByText(UI.savedHere, { exact: true });

test("save → reload → still there → delete everything", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();

  await page.goto("/workspace", { waitUntil: "networkidle" });
  await expect(page.getByText(UI.workspaceEmpty)).toBeVisible();
  await expect(page.getByText(UI.logEmpty)).toBeVisible();
  await accessible(page);

  // Owner mode on, so that the test can show that the code is never written.
  await page.goto("/start", { waitUntil: "networkidle" });
  await page.getByText(UI.ownerHeading, { exact: true }).click();
  await page.getByLabel(UI.ownerLabel, { exact: true }).fill(E2E_ACCESS_CODE);
  await confirmExample(page, "DE");
  const { ranked } = ranking("DE");
  const shown = ranked.slice(0, 5); // an owner asks for five
  await expect(rowsOf(page, UI.listName)).toHaveCount(shown.length);
  await expect(savedNote(page)).toBeVisible();

  const { lead } = shown[0];
  const name = lead.person.fullName;
  const open = await openLead(page, name);
  await open.getByRole("button", { name: UI.draftEmail }).click();
  await expect(savedNote(open.getByRole("region", { name: `${UI.draftHeading} ${name}` }))).toBeVisible();
  await closeLead(page);
  await page.getByRole("banner").getByText(UI.exportTop, { exact: true }).click();
  await Promise.all([page.waitForEvent("download"), page.getByRole("banner").getByRole("button", { name: UI.hubspot }).click()]);

  await page.evaluate(() => localStorage.setItem("someone-elses-key", "stays"));
  const kept = await stored(page);
  expect(Object.keys(kept).filter((k) => k.startsWith(PREFIX))).toEqual([WORKSPACE_KEY]);
  expect(JSON.stringify(kept)).not.toContain(E2E_ACCESS_CODE);

  // A full load: the page's memory is gone, the browser's storage is not.
  await page.goto("/workspace", { waitUntil: "networkidle" });
  await page.reload({ waitUntil: "networkidle" });
  await expect(profiles(page)).toHaveCount(1);
  // PF-36: the first cell is now the tick box of the list (Add to outreach); the number of leads is the second.
  await expect(profiles(page).first().getByRole("cell").nth(1)).toHaveText(String(shown.length));
  const template = templateDraft(leadForDraft(lead), "en");
  const savedDraft = page.getByRole("region", { name: `${UI.savedDraftFor} ${name} (${UI.langEn})` });
  await expect(savedDraft).toContainText(template.subject);
  const log = rowsOf(page, UI.logHeading);
  await expect(log).toHaveCount(1);
  await expect(log.first()).toContainText(UI.hubspot);
  await accessible(page);

  // "Open" shows the list on the leads page, with the draft in the lead's panel.
  await page.getByRole("button", { name: new RegExp(`^${UI.openProfile}: `) }).click();
  await page.waitForURL("**/results");
  await expect(rowsOf(page, UI.savedListName)).toHaveCount(shown.length);
  await expect(page.getByText(UI.savedDemo)).toBeVisible();
  await expect(page.getByText(UI.openedNote)).toBeVisible();
  const again = await openLead(page, name);
  await expect(again.getByRole("region", { name: `${UI.savedDraftFor} ${name}` })).toContainText(template.subject);
  await accessible(page);
  await closeLead(page);

  await goTo(page, UI.navSaved);
  await page.getByRole("button", { name: new RegExp(`^${UI.renameProfile}: `) }).click();
  await page.getByLabel(UI.newName).fill("Warehouses first");
  await page.getByRole("button", { name: UI.saveName }).click();
  await page.reload({ waitUntil: "networkidle" });
  await expect(profiles(page).getByRole("rowheader")).toHaveText("Warehouses first");

  // Delete everything is in Settings. It asks first, and "Cancel" keeps it all.
  await goTo(page, UI.navSettings);
  await page.getByRole("button", { name: UI.eraseEverything, exact: true }).click();
  await expect(page.getByText(UI.eraseAsk)).toBeVisible();
  await accessible(page);
  await page.getByRole("button", { name: UI.cancel }).click();
  expect(Object.keys(await stored(page))).toContain(WORKSPACE_KEY);
  await page.getByRole("button", { name: UI.eraseEverything, exact: true }).click();
  await page.getByRole("button", { name: UI.eraseYes }).click();
  await expect(page.getByText(UI.erased)).toBeVisible();
  expect(await stored(page)).toEqual({ "someone-elses-key": "stays" });
  await goTo(page, UI.navSaved);
  await expect(page.getByText(UI.workspaceEmpty)).toBeVisible();
  // The page's memory does not bring it back: the leads page is as on a first visit.
  await goTo(page, UI.navLeads);
  await expect(page.getByRole("heading", { name: UI.profileHeading })).toBeVisible();
  await page.goto("/workspace", { waitUntil: "networkidle" });
  await expect(page.getByText(UI.workspaceEmpty)).toBeVisible();

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("one profile can be deleted, after a question", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "UK");
  await expect(savedNote(page)).toBeVisible();
  await goTo(page, UI.navFind);
  await confirmExample(page, "SE");
  // The second search has answered and been saved.
  await expect(names(rowsOf(page, UI.listName)).first()).toHaveText(ranking("SE").ranked[0].lead.person.fullName);
  await expect(savedNote(page)).toBeVisible();
  expect(ranking("UK").ranked.length).toBe(EXAMPLE_LEADS.UK.length);
  await goTo(page, UI.navSaved);
  await expect(profiles(page)).toHaveCount(2);
  await profiles(page).first().getByRole("button", { name: new RegExp(`^${UI.deleteProfile}: `) }).click();
  await expect(page.getByText(UI.deleteProfileAsk)).toBeVisible();
  await page.getByRole("button", { name: UI.deleteProfileYes }).click();
  await expect(profiles(page)).toHaveCount(1);
  // The deleted profile's list is gone from the leads page too, and does not come back into the browser.
  await goTo(page, UI.navLeads);
  await expect(page.getByRole("heading", { name: UI.noListHeading })).toBeVisible();
  await goTo(page, UI.navSaved);
  await expect(profiles(page)).toHaveCount(1);
  await page.reload({ waitUntil: "networkidle" });
  await expect(profiles(page)).toHaveCount(1);
});

test("with the browser's storage blocked, the tool still works and says that nothing is kept", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });

  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "DE");
  await expect(rowsOf(page, UI.listName)).toHaveCount(ranking("DE").ranked.length);
  await expect(page.getByText(UI.saveFailed)).toBeVisible();
  const name = ranking("DE").ranked[0].lead.person.fullName;
  const open = await openLead(page, name);
  await open.getByRole("button", { name: UI.draftEmail }).click();
  await expect(open.getByRole("region", { name: `${UI.draftHeading} ${name}` })).toContainText(UI.draftTemplate);
  await expect(savedNote(page)).toHaveCount(0);
  await closeLead(page);

  await goTo(page, UI.navSaved);
  await expect(page.getByText(UI.workspaceBlocked)).toBeVisible();
  await accessible(page);

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});
