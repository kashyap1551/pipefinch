import { existsSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { UI } from "../app/wording";
import { demoEmail } from "../lib/demo/emails";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLES } from "../lib/demo/examples";
import { emailLookupFor } from "../lib/email/lookup";
import { PROVIDER_MESSAGES } from "../lib/providers/messages";
import { bulkBar, closeLead, confirmExample, expectRing, names, openLead, rowsOf, tick } from "./helpers";

// PF-60: every click in a lead's panel shows its result where the visitor is looking. Run at 1280 by 800 and at 390 by 844
// (playwright.config.ts). Nothing is scrolled by hand between a press and the check of its result. Every person is invented.

const findButton = (panel: Locator) => panel.getByRole("button", { name: UI.findEmail });
const draftButton = (panel: Locator) => panel.getByRole("button", { name: UI.draftEmail });
const draftOf = (panel: Locator) => panel.getByRole("region", { name: new RegExp(`^(${UI.draftHeading}|${UI.savedDraftFor}) `) });
const draftHeading = (panel: Locator) => draftOf(panel).getByRole("heading", { level: 3 });
const answer = (panel: Locator) => panel.locator("[data-lookup-answer]");

/** The leads of the US example: with the address found, and without one. */
const asked = EXAMPLE_LEADS.US.filter((lead) => !lead.email && emailLookupFor(lead).offered);
const found = asked.find((lead) => demoEmail(lead)?.found)!;
const missing = asked.find((lead) => !demoEmail(lead)?.found)!;

async function openExample(page: Page, id: (typeof EXAMPLES)[number]["id"] = "US") {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, id);
}

for (const example of EXAMPLES) {
  test(`every invented lead of ${example.id}: the address and the draft's heading are in view after their press`, async ({ page }) => {
    test.setTimeout(180_000);
    await openExample(page, example.id);
    const rows = names(rowsOf(page, UI.listName));
    await expect(rows.first()).toBeVisible();
    const people = (await rows.allInnerTexts()).map((text) => text.trim());
    expect(people.length).toBeGreaterThan(0);
    for (const name of people) {
      const panel = await openLead(page, name);
      if (await findButton(panel).count()) {
        await findButton(panel).click();
        await expect(findButton(panel), `${name}: no second button`).toHaveCount(0);
        await expect(answer(panel).locator("p").first(), `${name}: the lookup's answer`).toBeInViewport({ ratio: 1 });
      }
      await draftButton(panel).click();
      await expect(draftHeading(panel), `${name}: the draft's heading`).toBeInViewport({ ratio: 1 });
      await expect(draftHeading(panel), `${name}: the keyboard`).toBeFocused();
      // Near the top, so that the draft itself is there to read and not only its first line at the edge.
      expect((await draftHeading(panel).boundingBox())!.y, `${name}: the heading is high up`).toBeLessThan(page.viewportSize()!.height / 3);
      await closeLead(page);
    }
  });
}

test("an address that was found stands where the button was, with Copy beside it", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openExample(page);
  const panel = await openLead(page, found.person.fullName);
  await findButton(panel).click();
  const result = demoEmail(found)!;
  if (!result.found) throw new Error("this lead's address should be found");
  await expect(answer(panel)).toContainText(result.email.address);
  await expect(findButton(panel)).toHaveCount(0);
  await answer(panel).getByRole("button", { name: UI.copy }).click();
  await expect(answer(panel)).toContainText(UI.copied);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(result.email.address);
});

test("a person with no address: the sentence says so, and there is nothing to press a second time", async ({ page }) => {
  await openExample(page);
  const panel = await openLead(page, missing.person.fullName);
  await findButton(panel).click();
  await expect(answer(panel)).toContainText(PROVIDER_MESSAGES.hunter.no_match);
  await expect(findButton(panel)).toHaveCount(0);
  await expect(answer(panel).getByRole("button")).toHaveCount(0);
});

