import { expect, test } from "@playwright/test";
import { UI } from "../app/wording";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { accessible, apiRequests, bulkBar, closeLead, confirmExample, goTo, openLead, rowsOf, watch } from "./helpers";

// PF-36: the sign-off name, the first line of a template that is new in role, "Add to outreach" on the Saved lists page, and the line
// that counts replies by kind of draft. Screenshots go to e2e/screenshots/pf-36/ (not kept in git). Every person is invented.

const SIGN = "Pia Sign-Name";
const TAYLOR = "Taylor Example"; // US example: Director of Operations, started November 2026: new in role against the demo's fixed day
// UK example: the browser tests' build holds a hand-written prepared draft for her in English (fixtures/demo/preparedDrafts.json), none in German.
const JORDAN = "Jordan Example";

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: the sign-off name goes on the drafts in the browser, and is never sent`, async ({ page, context, baseURL }, info) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();
    const asked = apiRequests(page);
    const shot = (name: string, whole = true) => page.screenshot({ path: `e2e/screenshots/pf-36/${name}-${info.project.name}-${theme}.png`, fullPage: whole });

    // Settings: the name for the sign-off, kept in this browser.
    await page.goto("/settings", { waitUntil: "networkidle" });
    await page.getByLabel(UI.signLabel).fill(SIGN);
    await page.getByRole("button", { name: UI.signSave }).click();
    await expect(page.getByText(UI.signSaved)).toBeVisible();
    await accessible(page);
    await shot("settings");
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByLabel(UI.signLabel)).toHaveValue(SIGN);

    // A lead that is new in role, drafted in German: no prepared draft, so the template made by the server, signed in the browser.
    await page.goto("/start", { waitUntil: "networkidle" });
    await confirmExample(page, "US");
    const open = await openLead(page, TAYLOR);
    await open.getByRole("radio", { name: UI.langDe }).check();
    await open.getByRole("button", { name: UI.draftEmail }).click();
    const draft = open.getByRole("region", { name: `${UI.draftHeading} ${TAYLOR}` });
    // PF-97: with a reason from the research, the template opens with the company's own words (it was the start in role).
    await expect(draft).toContainText("Auf Ihrer Website steht: „We launched a new tracking page");
    await expect(draft).toContainText("Mit freundlichen Grüßen");
    await expect(draft).toContainText(SIGN);
    await expect(draft).not.toContainText("[Ihr Name]");
    await expect(draft.getByRole("list", { name: UI.draftFacts })).toContainText("Company: Example Logistics LLC");
    await accessible(page);
    await shot("draft-de", false);

    const drafted = asked.filter((r) => r.path === "/api/draft");
    expect(drafted, "one request for the draft").toHaveLength(1);
    expect(drafted[0].body, "the request holds the start in role").toContain('"startedInRole":"November 2026"');
    expect(drafted[0].body, "the request holds no sign-off name").not.toContain("Sign-Name");
    expect(drafted[0].body.toLowerCase()).not.toContain("signature");
    expect(drafted[0].body).not.toContain("jobStartDate");

    await closeLead(page);

    // A prepared draft: no request, and the name under its closing phrase.
    await goTo(page, UI.navFind);
    await confirmExample(page, "UK");
    const second = await openLead(page, JORDAN);
    await second.getByRole("button", { name: UI.draftEmail }).click();
    const prepared = second.getByRole("region", { name: `${UI.draftHeading} ${JORDAN}` });
    await expect(prepared).toContainText(UI.draftPrepared);
    expect((await prepared.locator("p[lang]").last().innerText()).trimEnd().split("\n").at(-1)).toBe(SIGN);
    await expect(prepared).not.toContainText("[Your name]");
    expect(asked.filter((r) => r.path === "/api/draft"), "a prepared draft asks nothing").toHaveLength(1);
    await closeLead(page);

    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems, "console errors and page errors").toEqual([]);
  });
}

test("a lead on the board: the kind of draft copied is remembered, and the line counts replies by kind", async ({ page, context, baseURL }, info) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
  const seen = watch(page, baseURL!);
  await seen.start();
  const shot = (name: string) => page.screenshot({ path: `e2e/screenshots/pf-36/${name}-${info.project.name}.png`, fullPage: true });

  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "UK");
  let open = await openLead(page, JORDAN);
  await open.getByRole("button", { name: UI.addToOutreach, exact: true }).click();
  await expect(open.getByText(UI.onOutreach)).toBeVisible();

  // A prepared draft (counts as an AI draft) is copied.
  await open.getByRole("button", { name: UI.draftEmail }).click();
  const prepared = open.getByRole("region", { name: `${UI.draftHeading} ${JORDAN}` });
  await expect(prepared).toContainText(UI.draftPrepared);
  await prepared.getByRole("button", { name: UI.copy }).click();
  await expect(prepared.getByText(UI.copied)).toBeVisible();
  await closeLead(page);

  const line = (replied: number, emailed: number, aiReplied: number, aiEmailed: number, templateReplied: number, templateEmailed: number) =>
    UI.repliesLine
      .replace("{replied}", String(replied))
      .replace("{emailed}", String(emailed))
      .replace("{aiReplied}", String(aiReplied))
      .replace("{aiEmailed}", String(aiEmailed))
      .replace("{templateReplied}", String(templateReplied))
      .replace("{templateEmailed}", String(templateEmailed));

  async function setStatus(status: string) {
    await page.getByRole("button", { name: JORDAN, exact: true }).click();
    const board = page.getByRole("dialog", { name: UI.boardPanel });
    await board.getByLabel(UI.boardStatus).selectOption({ label: status });
    await board.getByRole("button", { name: UI.boardSave, exact: true }).click();
    await expect(board).toHaveCount(0);
  }

  await goTo(page, UI.navOutreach);
  await expect(page.getByText(line(0, 0, 0, 0, 0, 0), { exact: true })).toBeVisible();
  // Taylor replied, after an AI draft (a prepared one): 1 of 1 emailed, AI drafts 1 of 1, templates 0 of 0.
  await setStatus(UI.statusReplied);
  await expect(page.getByText(line(1, 1, 1, 1, 0, 0), { exact: true })).toBeVisible();
  await accessible(page);
  await shot("outreach-ai");

  // The last draft copied is a template: the same lead now counts under templates.
  await goTo(page, UI.navFind);
  await confirmExample(page, "UK");
  open = await openLead(page, JORDAN);
  await open.getByRole("radio", { name: UI.langDe }).check();
  await open.getByRole("button", { name: UI.draftEmail }).click();
  const template = open.getByRole("region", { name: `${UI.draftHeading} ${JORDAN}` });
  await expect(template).toContainText(UI.draftTemplate);
  await template.getByRole("button", { name: UI.copy }).click();
  await expect(template.getByText(UI.copied)).toBeVisible();
  await closeLead(page);
  await goTo(page, UI.navOutreach);
  await expect(page.getByText(line(1, 1, 0, 0, 1, 1), { exact: true })).toBeVisible();
  await shot("outreach-template");

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("Saved lists: tick a list, add its leads to outreach with the same button and sentences as the Leads page", async ({ page, baseURL }, info) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const shot = (name: string) => page.screenshot({ path: `e2e/screenshots/pf-36/${name}-${info.project.name}.png`, fullPage: true });
  const count = EXAMPLE_LEADS.US.length;

  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
  await expect(page.getByText(UI.savedHere, { exact: true })).toBeVisible();
  await goTo(page, UI.navSaved);

  const tickList = page.getByRole("checkbox", { name: new RegExp(`^${UI.pick}: `) });
  await expect(tickList).toHaveCount(1);
  await expect(bulkBar(page)).toHaveCount(0);
  await accessible(page);
  await tickList.check();
  await expect(bulkBar(page)).toContainText(`1 ${UI.pickedCount}`);
  await shot("saved-ticked");
  await bulkBar(page).getByRole("button", { name: UI.addToOutreach, exact: true }).click();
  await expect(page.getByText(UI.addedToOutreach.replace("{count}", String(count)))).toBeVisible();
  await expect(bulkBar(page).getByText(UI.onOutreach)).toBeVisible();
  await expect(bulkBar(page).getByRole("link", { name: UI.navOutreach })).toHaveAttribute("href", "/outreach");
  await accessible(page);
  await shot("saved-added");

  await goTo(page, UI.navOutreach);
  await expect(rowsOf(page, UI.boardName)).toHaveCount(count);

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});
