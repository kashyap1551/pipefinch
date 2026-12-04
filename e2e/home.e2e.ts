import { expect, test } from "@playwright/test";
import { plainReason } from "../app/results/plainReason";
import { UI } from "../app/wording";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLES } from "../lib/demo/examples";
import { formToIcp, proposalToForm } from "../lib/icp/form";
import { rankLeads } from "../lib/ranking/rank";
import { accessible, apiRequests, closeLead, names, openLead, panel, rowsOf, watch } from "./helpers";

// The leads page as it is on a first visit: the invented leads of the first example, ranked against its fixed profile.

function first() {
  const example = EXAMPLES[0];
  const read = formToIcp(proposalToForm(example.proposal));
  if (!read.ok) throw new Error("the example should be complete");
  return rankLeads(EXAMPLE_LEADS[example.id], read.icp);
}

test("the leads page shows the invented demo leads as a table, best fit first, each with reasons, with no console error and no accessibility issue", async ({ page, baseURL }) => {
  // Demo mode loads nothing from anywhere else.
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);

  await page.goto("/results", { waitUntil: "networkidle" });

  await expect(page.getByRole("heading", { level: 1, name: UI.leadsHeading })).toBeVisible();
  await expect(page.getByText(UI.notice)).toBeVisible();

  const { ranked } = first();
  const rows = rowsOf(page, UI.listName);
  await expect(rows).toHaveCount(ranked.length);
  await expect(names(rows)).toHaveText(ranked.map((r) => r.lead.person.fullName));
  await expect(rows.first()).toContainText(ranked[0].lead.company.name);
  await expect(rows.first()).toContainText(ranked[0].lead.person.jobTitle!);
  await expect(rows.first().getByText(UI.bandHigh, { exact: true })).toBeVisible();
  await accessible(page);

  const { lead, reasons } = ranked[0];
  const open = await openLead(page, lead.person.fullName);
  await expect(open.getByText(UI.fitHigh)).toBeVisible();
  // A reason is readable first, and checkable: under it the field of the record and its value.
  const shown = open.getByRole("list", { name: UI.whyFit }).getByRole("listitem");
  await expect(shown).toHaveCount(reasons.length);
  await expect(shown.first()).toContainText(plainReason(reasons[0]));
  await expect(shown.first().getByText("company.industry", { exact: true })).toBeVisible();
  await expect(shown.first()).toContainText(`company.industry = ${lead.company.industry}`);
  await accessible(page);
  await closeLead(page);

  // A role that was read from the job title says so.
  const read = ranked.find((r) => r.reasons.some((reason) => reason.inferred))!;
  await openLead(page, read.lead.person.fullName);
  await expect(panel(page).getByRole("list", { name: UI.whyFit })).toContainText(`(${UI.fromJobTitle})`);
  await expect(panel(page).getByRole("list", { name: UI.whyFit })).toContainText(`person.jobTitle = ${read.lead.person.jobTitle}`);

  expect(asked, "looking at the example sends nothing").toEqual([]);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});
