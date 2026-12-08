import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { UI } from "../app/wording";
import type { ExampleId } from "../lib/demo/examples";

// The frame of the app: on a phone the sidebar is behind the menu button.

export const sidebar = (page: Page) => page.getByRole("navigation", { name: UI.navName });

/** The title of the box for the access code. The box's own label says the same words, so only the title is meant. */
export const ownerSummary = (page: Page) => page.locator("summary").getByText(UI.ownerHeading, { exact: true });

/** Goes to a screen by the sidebar, so that the page's memory stays. */
export async function goTo(page: Page, place: string) {
  const menu = page.getByRole("button", { name: UI.openMenu });
  if (await menu.isVisible()) await menu.click();
  await sidebar(page).getByRole("link", { name: place, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: place, exact: true })).toBeVisible();
}

/** On "Find leads": takes an example, confirms it and arrives at the leads. */
export async function confirmExample(page: Page, id: ExampleId) {
  await page.getByLabel(UI.exampleLabel).selectOption(id);
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
}

/**
 * The test server has AI switched off, so "Find leads" hides "Suggest my customer profile". A test of the AI path needs the page as a server
 * with AI on would make it: this turns the one flag in the page's own data on, for the pages loaded after this call. Nothing else changes.
 */
export async function serverAiOn(page: Page) {
  await page.route("**/start", async (route) => {
    if (route.request().resourceType() !== "document") return route.fallback();
    const response = await route.fetch();
    const body = (await response.text()).replace(/aiOn(\\*)":false/g, 'aiOn$1":true');
    await route.fulfill({ response, body });
  });
}

// The leads table and the panel of one lead.

export const rowsOf = (page: Page, table: string) => page.getByRole("table", { name: table }).locator("tbody > tr");
export const names = (rows: Locator) => rows.locator("button[data-name]");
export const panel = (page: Page) => page.getByRole("dialog", { name: UI.panelName });
export const tick = (page: Page, name: string) => page.getByRole("checkbox", { name: `${UI.pick} ${name}`, exact: true });
export const bulkBar = (page: Page) => page.getByRole("region", { name: UI.bulkName });

export async function openLead(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
  await expect(panel(page).getByRole("heading", { level: 2, name })).toBeVisible();
  return panel(page);
}

export async function closeLead(page: Page) {
  await panel(page).getByRole("button", { name: UI.closePanel }).click();
  await expect(panel(page)).toHaveCount(0);
}

/** Collects what must stay empty: requests to other hosts, and console and page errors. */
export function watch(page: Page, baseURL: string) {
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
        // A download is made by the page itself, in the browser.
        if (url.startsWith(baseURL) || url.startsWith("blob:")) return route.continue();
        outside.push(url);
        return route.abort();
      }),
  };
}

/**
 * Waits until what fades in or glides has arrived (PF-54): halfway, its words would count as faint and its box would still be moving.
 * What repeats for ever is not waited for.
 */
export const settled = (page: Page) =>
  page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect!.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));

export async function accessible(page: Page) {
  await settled(page);
  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  // The page never scrolls sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
}

/** The paths of our own API the page asks for, in order. */
export function apiRequests(page: Page) {
  const asked: { path: string; body: string; headers: Record<string, string> }[] = [];
  page.on("request", (r) => {
    const { pathname } = new URL(r.url());
    if (pathname.startsWith("/api/")) asked.push({ path: pathname, body: r.postData() ?? "", headers: r.headers() });
  });
  return asked;
}
