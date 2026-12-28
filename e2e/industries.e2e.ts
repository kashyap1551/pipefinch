import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { fieldLabel, UI } from "../app/wording";
import { ALL_EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { TEST_BUSINESSES } from "../lib/eval/businesses";
import { checkProposal } from "../lib/icp/proposal";
import type { Icp } from "../lib/icp/types";
import { industryName } from "../lib/leads/display";
import { INDUSTRY_GROUPS } from "../lib/leads/industryGroups";
import { INDUSTRIES, type Industry } from "../lib/leads/vocab";
import { rankLeads } from "../lib/ranking/rank";
import { accessible, apiRequests, goTo, names, openMore, rowsOf, serverAiOn, watch } from "./helpers";

/** A demo search that no example's own leads belong to ranks the invented leads of all five markets, and gives twenty. */
const demoSearch = (icp: Icp) => rankLeads(ALL_EXAMPLE_LEADS, icp).ranked.slice(0, 20);

// Choosing industries oneself (PF-6a), with AI and data off in the server. Every person and company here is invented.

/**
 * A demo search that no demo lead fits (every one is Low) shows one sentence and three ways on (PF-35). Where the ranking says so, this
 * checks the sentence and takes "Show them anyway", so that the list can be read.
 */
async function showAnyway(page: Page, ranked: { fit: string }[]) {
  if (ranked.some((r) => r.fit !== "low")) return;
  await expect(page.getByText(UI.noDemoFit)).toBeVisible();
  await accessible(page);
  await page.screenshot({ path: `e2e/screenshots/pf-35/no-demo-fit-${page.viewportSize()?.width}.png`, fullPage: true });
  await page.getByRole("button", { name: UI.showAnyway }).click();
  // The button is gone with its box: the keyboard goes to the first lead (PF-56).
  await expect(page.locator("button[data-name]").first()).toBeFocused();
}

const group = (page: Page, name: string) => page.getByRole("group", { name, exact: true });
const picker = (scope: Page | Locator, name: string) => scope.getByRole("combobox", { name, exact: true });
const chips = (scope: Page | Locator, name: string) => scope.getByRole("list", { name, exact: true }).getByRole("listitem");

/** Chooses one industry by typing its whole name and pressing Enter; the name must come first in the filtered list. */
async function choose(box: Locator, industry: Industry) {
  expect(INDUSTRIES.filter((i) => i.includes(industry))[0], "the name typed must be the first match").toBe(industry);
  await box.fill(industry);
  await box.press("Enter");
}

async function addFrom(page: Page, field: string, list: string, value: string) {
  await group(page, field).getByRole("combobox", { name: list }).selectOption(value);
}

/** Sizes, countries and one buyer: what a search needs besides industries. */
async function fillTheRest(page: Page) {
  await addFrom(page, UI.profileSizes, UI.addSize, "201-500");
  await addFrom(page, UI.profileCountries, UI.addCountry, "germany");
  await addFrom(page, UI.profileBuyers, UI.addBuyer, "sales");
}

const theRest = (industries: Industry[]): Icp => ({
  industries,
  sizeBands: ["201-500"],
  hqCountries: ["germany"],
  buyers: [{ role: "sales", levels: [] }],
  exclusions: { companyDomains: [], industries: [], titleKeywords: [] },
});

const shot = (page: Page, name: string, project: string) => page.screenshot({ path: `e2e/screenshots/pf-6a/${name}-${project}.png` });
const toTop = (box: Locator) => box.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 90));

