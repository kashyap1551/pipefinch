import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { UI } from "../app/wording";
import { DEMO_ICP } from "../lib/demo/icp";
import { DEMO_LEADS } from "../lib/demo/leads";
import { rankLeads } from "../lib/ranking/rank";

test("start page shows the invented demo leads ranked with reasons, with no console error and no accessibility issue", async ({ page, baseURL }) => {
  const problems: string[] = [];
  const outside: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text()}`);
  });
  page.on("pageerror", (e) => problems.push(`page: ${e.message}`));
  // Demo mode loads nothing from anywhere else.
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (url.startsWith(baseURL!)) return route.continue();
    outside.push(url);
    return route.abort();
  });

  await page.goto("/start", { waitUntil: "networkidle" });

  await expect(page.getByRole("heading", { level: 1, name: UI.title })).toBeVisible();
  await expect(page.getByText(UI.notice)).toBeVisible();

  const { ranked, excluded } = rankLeads(DEMO_LEADS, DEMO_ICP);
  const cards = page.getByRole("list", { name: UI.listName }).locator(":scope > li");
  await expect(cards).toHaveCount(ranked.length);

  const first = cards.first();
  await expect(first.getByRole("heading", { level: 3 })).toHaveText(ranked[0].lead.person.fullName);
  await expect(first).toContainText(ranked[0].lead.company.name);
  await expect(first.getByText(UI.fitHigh)).toBeVisible();
  // A reason is checkable: it names the field of the record and shows its value.
  const reasons = first.getByRole("list", { name: UI.reasonsName }).getByRole("listitem");
  await expect(reasons).toHaveCount(ranked[0].reasons.length);
  await expect(reasons.first().getByText("company.industry", { exact: true })).toBeVisible();
  await expect(reasons.first()).toContainText(`${UI.criterionIndustry}: ${UI.outcomeMet}`);
  await expect(reasons.first()).toContainText(`company.industry = ${ranked[0].lead.company.industry}`);

  // A role that was read from the job title says so.
  await expect(cards.filter({ hasText: "Noah Exemple" })).toContainText(`person.jobTitle = Ansprechpartner Vertrieb DACH (${UI.fromJobTitle})`);

  const leftOut = page.getByRole("list", { name: UI.excludedHeading }).getByRole("listitem");
  await expect(leftOut).toHaveCount(excluded.length);
  await expect(leftOut.first()).toContainText(excluded[0].lead.person.fullName);
  await expect(leftOut.first()).toContainText("person.jobTitle");

  // The page never scrolls sideways.
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth).toBeLessThanOrEqual(page.viewportSize()!.width);

  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);

  expect(outside, "requests to other hosts").toEqual([]);
  expect(problems, "console errors and page errors").toEqual([]);
});
