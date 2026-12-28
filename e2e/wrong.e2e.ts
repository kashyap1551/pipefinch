import { expect, test, type Locator, type Page } from "@playwright/test";
import { CONTACT } from "../app/privacy/text";
import { UI } from "../app/wording";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLES } from "../lib/demo/examples";
import { formToIcp, proposalToForm } from "../lib/icp/form";
import { rankLeads } from "../lib/ranking/rank";
import { reasonCodes } from "../app/results/wrongMail";
import { accessible, closeLead, goTo, names, openLead, openMore, rowsOf, watch } from "./helpers";

// PF-47 part C: "This is wrong" opens the visitor's email app by a mailto: link, in the demo too. Nothing goes to any server.
// Every person here is invented.

const example = EXAMPLES[0];
const read = formToIcp(proposalToForm(example.proposal));
if (!read.ok) throw new Error("the example should be complete");
const { ranked } = rankLeads(EXAMPLE_LEADS[example.id], read.icp);
// The third of the ranking, so that a position of 1 cannot pass by luck.
const third = ranked[2];
const name = third.lead.person.fullName;

const link = (box: Locator) => box.getByRole("link", { name: UI.wrongOpen });
// PF-60: the two links say what each reports.
const open = (box: Locator) => box.getByRole("button", { name: UI.reportLead, exact: true });
const openForDraft = (box: Locator) => box.getByRole("button", { name: UI.reportDraft, exact: true });
const expected = (choice: string, note: string, list: string = example.name) =>
  [
    `${UI.wrongBodyChoice}: ${choice}`,
    `${UI.wrongBodyNote}: ${note}`,
    `${UI.wrongBodyPosition}: 3 ${UI.wrongBodyOf} ${ranked.length}`,
    `${UI.wrongBodyList}: ${list}`,
    `${UI.wrongBodyCodes}: ${reasonCodes(third).join(", ")}`,
  ].join("\r\n");

/** The whole address, as it must be written: percent-encoded, a space as %20 and a line break as %0D%0A (RFC 6068). */
const address = (choice: string, note: string, list?: string) => `mailto:${CONTACT}?subject=${encodeURIComponent("Pipefinch: this is wrong")}&body=${encodeURIComponent(expected(choice, note, list))}`;

/** Every request the page makes from now on, to our server or any other. */
async function requestsFromNow(page: Page) {
  await page.waitForLoadState("networkidle");
  const asked: string[] = [];
  page.on("request", (request) => void asked.push(`${request.method()} ${request.url()}`));
  return asked;
}

test.beforeEach(async ({ page }) => {
  await page.goto("/results", { waitUntil: "networkidle" });
});

test("in a lead's panel: the link carries the choice, the note, the position and the codes, and pressing it asks no server", async ({ page }) => {
  const panel = await openLead(page, name);
  await open(panel).click();
  await expect(open(panel)).toHaveAttribute("aria-expanded", "true");
  for (const choice of [UI.wrongCompany, UI.wrongPerson, UI.wrongReason, UI.wrongDraft, UI.wrongOther]) await expect(panel.getByRole("radio", { name: choice })).not.toBeChecked();
  // Nothing to open until a choice is made.
  await expect(link(panel)).toHaveCount(0);
  await expect(panel.getByRole("button", { name: UI.wrongOpen })).toBeDisabled();

  await panel.getByRole("radio", { name: UI.wrongReason }).check();
  await expect(link(panel)).toHaveAttribute("href", address(UI.wrongReason, UI.wrongBodyNone));
  const note = "Size & country are old: 100% sure? #1";
  await panel.getByLabel(UI.wrongNote).fill(note);
  await expect(link(panel)).toHaveAttribute("href", address(UI.wrongReason, note));

  const href = (await link(panel).getAttribute("href"))!;
  for (const value of [third.lead.person.firstName!, third.lead.person.lastName!, third.lead.company.name]) expect(decodeURIComponent(href).replace(CONTACT, "")).not.toContain(value);
  await accessible(page);

  const asked = await requestsFromNow(page);
  await link(panel).click();
  await page.waitForTimeout(1000);
  expect(asked.filter((request) => !request.includes(" mailto:"))).toEqual([]);
  // The page stays as it was.
  await expect(panel.getByLabel(UI.wrongNote)).toHaveValue(note);
  await closeLead(page);
});

test("under an email draft, with that choice made already; on the saved lists too", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const panel = await openLead(page, name);
  // The example list is saved once a lead is added to the board; only then is a draft of it kept.
  await panel.getByRole("button", { name: UI.addToOutreach }).click();
  await panel.getByRole("button", { name: UI.draftEmail }).click();
  const draft = panel.getByRole("region", { name: `${UI.draftHeading} ${name}` });
  await expect(draft).toBeVisible();
  await openForDraft(draft).click();
  await expect(draft.getByRole("radio", { name: UI.wrongDraft })).toBeChecked();
  await expect(link(draft)).toHaveAttribute("href", address(UI.wrongDraft, UI.wrongBodyNone));

  const asked = await requestsFromNow(page);
  await link(draft).click();
  await page.waitForTimeout(1000);
  expect(asked.filter((request) => !request.includes(" mailto:"))).toEqual([]);
  await accessible(page);
  expect(seen.outside).toEqual([]);

  // The saved draft has the link as well.
  await closeLead(page);
  await goTo(page, UI.navSaved);
  const saved = page.getByRole("region", { name: new RegExp(`^${UI.savedDraftFor} ${name}`) });
  await openForDraft(saved).click();
  await expect(link(saved)).toHaveAttribute("href", address(UI.wrongDraft, UI.wrongBodyNone, UI.wrongBodySaved));
  await accessible(page);
});

// PF-48: a demo search made from an example names it, and nothing typed into the description reaches the link.
test("after a search from an example: the example's name, and no word typed into the description", async ({ page }) => {
  const word = "Quollbrisket";
  const other = EXAMPLES.find((e) => e.id === "DE")!;
  await page.goto("/start?example=DE", { waitUntil: "networkidle" });
  await openMore(page);
  await page.getByLabel(UI.descriptionLabel).fill(`${other.description} We call it ${word}.`);
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");

  const panel = await openLead(page, (await names(rowsOf(page, UI.listName)).first().innerText()).trim());
  await open(panel).click();
  await panel.getByRole("radio", { name: UI.wrongCompany }).check();
  const href = decodeURIComponent((await link(panel).getAttribute("href"))!);
  expect(href).toContain(`${UI.wrongBodyList}: ${other.name}`);
  expect(href).not.toContain(word);
});