test("when the browser refuses to save, Add to outreach says so where it was pressed", async ({ page }) => {
  // PF-61 (SILENT-2): the only word of it used to stand under the table, behind the panel.
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await openExample(page);
  const panel = await openLead(page, found.person.fullName);
  const add = panel.getByRole("button", { name: UI.addToOutreach });
  await add.click();
  await expect(panel.getByRole("region", { name: UI.navOutreach }).getByText(UI.saveFailed)).toBeInViewport({ ratio: 1 });
  await expect(add).toBeVisible();
  // The bar over ticked leads says it too.
  await closeLead(page);
  await tick(page, found.person.fullName).check();
  await bulkBar(page).getByRole("button", { name: UI.addToOutreach }).click();
  await expect(bulkBar(page).getByText(UI.saveFailed)).toBeInViewport({ ratio: 1 });
});

test("while a draft is on its way, the place it will stand is marked and in view; Add to outreach is right under it", async ({ page }) => {
  let release = () => {};
  await page.route("**/api/draft", async (route) => {
    await new Promise<void>((resolve) => (release = resolve));
    await route.continue();
  });
  await openExample(page);
  // The last lead has no prepared draft, so the press asks the server.
  const name = (await names(rowsOf(page, UI.listName)).last().innerText()).trim();
  const panel = await openLead(page, name);
  await draftButton(panel).click();
  const waiting = panel.locator("[data-draft-area][aria-busy='true']");
  await expect(waiting).toBeInViewport({ ratio: 1 });
  release();
  await expect(draftHeading(panel)).toBeFocused();
  await expect(waiting).toHaveCount(0);
  const under = (await panel.getByRole("region", { name: UI.navOutreach }).boundingBox())!;
  const draft = (await draftOf(panel).boundingBox())!;
  const gap = under.y - (draft.y + draft.height);
  expect(gap).toBeGreaterThanOrEqual(0);
  expect(gap).toBeLessThanOrEqual(24);
});

test("the two report links say what each reports, and their forms open in view with the keyboard", async ({ page }) => {
  await openExample(page);
  const panel = await openLead(page, found.person.fullName);
  await draftButton(panel).click();
  await expect(draftHeading(panel)).toBeFocused();
  const wrongDraft = panel.getByRole("button", { name: UI.reportDraft, exact: true });
  const wrongLead = panel.getByRole("button", { name: UI.reportLead, exact: true });
  await expect(wrongDraft).toHaveCount(1);
  await expect(wrongLead).toHaveCount(1);
  expect(UI.reportDraft).not.toBe(UI.reportLead);
  await expect(draftOf(panel).getByRole("button", { name: UI.reportDraft, exact: true })).toHaveCount(1);
  for (const link of [wrongDraft, wrongLead]) {
    await link.click();
    const form = panel.locator(`[id="${await link.getAttribute("aria-controls")}"]`);
    await expect(form).toBeInViewport({ ratio: 1 });
    await expect(form.getByRole("group", { name: UI.wrongWhat })).toBeFocused();
    await link.click();
    await expect(form).toHaveCount(0);
  }
});

test("Show the record, pressed at the very bottom of the panel, brings the fields into view and gives them the keyboard", async ({ page }) => {
  await openExample(page);
  const panel = await openLead(page, found.person.fullName);
  const summary = panel.locator("summary").filter({ hasText: UI.showRecord });
  await summary.evaluate((el) => el.scrollIntoView({ block: "end" }));
  await summary.click();
  const fields = panel.locator("[data-record]");
  await expect(fields).toBeInViewport({ ratio: 1 });
  await expect(fields).toBeFocused();
});

test("by keyboard: the draft's heading shows its ring, and Tab goes on into the draft", async ({ page }) => {
  await openExample(page);
  const panel = await openLead(page, found.person.fullName);
  await draftButton(panel).focus();
  await page.keyboard.press("Enter");
  await expect(draftHeading(panel)).toBeFocused();
  await expectRing(page);
  await page.keyboard.press("Tab");
  expect(await draftOf(panel).evaluate((el) => el.contains(document.activeElement))).toBe(true);
});

test("pictures: the panel with the draft in view", async ({ page }, info) => {
  await openExample(page);
  const panel = await openLead(page, found.person.fullName);
  await findButton(panel).click();
  await draftButton(panel).click();
  await expect(draftHeading(panel)).toBeInViewport({ ratio: 1 });
  // Taken only where none is there yet (`--update-snapshots=all` takes it again), as the earlier rounds do.
  const path = `screenshots/pf-60/draft-in-view-${info.project.name}.png`;
  if (info.config.updateSnapshots !== "all" && existsSync(path)) return;
  await page.screenshot({ path, animations: "disabled" });
});
