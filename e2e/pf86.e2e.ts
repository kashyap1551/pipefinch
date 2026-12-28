import { expect, test, type Page } from "@playwright/test";
import { exportSaid } from "../app/results/exportSaid";
import { UI } from "../app/wording";
import { accessible, confirmExample, goTo, openLead, openMore, panel, settled } from "./helpers";

// PF-86: the five fixes of a seller's walk (docs/rounds/PF-86-issues.md). Computer and phone. AI and data are off in the server.

const phone = () => test.info().project.name === "phone";

async function openExample(page: Page) {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
}

test("1. an export says which file it made and how many leads are in it, in sight", async ({ page }) => {
  await openExample(page);
  await page.locator("summary", { hasText: UI.exportTop }).first().click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: UI.hubspot, exact: true }).click()]);
  expect(download.suggestedFilename()).toBe("pipefinch-hubspot.csv");
  const rows = await page.locator("tbody > tr").count();
  const said = page.getByRole("status").filter({ hasText: exportSaid("hubspot", rows) });
  await expect(said).toBeVisible();
  await expect(said).toBeInViewport();

  // From the bar of picked leads it says the same for the leads picked, and the line is still in sight.
  await page.getByRole("checkbox", { name: `${UI.pick} Alex Sample`, exact: true }).check();
  await expect(page.getByRole("status").filter({ hasText: /Downloaded/ })).toHaveCount(0);
  await page.getByRole("region", { name: UI.bulkName }).getByLabel(UI.exportTarget).selectOption("pipedrive");
  const [second] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: UI.download, exact: true }).click()]);
  expect(second.suggestedFilename()).toBe("pipefinch-pipedrive.csv");
  const again = page.getByRole("status").filter({ hasText: exportSaid("pipedrive", 1) });
  await expect(again).toBeVisible();
  await expect(again).toBeInViewport();
  await accessible(page);
});

test("2. on a phone, a profile that is ready has a link to it, and the link takes the keyboard there", async ({ page }) => {
  // A small phone (PF-106): the form got shorter, and on a tall screen the profile is now already in sight below it.
  if (phone()) await page.setViewportSize({ width: 375, height: 480 });
  await page.goto("/start?example=US", { waitUntil: "networkidle" });
  const link = page.getByRole("link", { name: UI.profileBelow });
  const heading = page.getByRole("heading", { level: 2, name: UI.proposalHeading });
  if (!phone()) {
    // Beside the form there is nothing to jump to.
    await expect(link).toBeHidden();
    return;
  }
  await expect(link).toBeVisible();
  await expect(link).toBeInViewport();
  await expect(heading).not.toBeInViewport();
  await link.click();
  await expect(heading).toBeInViewport();
  await expect(heading).toBeFocused();
  await accessible(page);
});

test("2b. with nothing chosen there is no link to a profile", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await expect(page.getByRole("link", { name: UI.profileBelow })).toHaveCount(0);
  await page.getByRole("button", { name: UI.fillMyself }).click();
  if (phone()) await expect(page.getByRole("link", { name: UI.profileBelow })).toBeVisible();
});

test("3. the first page says that the demo needs no code and uses invented people (PF-101: one note; the line about choosing an example is gone)", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByText(UI.landingNote)).toBeVisible();
  await settled(page);
  await accessible(page);
});

test("4. the box nobody reads on a demo says so, until an example fills it", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await openMore(page);
  const note = page.getByText(UI.descriptionNoAi);
  await expect(note).toBeVisible();
  await page.getByLabel(UI.descriptionLabel).fill("We sell route-planning software to trucking companies in Ohio.");
  await expect(note).toBeVisible();
  await page.getByLabel(UI.exampleLabel).selectOption("US");
  await expect(note).toHaveCount(0);
  await accessible(page);
});

test("5. a draft without the seller's name says where to put it, and stops saying so once it is saved", async ({ page }) => {
  await openExample(page);
  let lead = await openLead(page, "Alex Sample");
  await lead.getByRole("button", { name: UI.draftEmail }).click();
  const hint = lead.getByText(UI.draftNoName);
  await expect(hint).toBeVisible();
  await expect(lead.getByRole("link", { name: UI.draftNoNameLink })).toHaveAttribute("href", "/settings");
  await accessible(page);

  await page.getByRole("button", { name: UI.closePanel }).click();
  await goTo(page, UI.navSettings);
  await page.getByLabel(UI.signLabel).fill("Sam Seller");
  await page.getByRole("button", { name: UI.signSave }).click();
  await goTo(page, UI.navLeads);
  lead = await openLead(page, "Alex Sample");
  await lead.getByRole("button", { name: UI.draftEmail }).click();
  await expect(lead.getByText("Sam Seller").first()).toBeVisible();
  await expect(lead.getByText(UI.draftNoName)).toHaveCount(0);
  await expect(panel(page)).toBeVisible();
});
