import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { UI } from "../app/wording";
import { DEMO_LEADS } from "../lib/demo/leads";

test("home page shows the invented demo leads, with no console error and no serious accessibility issue", async ({ page, baseURL }) => {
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

  await page.goto("/", { waitUntil: "networkidle" });

  await expect(page.getByRole("heading", { level: 1, name: UI.title })).toBeVisible();
  await expect(page.getByText(UI.notice)).toBeVisible();
  const table = page.getByRole("table", { name: UI.tableName });
  await expect(table.locator("tbody tr")).toHaveCount(DEMO_LEADS.length);
  await expect(table.getByRole("columnheader")).toHaveText([UI.columnName, UI.columnTitle, UI.columnCompany, UI.columnSize, UI.columnCountry]);
  const first = DEMO_LEADS[0];
  await expect(table.locator("tbody tr").first()).toContainText(first.person.fullName);
  await expect(table.locator("tbody tr").first()).toContainText(first.company.name);

  // Only the table may scroll sideways, never the page.
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth).toBeLessThanOrEqual(page.viewportSize()!.width);

  const scan = await new AxeBuilder({ page }).analyze();
  const grave = scan.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(grave.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);

  expect(outside, "requests to other hosts").toEqual([]);
  expect(problems, "console errors and page errors").toEqual([]);
});