test("fill it in myself → the same form, empty → search (demo), with no AI call and no access code", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);
  await page.goto("/start", { waitUntil: "networkidle" });

  await page.getByRole("button", { name: UI.fillMyself }).click();
  await expect(page.getByRole("heading", { name: UI.proposalHeading })).toBeVisible();
  await expect(page.getByText(UI.sourceOwn)).toBeVisible();
  const industries = group(page, UI.profileIndustries);
  await expect(industries.getByRole("checkbox", { name: UI.anyIndustry })).not.toBeChecked();
  for (const field of [UI.profileIndustries, UI.profileSizes, UI.profileCountries, UI.excludedIndustries]) await expect(group(page, field)).toContainText(UI.noneChosen);
  // Nothing was proposed, so nothing is quoted and nothing is called missing from a text.
  await expect(page.getByText(UI.notEnough)).toHaveCount(0);
  await expect(page.getByText(UI.fromText)).toHaveCount(0);
  await accessible(page);

  await page.getByRole("button", { name: UI.confirm }).click();
  await expect(page.getByText(`${UI.missingIntro}: ${[UI.profileIndustries, UI.profileSizes, UI.profileCountries, UI.profileBuyers].join(", ")}`)).toBeVisible();
  expect(asked, "nothing is searched with fields missing").toEqual([]);

  await choose(picker(industries, UI.addIndustry), "industrial automation");
  await fillTheRest(page);
  await page.getByRole("button", { name: UI.confirm }).click();

  const ranked = demoSearch(theRest(["industrial automation"]));
  await page.waitForURL("**/results");
  await showAnyway(page, ranked);
  await expect(names(rowsOf(page, UI.listName))).toHaveText(ranked.map((r) => r.lead.person.fullName));
  await expect(page.getByText(`${UI.notice} ${UI.demoFit}`)).toBeVisible();
  await accessible(page);

  expect(
    asked.map((r) => r.path),
    "one search and nothing for the AI",
  ).toEqual(["/api/search"]);
  expect(JSON.parse(asked[0].body).icp).toEqual(theRest(["industrial automation"]));
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("the industry picker by keyboard: groups, filter, arrows, Enter, Escape, chips", async ({ page, baseURL }, testInfo) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);
  await page.goto("/start", { waitUntil: "networkidle" });
  await openMore(page);
  // A description is there, so that an Enter that got through to the form would send it.
  await page.getByLabel(UI.descriptionLabel).fill("We sell invented lighting to invented warehouses in Germany.");

  const box = picker(page, UI.knownIndustries);
  const list = page.getByRole("listbox", { name: UI.knownIndustries });
  const options = list.getByRole("option");
  const highlighted = list.getByRole("option", { selected: true });
  await expect(box).toHaveAttribute("aria-expanded", "false");

  // Empty box: the groups with their names, every industry once.
  await box.focus();
  await box.press("ArrowDown");
  await expect(box).toHaveAttribute("aria-expanded", "true");
  await expect(options).toHaveCount(INDUSTRIES.length);
  await expect(list.getByRole("group")).toHaveCount(INDUSTRY_GROUPS.length);
  for (const { name } of INDUSTRY_GROUPS) await expect(list.getByRole("group", { name, exact: true })).toHaveCount(1);
  const ordered = INDUSTRY_GROUPS.flatMap((g) => g.industries);
  await expect(highlighted).toHaveText(industryName(ordered[0]));
  await expect(box).toHaveAttribute("aria-activedescendant", (await highlighted.getAttribute("id"))!);
  await box.press("ArrowDown");
  await expect(highlighted).toHaveText(industryName(ordered[1]));
  await box.press("ArrowUp");
  await box.press("ArrowUp");
  await expect(highlighted).toHaveText(industryName(ordered.at(-1)!));
  await expect(highlighted).toBeInViewport();
  await box.press("ArrowDown");
  await toTop(box);
  await expect(highlighted).toBeInViewport();
  // Back at the first name, its group's name is in sight too.
  await expect(list.getByText(INDUSTRY_GROUPS[0].name, { exact: true })).toBeInViewport({ ratio: 0.9 });
  await accessible(page);
  await shot(page, "picker-groups", testInfo.project.name);

  // With text: one flat list, matched anywhere in the name.
  await box.fill("BANK");
  await expect(options).toHaveText(["Banking", "Investment banking"]);
  await expect(list.getByRole("group")).toHaveCount(0);
  await expect(highlighted).toHaveText("Banking");
  await accessible(page);
  await shot(page, "picker-search", testInfo.project.name);
  await box.press("ArrowDown");
  await box.press("Enter");
  await expect(chips(page, UI.knownIndustries)).toHaveText([/^Investment banking/]);
  await expect(box).toHaveValue("");
  await expect(box).toHaveAttribute("aria-expanded", "false");
  await expect(box).toBeFocused();

  // What is chosen is not offered again.
  await box.fill("bank");
  await expect(options).toHaveText(["Banking"]);
  // Escape closes the list, and a second Escape empties the box.
  await box.press("Escape");
  await expect(box).toHaveAttribute("aria-expanded", "false");
  await expect(box).toHaveValue("bank");
  await box.press("Escape");
  await expect(box).toHaveValue("");

  await box.fill("zzz");
  await expect(page.getByText(UI.pickerEmpty)).toBeVisible();
  await expect(box).toHaveAttribute("aria-expanded", "false");
  await box.press("Enter");
  await box.fill("");
  await box.press("Escape");
  await box.press("Enter");

  // A pointer works as well.
  await box.fill("dairy");
  await options.first().click();
  await expect(chips(page, UI.knownIndustries)).toHaveCount(2);
  await shot(page, "picker-chosen", testInfo.project.name);
  await accessible(page);
  await page.getByRole("button", { name: `${UI.remove} investment banking` }).click();
  await expect(chips(page, UI.knownIndustries)).toHaveText([/^Dairy/]);

  // Leaving the box closes the list.
  await box.fill("bank");
  await box.press("Tab");
  await expect(list).toBeHidden();

  expect(asked, "Enter in the picker never sends the description").toEqual([]);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("pick before the AI: the picks win over a saved fake AI answer, and are not part of the request", async ({ page, baseURL }, testInfo) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);
  // The saved invented answer for example T4, which says "any industry", checked by our code as the server would. No AI is asked.
  const { description } = TEST_BUSINESSES.find((e) => e.id === "T4")!;
  const saved = JSON.parse(readFileSync("fixtures/groq/T4.json", "utf8")) as { content: { text: string }[] };
  const checked = checkProposal(JSON.parse(saved.content[0].text), description);
  expect(checked.proposal.industriesNote).toBe("any industry");
  await page.route("**/api/profile", (route) => route.fulfill({ json: { ok: true, ...checked } }));
  // The test server has AI off, which hides the button; this page is made as a server with AI on makes it.
  await serverAiOn(page);

  await page.goto("/start", { waitUntil: "networkidle" });
  await page.getByLabel(UI.descriptionLabel).fill(description);
  await openMore(page);
  const box = picker(page, UI.knownIndustries);
  await choose(box, "banking");
  await choose(box, "retail");
  await page.getByRole("button", { name: UI.suggest }).click();

  await expect(page.getByText(UI.sourceAi)).toBeVisible();
  const industries = group(page, UI.profileIndustries);
  await expect(industries.getByRole("checkbox", { name: UI.anyIndustry })).not.toBeChecked();
  await expect(chips(industries, UI.profileIndustries)).toHaveText([/^Banking/, /^Retail/]);
  await expect(industries).toContainText(UI.chosenByYou);
  await expect(industries).not.toContainText(checked.proposal.industries.evidence);
  // Everything else the AI proposed stays.
  await expect(group(page, UI.profileSizes)).toContainText(checked.proposal.sizeBands.evidence);
  await expect(chips(group(page, UI.profileSizes), UI.profileSizes)).toHaveCount(checked.proposal.sizeBands.values.length);
  await expect(chips(group(page, UI.excludedIndustries), UI.excludedIndustries)).toHaveCount(checked.proposal.exclusions.values.length);
  await accessible(page);
  await toTop(industries);
  await shot(page, "picked-before-ai", testInfo.project.name);

  expect(asked.map((r) => r.path)).toEqual(["/api/profile"]);
  expect(asked[0].body, "the request holds the description and nothing else").toBe(JSON.stringify({ description }));

  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
  await expect(page.getByRole("table", { name: UI.listName })).toBeVisible();
  const { icp } = JSON.parse(asked[1].body) as { icp: Icp };
  expect(icp.industries).toEqual(["banking", "retail"]);
  expect(icp.industriesNote).toBeUndefined();

  expect(seen.outside, "requests to other hosts").toEqual([]);
  // The one line that faking the flag causes: the page came as "AI off" and was told "AI on" (React's hydration notice, #418).
  expect(seen.problems.filter((p) => !p.includes("#418")), "console errors and page errors").toEqual([]);
});

