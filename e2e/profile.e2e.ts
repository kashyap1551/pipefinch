import { expect, test, type Page } from "@playwright/test";
import { noteFor, plainNote, plainReason, whySummary } from "../app/results/plainReason";
import { UI } from "../app/wording";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLES, type ExampleId } from "../lib/demo/examples";
import { formToIcp, proposalToForm } from "../lib/icp/form";
import { rankLeads } from "../lib/ranking/rank";
import { accessible, apiRequests, goTo, names, openLead, openMore, rowsOf, watch } from "./helpers";

// "Find leads": description or example → profile → confirm → the leads. AI and data are off in the server.

/** The main buttons are white on the blue accent. (The accessibility scan only marks white on white as "to be reviewed".) */
async function readable(page: Page, name: string) {
  const button = page.getByRole("button", { name, exact: true });
  await expect(button).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(button).toHaveCSS("background-color", "rgb(37, 99, 235)");
}

function expected(id: ExampleId) {
  const example = EXAMPLES.find((e) => e.id === id)!;
  const read = formToIcp(proposalToForm(example.proposal));
  if (!read.ok) throw new Error("the example should be complete");
  return { example, icp: read.icp, ...rankLeads(EXAMPLE_LEADS[id], read.icp) };
}

test("example → profile → confirm → ranked leads with reasons, with AI and data off", async ({ page, baseURL }, info) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);

  await page.goto("/start", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1, name: UI.findHeading })).toBeVisible();
  // With AI off in the server there is nothing to suggest a profile: the page says so, and offers what works.
  await expect(page.getByText(UI.noAiLine)).toBeVisible();
  await expect(page.getByRole("button", { name: UI.suggest })).toHaveCount(0);
  await expect(page.getByText(UI.sendNotice)).toHaveCount(0);
  await expect(page.getByRole("link", { name: UI.rankOwnList })).toHaveAttribute("href", "/import");
  await expect(page.getByText(UI.profileEmptyNoAi)).toBeVisible();
  await expect(page.getByText(UI.profileEmpty)).toHaveCount(0);
  await expect(page.getByRole("button", { name: UI.confirm })).toHaveCount(0);
  await readable(page, UI.fillMyself);
  await accessible(page);

  const { example, ranked } = expected("IN");
  await page.getByLabel(UI.exampleLabel).selectOption(example.id);
  await expect(page.getByLabel(UI.descriptionLabel)).toHaveValue(example.description);
  await openMore(page);
  await expect(page.getByText(`${example.description.length} / 2,000 ${UI.characters}`)).toBeVisible();
  await expect(page.getByText(UI.sourceExample)).toBeVisible();

  const industries = page.getByRole("group", { name: UI.profileIndustries, exact: true });
  await expect(industries.getByRole("checkbox", { name: UI.anyIndustry })).not.toBeChecked();
  await expect(industries.getByRole("list", { name: UI.profileIndustries }).getByRole("listitem")).toHaveCount(example.proposal.industries.values.length);
  await expect(industries).toContainText(example.proposal.industries.evidence);
  const sizes = page.getByRole("group", { name: UI.profileSizes, exact: true });
  await expect(sizes.getByRole("list", { name: UI.profileSizes }).getByRole("listitem")).toHaveCount(3);
  await expect(sizes).toContainText(example.proposal.sizeBands.evidence);
  // Two columns on a wide screen, one on a phone.
  const left = (await page.getByLabel(UI.descriptionLabel).boundingBox())!;
  const right = (await industries.boundingBox())!;
  if (info.project.name === "desktop") expect(right.x).toBeGreaterThan(left.x + left.width);
  else expect(right.y).toBeGreaterThan(left.y + left.height);
  await accessible(page);

  // The confirm button stays in sight at the bottom.
  await readable(page, UI.confirm);
  await expect(page.getByRole("button", { name: UI.confirm })).toBeInViewport();
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
  const rows = rowsOf(page, UI.listName);
  await expect(names(rows)).toHaveText(ranked.map((r) => r.lead.person.fullName));
  const open = await openLead(page, ranked[0].lead.person.fullName);
  // PF-68: one short answer first; each reason on its own line is folded under "The reasons, one by one".
  for (const sentence of whySummary(ranked[0].reasons)) await expect(open.getByText(sentence, { exact: true })).toBeVisible();
  await open.getByText(UI.whyReasonsFold, { exact: true }).click();
  const reasons = open.getByRole("list", { name: UI.whyFit }).getByRole("listitem");
  await expect(reasons).toHaveCount(ranked[0].reasons.length);
  const firstNote = noteFor(ranked[0].notes, ranked[0].reasons[0].criterion);
  await expect(reasons.first()).toContainText(firstNote ? plainNote(firstNote, ranked[0].lead) : plainReason(ranked[0].reasons[0]));
  await page.keyboard.press("Escape");
  await expect(page.getByText(`${UI.notice} ${UI.demoForExample}`)).toBeVisible();
  await expect(page.getByRole("heading", { name: UI.resultsProfile })).toBeVisible();
  await accessible(page);

  // The form is as it was left. A changed profile throws the old list away; an emptied field is named instead of searched.
  await goTo(page, UI.navFind);
  await expect(page.getByLabel(UI.descriptionLabel)).toHaveValue(example.description);
  await sizes.getByRole("button", { name: `${UI.remove} 201–500 people` }).click();
  await goTo(page, UI.navLeads);
  await expect(page.getByRole("heading", { name: UI.noListHeading })).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
  await goTo(page, UI.navFind);
  await sizes.getByRole("button", { name: `${UI.remove} 501–1,000 people` }).click();
  await sizes.getByRole("button", { name: `${UI.remove} 1,001–5,000 people` }).click();
  await page.getByRole("button", { name: UI.confirm }).click();
  await expect(page.getByText(`${UI.missingIntro}: ${UI.profileSizes}`)).toBeVisible();

  // Adding a value puts it back in play.
  await sizes.getByRole("combobox", { name: UI.addSize }).selectOption("11-50");
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
  await expect(rows).toHaveCount(ranked.length);

  expect(
    asked.map((a) => a.path),
    "only the two searches: an example asks no AI",
  ).toEqual(["/api/search", "/api/search"]);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("a profile that takes any industry says so in each reason", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: UI.fillMyself }).click();
  await page.getByRole("group", { name: UI.profileIndustries, exact: true }).getByRole("checkbox", { name: UI.anyIndustry }).check();
  for (const [field, list, value] of [
    [UI.profileSizes, UI.addSize, "201-500"],
    [UI.profileCountries, UI.addCountry, "india"],
    [UI.profileBuyers, UI.addBuyer, "finance"],
  ]) {
    const group = page.getByRole("group", { name: field, exact: true });
    await group.getByRole("combobox", { name: list }).selectOption(value);
  }
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
  const first = (await names(rowsOf(page, UI.listName)).first().textContent())!;
  const open = await openLead(page, first);
  await expect(open.getByText(UI.reasonAnyIndustry, { exact: false }).first()).toBeVisible();
  await open.getByText(UI.whyReasonsFold, { exact: true }).click();
  await expect(open.getByRole("list", { name: UI.whyFit }).getByRole("listitem").first()).toContainText(UI.reasonAnyIndustry);
});

