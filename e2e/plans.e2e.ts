import { expect, test } from "@playwright/test";
import { PLANS } from "../app/plans/text";
import { UI } from "../app/wording";
import { accessible, apiRequests, settled, watch } from "./helpers";

// The business side: planned prices, nothing for sale. Screenshots go to e2e/screenshots/pf-25/ (not kept in git).

const HEADING = { level: 1, name: PLANS.heading } as const;

test("the plans page shows its two columns and sends nothing", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);
  const requests: { method: string; body: string | null }[] = [];
  page.on("request", (r) => requests.push({ method: r.method(), body: r.postData() }));

  await page.goto("/plans", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", HEADING)).toBeVisible();
  await expect(page).toHaveTitle(PLANS.title);
  const main = page.getByRole("main");
  await expect(main.getByText(PLANS.intro)).toBeVisible();
  await expect(main.getByRole("heading", { level: 2 })).toHaveText(PLANS.plans.map((plan) => plan.heading));
  for (const { heading, items } of PLANS.plans) {
    await expect(page.getByRole("region", { name: heading }).getByRole("listitem")).toHaveText([...items]);
  }
  // The planned bring-your-own-key option comes after Pro, as one sentence, and is only planned (PF-41).
  await expect(main.getByText(PLANS.own)).toBeVisible();
  // No price button, no form, nothing to fill in.
  await expect(main.locator("form, button, input, select, textarea, a")).toHaveCount(0);

  // Only the site's own files are fetched: no request carries anything, and none goes to the server's API.
  expect(requests.filter((r) => r.method !== "GET" || r.body !== null)).toEqual([]);
  expect(asked, "reading the plans sends nothing").toEqual([]);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("every page has a footer link to the plans, and the first page one under 'View on GitHub'", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);

  for (const path of ["/", "/start", "/results", "/import", "/workspace", "/outreach", "/settings", "/privacy", "/plans"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.getByRole("contentinfo").getByRole("link", { name: UI.footerPlans, exact: true }), path).toHaveAttribute("href", "/plans");
  }

  await page.goto("/", { waitUntil: "networkidle" });
  const link = page.getByRole("main").getByRole("link", { name: UI.landingPlans, exact: true });
  await settled(page); // the home page's text rises into place (PF-54)
  // PF-98: "View on GitHub" is now a text link beside this one, under the two buttons (Try the demo, Find leads).
  const above = (await page.getByRole("main").getByRole("link", { name: UI.navFind, exact: true }).first().boundingBox())!;
  const below = (await link.boundingBox())!;
  expect(below.y, "under the buttons").toBeGreaterThanOrEqual(above.y + above.height);
  const github = (await page.getByRole("link", { name: UI.viewGitHub }).boundingBox())!;
  expect(Math.abs(below.y - github.y), "on the line of the GitHub link").toBeLessThanOrEqual(2);
  await link.click();
  await expect(page.getByRole("heading", HEADING)).toBeVisible();

  await page.goto("/privacy", { waitUntil: "networkidle" });
  await page.getByRole("contentinfo").getByRole("link", { name: UI.footerPlans, exact: true }).click();
  await expect(page.getByRole("heading", HEADING)).toBeVisible();

  expect(asked, "going to the plans sends nothing").toEqual([]);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: the plans and the first page pass the accessibility scan, and are photographed`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const shot = (name: string) => page.screenshot({ path: `e2e/screenshots/pf-25/${name}-${info.project.name}-${theme}.png`, fullPage: true });

    await page.goto("/plans", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", HEADING)).toBeVisible();
    await accessible(page); // no violation of any weight, and no sideways scroll
    await shot("plans");

    await page.goto("/", { waitUntil: "networkidle" });
    await accessible(page);
    await shot("first-page");
  });
}