test("with AI off, the picks carry into the form filled in by hand; five industries, and no sixth", async ({ page, baseURL }, testInfo) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);
  await page.goto("/start", { waitUntil: "networkidle" });
  await openMore(page);
  await page.getByLabel(UI.descriptionLabel).fill("We sell invented lighting to invented warehouses in Germany.");
  await choose(picker(page, UI.knownIndustries), "industrial automation");
  await choose(picker(page, UI.knownIndustries), "logistics and supply chain");
  // With AI off there is no button that suggests a profile; the picks wait in the page for the form filled in by hand.
  await expect(page.getByRole("button", { name: UI.suggest })).toHaveCount(0);

  await page.getByRole("button", { name: UI.fillMyself }).click();
  const industries = group(page, UI.profileIndustries);
  await expect(chips(industries, UI.profileIndustries)).toHaveCount(2);
  const box = picker(industries, UI.addIndustry);
  const five: Industry[] = ["industrial automation", "logistics and supply chain", "computer software", "design", "mechanical or industrial engineering"];
  for (const industry of five.slice(2)) await choose(box, industry);
  await expect(chips(industries, UI.profileIndustries)).toHaveCount(5);

  // Full: the box keeps the focus, says why, and offers nothing.
  await expect(industries).toContainText(UI.pickerFull);
  await expect(box).toHaveAttribute("readonly", "");
  await expect(box).toBeFocused();
  await box.press("ArrowDown");
  await box.click();
  await expect(box).toHaveAttribute("aria-expanded", "false");
  await expect(industries.getByRole("option")).toHaveCount(0);
  await industries.getByRole("button", { name: `${UI.remove} design` }).click();
  await expect(industries).not.toContainText(UI.pickerFull);
  await choose(box, "design");

  await fillTheRest(page);
  await accessible(page);
  await toTop(industries);
  await shot(page, "five-industries", testInfo.project.name);
  await page.getByRole("button", { name: UI.confirm }).click();

  await page.waitForURL("**/results");
  const sent = (JSON.parse(asked.at(-1)!.body) as { icp: Icp }).icp;
  expect([...sent.industries].sort()).toEqual([...five].sort());
  const ranked = demoSearch(theRest(sent.industries));
  await showAnyway(page, ranked);
  await expect(names(rowsOf(page, UI.listName))).toHaveText(ranked.map((r) => r.lead.person.fullName));
  await accessible(page);

  expect(asked.map((r) => r.path), "no call for the AI: only the search").toEqual(["/api/search"]);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("an industry both chosen and never sold to: a warning by both fields, and the search still runs", async ({ page, baseURL }, testInfo) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  await page.goto("/start", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: UI.fillMyself }).click();
  const industries = group(page, UI.profileIndustries);
  const never = group(page, UI.excludedIndustries);
  const clashing: Industry = "logistics and supply chain";
  const warning = UI.industryClash.replaceAll("{industry}", clashing);

  await choose(picker(industries, UI.addIndustry), clashing);
  await expect(page.getByText(warning)).toHaveCount(0);
  await choose(picker(never, UI.addExcluded), clashing);
  await expect(industries.getByText(warning)).toBeVisible();
  await expect(never.getByText(warning)).toBeVisible();
  await expect(never.getByRole("status").filter({ hasText: warning })).toHaveCount(1);
  await accessible(page);
  await toTop(industries);
  await page.screenshot({ path: `e2e/screenshots/pf-6b/clash-${testInfo.project.name}.png`, fullPage: true });

  await fillTheRest(page);
  await page.getByRole("button", { name: UI.confirm }).click();
  const icp = { ...theRest([clashing]), exclusions: { companyDomains: [], industries: [clashing], titleKeywords: [] } };
  const { excluded } = rankLeads(ALL_EXAMPLE_LEADS, icp);
  expect(excluded.length).toBeGreaterThan(0);
  await page.waitForURL("**/results");
  // Below the table, the leads the profile leaves out, each with the field of the record that did it.
  const left = page.getByRole("list", { name: UI.excludedByYours }).locator(":scope > li");
  await expect(left).toHaveCount(excluded.length);
  await expect(left.first()).toContainText(excluded[0].lead.person.fullName);
  // PF-97: the field is named in plain words, not by its path.
  await expect(left.first()).toContainText(`${fieldLabel(excluded[0].field)}:`);

  // Taken out of one list, the warning goes from both. The form is as it was left.
  await goTo(page, UI.navFind);
  await never.getByRole("button", { name: `${UI.remove} ${clashing}` }).click();
  await expect(page.getByText(warning)).toHaveCount(0);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});