test("with AI off, the examples come first, nothing is sent for a text, and an example is confirmed", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);
  await page.goto("/start", { waitUntil: "networkidle" });

  // The example is the first thing on the page, above the box for the description.
  await openMore(page);
  const exampleBox = (await page.getByLabel(UI.exampleLabel).boundingBox())!;
  const textBox = (await page.getByLabel(UI.descriptionLabel).boundingBox())!;
  expect(exampleBox.y).toBeLessThan(textBox.y);
  await expect(page.getByRole("button", { name: UI.suggest })).toHaveCount(0);

  // A text of one's own can be typed, but nothing is asked of the AI: there is no button that asks.
  await page.getByLabel(UI.descriptionLabel).fill("We sell invented lighting to invented warehouses in Germany.");
  await page.getByLabel(UI.descriptionLabel).press("Enter");
  await expect(page.getByRole("heading", { name: UI.proposalHeading })).toHaveCount(0);
  expect(asked, "Enter in the box sends nothing").toEqual([]);
  await accessible(page);

  const { example, ranked } = expected("DE");
  await page.getByLabel(UI.exampleLabel).selectOption(example.id);
  await expect(page.getByLabel(UI.descriptionLabel)).toHaveValue(example.description);
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
  await expect(names(rowsOf(page, UI.listName))).toHaveText(ranked.map((r) => r.lead.person.fullName));
  await accessible(page);

  expect(asked.map((r) => r.path), "no call for the AI, only the search").toEqual(["/api/search"]);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});
