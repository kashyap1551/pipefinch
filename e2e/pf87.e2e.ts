import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { parseCsv } from "../lib/csv/parse";
import { UI } from "../app/wording";
import { confirmExample } from "./helpers";

// PF-87: after a download the Leads page says how many leads have no email address, with what the CRM's import page says about it.
// The count is checked against the file that was really saved.

for (const [target, name, sentence] of [
  ["hubspot", UI.hubspot, /Leads without an email address: \d+\. HubSpot still imports them, but can't match them to contacts you already have, so importing the same file twice makes duplicates\./],
  ["pipedrive", UI.pipedrive, /Leads without an email address: \d+\. Pipedrive suggests an email or phone number for each person\./],
] as const) {
  test(`a ${name} download says how many leads have no email address`, async ({ page }) => {
    await page.goto("/start", { waitUntil: "networkidle" });
    await confirmExample(page, "US");
    await page.locator("summary", { hasText: UI.exportTop }).first().click();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name, exact: true }).click()]);
    const file = parseCsv(readFileSync((await download.path())!, "utf8"));
    const header = file.records[0].cells;
    const at = header.indexOf(target === "hubspot" ? "Email" : "Person - Email");
    const empty = file.records.slice(1).filter((r) => (r.cells[at] ?? "") === "").length;
    const said = page.getByRole("status").filter({ hasText: /Downloaded/ });
    await expect(said).toBeVisible();
    await expect(said).toBeInViewport();
    if (empty === 0) await expect(said).not.toContainText("without an email");
    else {
      await expect(said).toContainText(sentence);
      await expect(said).toContainText(`Leads without an email address: ${empty}.`);
    }
  });
}
