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
import { accessible, watch } from "./helpers";

// What is saved in the browser, with data and AI switched off in the server. Every person here is invented.

function ranking(id: ExampleId) {
  const read = formToIcp(proposalToForm(EXAMPLES.find((e) => e.id === id)!.proposal));
  if (!read.ok) throw new Error("the example should be complete");
  return rankLeads(EXAMPLE_LEADS[id], read.icp);
}

async function confirmExample(page: Page, id: ExampleId) {
  await page.getByLabel(UI.exampleLabel).selectOption(id);
  await page.getByRole("button", { name: UI.confirm }).click();
}

const cardsOf = (page: Page, list: string) => page.getByRole("list", { name: list }).locator(":scope > li");
const profiles = (page: Page) => page.getByRole("list", { name: UI.savedProfiles }).locator(":scope > li");
const stored = (page: Page) => page.evaluate(() => ({ ...localStorage }) as Record<string, string>);
/** The quiet note itself: the sentence above the confirm button ends in the same words. */
const savedNote = (scope: Page | Locator) => scope.getByText(UI.savedHere, { exact: true });

test("save → reload → still there → delete everything", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();

  await page.goto("/workspace", { waitUntil: "networkidle" });
  await expect(page.getByText(UI.workspaceEmpty)).toBeVisible();
  await expect(page.getByText(UI.logEmpty)).toBeVisible();
  await accessible(page);

  // Owner mode on, so that the test can show that the code is never written.
  await page.goto("/profile", { waitUntil: "networkidle" });
  await page.getByText(UI.ownerHeading, { exact: true }).click();
  await page.getByLabel(UI.ownerLabel, { exact: true }).fill(E2E_ACCESS_CODE);
  await confirmExample(page, "T2");
  const { ranked } = ranking("T2");
  const shown = ranked.slice(0, 5); // an owner asks for five
  const cards = cardsOf(page, UI.listName);
  await expect(cards).toHaveCount(shown.length);
  await expect(savedNote(page)).toBeVisible();

  const { lead } = shown[0];
  const name = lead.person.fullName;
  await cards.first().getByRole("checkbox", { name: `${UI.pick} ${name}` }).check();
  await cards.first().getByRole("button", { name: UI.draftEmail }).click();
  const panel = cards.first().getByRole("region", { name: `${UI.draftHeading} ${name}` });
  await expect(savedNote(panel)).toBeVisible();
  await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: UI.download }).click()]);

  await page.evaluate(() => localStorage.setItem("someone-elses-key", "stays"));
  const kept = await stored(page);
  expect(Object.keys(kept).filter((k) => k.startsWith(PREFIX))).toEqual([WORKSPACE_KEY]);
  expect(JSON.stringify(kept)).not.toContain(E2E_ACCESS_CODE);

  // A full load: the page's memory is gone, the browser's storage is not.
  await page.goto("/workspace", { waitUntil: "networkidle" });
  await page.reload({ waitUntil: "networkidle" });
  await expect(profiles(page)).toHaveCount(1);
  const template = templateDraft(leadForDraft(lead), "en");
  await page.getByRole("button", { name: new RegExp(`^${UI.openProfile}: `) }).click();
  await expect(cardsOf(page, UI.savedListName)).toHaveCount(shown.length);
  await expect(page.getByText(UI.savedDemo)).toBeVisible();
  const saved = page.getByRole("region", { name: `${UI.savedDraftFor} ${name} (${UI.langEn})` });
  await expect(saved).toContainText(template.subject);
  const log = page.getByRole("table", { name: UI.logHeading }).getByRole("row");
  await expect(log).toHaveCount(2);
  await expect(log.nth(1)).toContainText(UI.hubspot);
  await accessible(page);

  await page.getByRole("button", { name: new RegExp(`^${UI.renameProfile}: `) }).click();
  await page.getByLabel(UI.newName).fill("Warehouses first");
  await page.getByRole("button", { name: UI.saveName }).click();
  await page.reload({ waitUntil: "networkidle" });
  await expect(profiles(page).getByRole("heading", { level: 3 })).toHaveText("Warehouses first");

  // Delete everything asks first, and "Cancel" keeps it all.
  await page.getByRole("button", { name: UI.eraseEverything, exact: true }).click();
  await expect(page.getByText(UI.eraseAsk)).toBeVisible();
  await accessible(page);
  await page.getByRole("button", { name: UI.cancel }).click();
  await expect(profiles(page)).toHaveCount(1);
  await page.getByRole("button", { name: UI.eraseEverything, exact: true }).click();
  await page.getByRole("button", { name: UI.eraseYes }).click();
  await expect(page.getByText(UI.erased)).toBeVisible();
  await expect(page.getByText(UI.workspaceEmpty)).toBeVisible();
  expect(await stored(page)).toEqual({ "someone-elses-key": "stays" });
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByText(UI.workspaceEmpty)).toBeVisible();

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("one profile can be deleted, after a question", async ({ page }) => {
  await page.goto("/profile", { waitUntil: "networkidle" });
  await confirmExample(page, "T1");
  await expect(savedNote(page)).toBeVisible();
  await confirmExample(page, "T3");
  // The second search has answered and been saved.
  await expect(cardsOf(page, UI.listName).first().getByRole("heading", { level: 3 })).toHaveText(ranking("T3").ranked[0].lead.person.fullName);
  await expect(savedNote(page)).toBeVisible();
  await page.getByRole("link", { name: UI.workspaceLink }).first().click();
  await expect(profiles(page)).toHaveCount(2);
  await profiles(page).first().getByRole("button", { name: new RegExp(`^${UI.deleteProfile}: `) }).click();
  await expect(page.getByText(UI.deleteProfileAsk)).toBeVisible();
  await page.getByRole("button", { name: UI.deleteProfileYes }).click();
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

  await page.goto("/profile", { waitUntil: "networkidle" });
  await confirmExample(page, "T2");
  const cards = cardsOf(page, UI.listName);
  await expect(cards).toHaveCount(ranking("T2").ranked.length);
  await expect(page.getByText(UI.saveFailed)).toBeVisible();
  const name = ranking("T2").ranked[0].lead.person.fullName;
  await cards.first().getByRole("checkbox", { name: `${UI.pick} ${name}` }).check();
  await cards.first().getByRole("button", { name: UI.draftEmail }).click();
  await expect(cards.first().getByRole("region")).toContainText(UI.draftTemplate);
  await expect(savedNote(page)).toHaveCount(0);

  await page.getByRole("link", { name: UI.workspaceLink }).first().click();
  await expect(page.getByText(UI.workspaceBlocked)).toBeVisible();
  await accessible(page);

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});
