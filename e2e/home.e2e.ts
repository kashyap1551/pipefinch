import { expect, test } from "@playwright/test";
import { noteFor, plainNote, plainReason, whySummary } from "../app/results/plainReason";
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

  const { lead, reasons, notes } = ranked[0];
  const open = await openLead(page, lead.person.fullName);
  await expect(open.getByText(UI.fitHigh)).toBeVisible();
  // A reason is readable first (PF-68): one short answer, and "new in role" on its own line; each point has its sentence in the fold.
  // The sentence says no more than the record does.
  for (const sentence of whySummary(reasons)) await expect(open.getByText(sentence, { exact: true })).toBeVisible();
  const fresh = notes?.find((n) => n.kind === "newInRole");
  if (fresh) await expect(open.getByText(plainNote(fresh, lead), { exact: true })).toBeVisible();
  await open.getByText(UI.whyReasonsFold, { exact: true }).click();
  const shown = open.getByRole("list", { name: UI.whyFit }).getByRole("listitem");
  await expect(shown).toHaveCount(reasons.length);
  const firstNote = noteFor(notes, reasons[0].criterion);
  await expect(shown.first()).toContainText(firstNote ? plainNote(firstNote, lead) : plainReason(reasons[0]));
  // It is checkable: "Show the record" opens the field of the record and its value, for every sentence.
  // PF-97: the field is named in plain words ("Industry: …"); its path stands in small type only inside "Show the record".
  await expect(open.getByText("(company.industry)", { exact: true })).toBeHidden();
  await open.getByText(UI.showRecord, { exact: true }).click();
  await expect(open.getByText("(company.industry)", { exact: true })).toBeVisible();
  await expect(open).toContainText(`Industry: ${lead.company.industry} (company.industry)`);
  await accessible(page);
  await closeLead(page);

  // A role that was read from the job title says so, in the sentence and in the lines of the Person section.
  const read = ranked.find((r) => r.reasons.some((reason) => reason.inferred))!;
  await openLead(page, read.lead.person.fullName);
  await panel(page).getByText(UI.whyReasonsFold, { exact: true }).click();
  await expect(panel(page).getByRole("list", { name: UI.whyFit })).toContainText(`(${UI.fromJobTitle})`);
  await panel(page).getByText(UI.showRecord, { exact: true }).click();
  await expect(panel(page)).toContainText(`Job title: ${read.lead.person.jobTitle} (person.jobTitle)`);

  expect(asked, "looking at the example sends nothing").toEqual([]);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});
