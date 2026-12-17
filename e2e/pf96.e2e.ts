import { expect, test, type Page } from "@playwright/test";
import { UI } from "../app/wording";
import { accessible, confirmExample } from "./helpers";

// PF-96: the Export menu says how to import each file. On both pages that have the menu, on a computer and a phone (the two projects).
// The help is text only: no new control, so Tab after the Pipedrive button still leaves the menu (e2e/keyboard.e2e.ts holds that).

async function expectHelp(page: Page) {
  const summary = page.locator("summary", { hasText: UI.exportTop }).first();
  await summary.click();
  for (const sentence of [UI.exportHelpHubspot, UI.exportHelpPipedrive]) {
    const line = page.getByText(sentence, { exact: true });
    await expect(line).toBeVisible();
    await expect(line).toBeInViewport({ ratio: 1 });
  }
  const menu = page.locator("details[open]").filter({ has: summary });
  await expect(menu.locator("summary, button, a, input, select")).toHaveCount(3); // Export, HubSpot, Pipedrive
  await accessible(page);
}

test("the Export menu on Leads says how to import each file", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
  await expectHelp(page);
});

test("the Export menu on Outreach says how to import each file", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
  await page.getByRole("checkbox", { name: `${UI.pick} Alex Sample`, exact: true }).check();
  await page.getByRole("region", { name: UI.bulkName }).getByRole("button", { name: UI.addToOutreach }).click();
  await page.goto("/outreach", { waitUntil: "networkidle" });
  await expectHelp(page);
});
