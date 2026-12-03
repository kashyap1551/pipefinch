import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { UI } from "../app/wording";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLES, type ExampleId } from "../lib/demo/examples";
import { formToIcp, proposalToForm } from "../lib/icp/form";
import { PROFILE_MESSAGES } from "../lib/icp/messages";
import { rankLeads } from "../lib/ranking/rank";

/** Collects what must stay empty: requests to other hosts, and console and page errors. */
function watch(page: Page, baseURL: string) {
  const outside: string[] = [];
  const problems: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text()}`);
  });
  page.on("pageerror", (e) => problems.push(`page: ${e.message}`));
  return {
    outside,
    problems,
    start: () =>
      page.route("**/*", (route) => {
        const url = route.request().url();
        if (url.startsWith(baseURL)) return route.continue();
        outside.push(url);
        return route.abort();
      }),
  };
}

async function accessible(page: Page) {
  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  // The page never scrolls sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
}

/** The two main buttons are white on teal. (The accessibility scan only marks white on white as "to be reviewed".) */
async function readable(page: Page, name: string) {
  const button = page.getByRole("button", { name, exact: true });
  await expect(button).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(button).toHaveCSS("background-color", "rgb(47, 111, 98)");
}

function expected(id: ExampleId) {
  const example = EXAMPLES.find((e) => e.id === id)!;
  const read = formToIcp(proposalToForm(example.proposal));
  if (!read.ok) throw new Error("the example should be complete");
  return { example, ...rankLeads(EXAMPLE_LEADS[id], read.icp) };
}

test("example → profile → confirm → ranked leads with reasons, with AI and data off", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) asked.push(new URL(r.url()).pathname);
  });

  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: UI.builderLink }).click();
  await expect(page.getByRole("heading", { level: 1, name: UI.builderHeading })).toBeVisible();
  await expect(page.getByText(UI.sendNotice)).toBeVisible();
  await readable(page, UI.suggest);
  await accessible(page);

  const { example, ranked, excluded } = expected("T4");
  await page.getByLabel(UI.exampleLabel).selectOption(example.id);
  await expect(page.getByLabel(UI.descriptionLabel)).toHaveValue(example.description);
  await expect(page.getByText(`${example.description.length} / 2,000 ${UI.characters}`)).toBeVisible();
  await expect(page.getByText(UI.sourceExample)).toBeVisible();

  const industries = page.getByRole("group", { name: UI.profileIndustries, exact: true });
  await expect(industries.getByRole("checkbox", { name: UI.anyIndustry })).toBeChecked();
  await expect(industries).toContainText(example.proposal.industries.evidence);
  const sizes = page.getByRole("group", { name: UI.profileSizes, exact: true });
  await expect(sizes.getByRole("list", { name: UI.profileSizes }).getByRole("listitem")).toHaveCount(3);
  await expect(sizes).toContainText(example.proposal.sizeBands.evidence);
  await accessible(page);

  await readable(page, UI.confirm);
  await page.getByRole("button", { name: UI.confirm }).click();
  const cards = page.getByRole("list", { name: UI.listName }).locator(":scope > li");
  await expect(cards).toHaveCount(ranked.length);
  await expect(cards.first().getByRole("heading", { level: 3 })).toHaveText(ranked[0].lead.person.fullName);
  const reasons = cards.first().getByRole("list", { name: UI.reasonsName }).getByRole("listitem");
  await expect(reasons).toHaveCount(ranked[0].reasons.length);
  await expect(reasons.first()).toContainText(`${UI.criterionIndustry}: ${UI.outcomeMet}`);
  await expect(reasons.first()).toContainText(`(${UI.anyIndustryAccepted})`);
  await expect(page.getByRole("list", { name: UI.excludedByYours })).toHaveCount(excluded.length ? 1 : 0);
  await expect(page.getByText(`${UI.notice} ${UI.demoForExample}`)).toBeVisible();
  await accessible(page);

  // A changed profile throws the old list away; an emptied field is named instead of searched.
  await sizes.getByRole("button", { name: `${UI.remove} 51–200 people` }).click();
  await expect(page.getByRole("list", { name: UI.listName })).toHaveCount(0);
  await sizes.getByRole("button", { name: `${UI.remove} 201–500 people` }).click();
  await sizes.getByRole("button", { name: `${UI.remove} 501–1,000 people` }).click();
  await page.getByRole("button", { name: UI.confirm }).click();
  await expect(page.getByText(`${UI.missingIntro}: ${UI.profileSizes}`)).toBeVisible();

  // Adding a value puts it back in play.
  await sizes.getByRole("combobox", { name: UI.addSize }).selectOption("11-50");
  await sizes.getByRole("button", { name: `${UI.add}: ${UI.addSize}` }).click();
  await page.getByRole("button", { name: UI.confirm }).click();
  await expect(cards).toHaveCount(ranked.length);

  expect(asked, "only the two searches: an example asks no AI").toEqual(["/api/search", "/api/search"]);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("with AI off, own text is answered plainly and the examples are offered", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  await page.goto("/profile", { waitUntil: "networkidle" });

  await page.getByLabel(UI.descriptionLabel).fill("Too short.");
  await page.getByRole("button", { name: UI.suggest }).click();
  await expect(page.getByRole("alert").filter({ hasText: PROFILE_MESSAGES.bad_request })).toBeVisible();

  await page.getByLabel(UI.descriptionLabel).fill("We sell invented lighting to invented warehouses in Germany.");
  await page.getByRole("button", { name: UI.suggest }).click();
  await expect(page.getByRole("alert").filter({ hasText: PROFILE_MESSAGES.ai_off })).toBeVisible();
  const offered = page.getByRole("list", { name: UI.examplesOffered });
  await expect(offered.getByRole("button")).toHaveCount(EXAMPLES.length);
  await accessible(page);

  const { example, ranked } = expected("T2");
  await offered.getByRole("button", { name: example.name }).click();
  await expect(page.getByLabel(UI.descriptionLabel)).toHaveValue(example.description);
  await page.getByRole("button", { name: UI.confirm }).click();
  const cards = page.getByRole("list", { name: UI.listName }).locator(":scope > li");
  await expect(cards).toHaveCount(ranked.length);
  await expect(cards.first().getByRole("heading", { level: 3 })).toHaveText(ranked[0].lead.person.fullName);
  await accessible(page);

  expect(seen.outside, "requests to other hosts").toEqual([]);
  // The one expected line: the browser notes that "AI is switched off" came with status 503.
  expect(seen.problems.filter((p) => !p.includes("503"))).toEqual([]);
  expect(seen.problems).toHaveLength(1);
});
