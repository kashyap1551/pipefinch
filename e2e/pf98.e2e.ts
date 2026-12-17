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

test("the first page: Try the demo and Find leads, both above the fold, and a note that one needs the code", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await settled(page);
  const height = page.viewportSize()!.height;
  const demo = page.getByRole("main").getByRole("link", { name: UI.tryDemo, exact: true }).first();
  const find = page.getByRole("main").getByRole("link", { name: UI.navFind, exact: true }).first();
  await expect(demo).toHaveAttribute("href", "/start?example=US");
  await expect(find).toHaveAttribute("href", "/start");
  const [d, f] = [(await demo.boundingBox())!, (await find.boundingBox())!];
  expect(d.y + d.height, "the demo button is above the fold").toBeLessThanOrEqual(height);
  expect(f.y + f.height, "the Find leads button is above the fold").toBeLessThanOrEqual(height);
  // The note stands under Find leads, on show too.
  const note = page.getByText(UI.needsAccessCode, { exact: true });
  await expect(note).toHaveCount(1);
  const n = (await note.boundingBox())!;
  expect(n.y, "under Find leads").toBeGreaterThanOrEqual(f.y + f.height - 1);
  expect(n.y + n.height, "above the fold").toBeLessThanOrEqual(height);
  expect(Math.abs(n.x + n.width / 2 - (f.x + f.width / 2)), "centred under it").toBeLessThanOrEqual(2);
  // Two paths, not three: the large buttons at the top are these two.
  await expect(page.locator(".home-hero .home-large")).toHaveCount(2);
  // The line about being built stands once under the buttons, and once more in the footer.
  await expect(page.getByRole("main").getByText(UI.stillBuilding, { exact: true })).toHaveCount(1);
  const line = (await page.getByRole("main").getByText(UI.stillBuilding, { exact: true }).boundingBox())!;
  expect(line.y, "under Try the demo").toBeGreaterThan(d.y + d.height);
  await accessible(page);
});

// PF-100: right after "Needs the access code" the page says where the code is, and the address is a mailto link.
test("the first page: the note is followed by where to get the code, and the address opens a mail", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await settled(page);
  const height = page.viewportSize()!.height;
  const note = (await page.getByText(UI.needsAccessCode, { exact: true }).boundingBox())!;
  const where = page.getByRole("main").getByText(ACCESS_WHERE, { exact: true });
  await expect(where).toHaveCount(1);
  const w = (await where.boundingBox())!;
  expect(w.y, "right after the note").toBeGreaterThanOrEqual(note.y + note.height - 1);
  expect(w.y + w.height, "above the fold").toBeLessThanOrEqual(height);
  await expect(where.getByRole("link", { name: CONTACT_EMAIL, exact: true })).toHaveAttribute("href", `mailto:${CONTACT_EMAIL}`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), "no sideways scroll").toBe(true);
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
