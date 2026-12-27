import type { Page } from "@playwright/test";
import { UI } from "../app/wording";

// PF-102: the pages and states of the app that the measures of the night plan walk through (scripts/night-measure.ts, night-hand.ts).

export const BASE = process.env.NIGHT_BASE ?? "http://127.0.0.1:3200";
export const PAGES = ["/", "/start", "/start?example=US", "/results", "/workspace", "/outreach", "/import", "/settings", "/plans", "/privacy", "/no-such-page"];

const settle = (page: Page) => page.waitForTimeout(400);
export const goto = async (page: Page, path: string) => {
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await settle(page);
};

/** States that need something done first. Each starts from a fresh load. */
export const STATES: [name: string, act: (page: Page) => Promise<void>][] = [
  ...PAGES.map((path): [string, (page: Page) => Promise<void>] => [path, (page) => goto(page, path)]),
  [
    "lead panel",
    async (page) => {
      await goto(page, "/results");
      await page.locator("button[data-name]").first().click();
      await settle(page);
    },
  ],
  [
    "lead panel with draft and research",
    async (page) => {
      await goto(page, "/results");
      await page.locator("button[data-name]").first().click();
      const panel = page.getByRole("dialog");
      for (const label of [/Draft/i, /Research this company/i]) {
        const button = panel.getByRole("button", { name: label }).first();
        if (await button.count()) await button.click();
        await settle(page);
      }
    },
  ],
  [
    "leads picked",
    async (page) => {
      await goto(page, "/results");
      await page.getByRole("checkbox", { name: UI.selectAll }).check();
      await settle(page);
    },
  ],
  [
    "import with a file",
    async (page) => {
      await goto(page, "/start?example=UK");
      await page.getByRole("button", { name: UI.confirm }).click();
      await page.waitForURL("**/results");
      const menu = page.getByRole("button", { name: UI.openMenu });
      if (await menu.isVisible()) await menu.click();
      await page.getByRole("link", { name: UI.navImport, exact: true }).first().click();
      await page.waitForURL("**/import");
      await page.locator("input[type=file]").setInputFiles({ name: "list.csv", mimeType: "text/csv", buffer: Buffer.from("Name,Company,Title,Industry,# Employees,Company Country\nJane Sample,Example Foods,Operations Director,Food Production,80,United Kingdom\n,No Name Ltd,,,,\n") });
      await page.waitForTimeout(900);
    },
  ],
  [
    "saved lists and outreach filled",
    async (page) => {
      await goto(page, "/results");
      await page.getByRole("checkbox", { name: UI.selectAll }).check();
      await page.getByRole("button", { name: UI.addToOutreach }).click();
      await settle(page);
      await goto(page, "/outreach");
    },
  ],
  [
    "saved lists filled",
    async (page) => {
      await goto(page, "/results");
      await page.getByRole("checkbox", { name: UI.selectAll }).check();
      await page.getByRole("button", { name: UI.addToOutreach }).click();
      await goto(page, "/workspace");
    },
  ],
];
