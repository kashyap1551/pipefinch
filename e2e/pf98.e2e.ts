import { expect, test, type Page } from "@playwright/test";
import { ACCESS_WHERE, CONTACT_EMAIL } from "../lib/access/where";
import { UI } from "../app/wording";
import { accessible } from "./helpers";

// PF-98: the first page shows two paths above the fold; the footer says the site is still being built, on every page; every page has its
// top menu (on a phone, the menu button) and its footer and a way on; the code's whereabouts are said where the code is asked for.
// Computer and phone. Nothing is sent.

const PAGES = ["/", "/start", "/start?example=US", "/results", "/workspace", "/outreach", "/import", "/settings", "/plans", "/privacy", "/no-such-page"];

async function settled(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1200); // the first page's text rises into place (PF-54)
}

// PF-101 (UX-1), and PF-107 (a third way in, "Rank your own list", between the two): the hero buttons stand in ONE row, the same height (stacked, full width and the same width on a phone); no caption under
// one button; ONE note under them, at most two lines on a computer, that says what needs no code and where to ask for a code, with the
// address as a mail link; then the line about being built; then the links in one line. No word about a CV on the page.
test("the first page: three buttons in one row, one note under them, the still-being-built line, the links in one line", async ({ page }, info) => {
  const phone = info.project.name === "phone";
  await page.goto("/", { waitUntil: "networkidle" });
  await settled(page);
  const height = page.viewportSize()!.height;
  const main = page.getByRole("main");
  const demo = main.getByRole("link", { name: UI.tryDemo, exact: true }).first();
  const find = main.getByRole("link", { name: UI.navFind, exact: true }).first();
  await expect(demo).toHaveAttribute("href", "/start?example=US");
  await expect(find).toHaveAttribute("href", "/start");
  const [d, f] = [(await demo.boundingBox())!, (await find.boundingBox())!];
  expect(d.y + d.height, "the demo button is above the fold").toBeLessThanOrEqual(height);
  expect(f.y + f.height, "the Find leads button is above the fold").toBeLessThanOrEqual(height);
  expect(Math.abs(d.height - f.height), "the same height").toBeLessThanOrEqual(1);
  await expect(page.locator(".home-hero .home-large")).toHaveCount(3);
  const own = main.getByRole("link", { name: UI.rankOwnList, exact: true }).first();
  await expect(own).toHaveAttribute("href", "/import");
  const o = (await own.boundingBox())!;
  expect(Math.abs(o.height - d.height), "the third is as high").toBeLessThanOrEqual(1);
  if (phone) expect(Math.abs(o.width - d.width), "and as wide").toBeLessThanOrEqual(1);
  else expect(Math.abs(o.y - d.y), "in the same row").toBeLessThanOrEqual(1);
  const headline = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
  if (phone) {
    expect(f.y, "stacked: Find leads under Try the demo").toBeGreaterThanOrEqual(d.y + d.height);
    expect(Math.abs(d.width - f.width), "the same width").toBeLessThanOrEqual(1);
    expect(d.width, "full width").toBeGreaterThanOrEqual(page.viewportSize()!.width * 0.6);
  } else {
    expect(Math.abs(d.y - f.y), "one row").toBeLessThanOrEqual(1);
    // The row stands in the middle of the headline, whose text is centred.
    expect(Math.abs((d.x + f.x + f.width) / 2 - (headline.x + headline.width / 2)), "aligned with the headline").toBeLessThanOrEqual(8);
  }
  // No caption under one button: nothing sits between the buttons and the note.
  const note = main.getByText(UI.landingNote, { exact: true });
  await expect(note).toHaveCount(1);
  const n = (await note.boundingBox())!;
  expect(n.y, "the note is under the buttons").toBeGreaterThanOrEqual(f.y + f.height - 1);
  if (!phone) {
    const line = await note.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
    expect(n.height, "at most two lines").toBeLessThanOrEqual(line * 2 + 2);
    expect(n.y + n.height, "above the fold").toBeLessThanOrEqual(height);
  }
  await expect(note.getByRole("link", { name: CONTACT_EMAIL, exact: true })).toHaveAttribute("href", `mailto:${CONTACT_EMAIL}`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), "no sideways scroll").toBe(true);
  // The line about being built stands once under the note, and once more in the footer, nowhere else.
  const still = main.getByText(UI.stillBuilding, { exact: true });
  await expect(still).toHaveCount(1);
  expect((await still.boundingBox())!.y, "under the note").toBeGreaterThanOrEqual(n.y + n.height - 1);
  await expect(page.getByText(UI.stillBuilding, { exact: true })).toHaveCount(2);
  // The links in one line under the note.
  const github = main.getByRole("link", { name: UI.viewGitHub, exact: true });
  const plans = main.getByRole("link", { name: UI.landingPlans, exact: true });
  const [g, p] = [(await github.boundingBox())!, (await plans.boundingBox())!];
  expect(Math.abs(g.y - p.y), "the links in one line").toBeLessThanOrEqual(2);
  expect(g.y, "under the note").toBeGreaterThan(n.y);
  // No word about a CV, and the nav item that opens the code box.
  expect(await page.locator("body").innerText()).not.toMatch(/\bCV\b/);
  await expect(page.getByRole("banner").getByRole("link", { name: "Enter access code", exact: true })).toHaveAttribute("href", "/start#access-code");
  await accessible(page);
});

test("the demo path takes no code; the other path leads to Find leads, where the code box says where to get it", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await settled(page);
  await page.getByRole("main").getByRole("link", { name: UI.navFind, exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: UI.findHeading })).toBeVisible();
  await page.getByText(UI.ownerHeading, { exact: true }).first().click();
  await expect(page.getByText(ACCESS_WHERE, { exact: true })).toBeVisible();
});

test("every page has its top menu, its footer with the line about being built, and a way on", async ({ page }, info) => {
  const phone = info.project.name === "phone";
  for (const path of PAGES) {
    const response = await page.goto(path, { waitUntil: "networkidle" });
    expect(response?.status() ?? 200, path).toBeLessThan(500);
    await settled(page);
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByText(UI.stillBuilding, { exact: true }), path).toBeVisible();
    await expect(footer.getByRole("link", { name: UI.footerPrivacy, exact: true }), path).toBeVisible();
    if (path === "/") {
      await expect(page.getByRole("banner").getByRole("link", { name: UI.landingAccess }), path).toBeVisible();
    } else if (phone) {
      await expect(page.getByRole("button", { name: UI.openMenu }), path).toBeVisible();
    } else {
      await expect(page.getByRole("navigation", { name: UI.navName }).getByRole("link", { name: UI.navFind, exact: true }), path).toBeVisible();
    }
    // No sideways scroll, on any page.
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(wide, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
  }
});

test("a page that matches nothing says so, and offers the way back", async ({ page }) => {
  await page.goto("/no-such-page", { waitUntil: "networkidle" });
  await expect(page.getByRole("link", { name: UI.navFind, exact: true }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: UI.notFoundHome, exact: true })).toHaveAttribute("href", "/");
});
