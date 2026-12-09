import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { fill } from "../app/fill";
import { UI } from "../app/wording";
import { accessible, confirmExample, expectRing, focused, goTo, names, openLead, panel, rowsOf, settled, tick, bulkBar, watch } from "./helpers";

// PF-56: the smoke set for Safari's engine (webkit) and Firefox (playwright.config.ts). The main pages, at a computer's size and at
// one phone size: they draw without errors, nothing scrolls sideways, the leads start where they must, motion stops for a visitor
// who asks for less, and a panel takes the keyboard and gives it back. Chromium has every other test. Every person is invented.

const picture = async (page: Page, info: TestInfo, name: string) => {
  await settled(page);
  await page.screenshot({ path: `e2e/screenshots/pf-56/${info.project.name}-${name}.png`, animations: "disabled" });
};

const running = (page: Page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);

/** Safari's engine on a Mac passes buttons by with Tab alone; Option+Tab stops on every control. */
const tab = (info: TestInfo) => (info.project.name === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab");

/** The first lead's panel by keyboard: it takes the keyboard, and Escape gives it back to the name that was pressed. */
async function panelByKeyboard(page: Page, info: TestInfo) {
  const first = names(rowsOf(page, UI.listName)).first();
  // Reached with Tab, from "select all" over the column buttons, as a keyboard user does. A name that is given the keyboard by
  // script after the mouse was used shows no ring in Firefox, and a person cannot get there that way.
  await page.getByRole("checkbox", { name: UI.selectAll }).focus();
  for (let press = 0; press < 12; press++) {
    await page.keyboard.press(tab(info));
    if (await first.evaluate((el) => el === document.activeElement)) break;
  }
  await expect(first).toBeFocused();
  await expectRing(page);
  await page.keyboard.press("Enter");
  await expect(panel(page)).toBeVisible();
  await expect.poll(() => panel(page).evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect(first).toBeFocused();
  await expectRing(page);
}

/** On a phone the fit badge is in the name's cell; on a computer the fifth row must be on the screen without scrolling. */
async function leadsStartHigh(page: Page) {
  const rows = rowsOf(page, UI.listName);
  const height = page.viewportSize()!.height;
  if (page.viewportSize()!.width < 640) expect((await rows.first().boundingBox())!.y, "the first lead starts in the top half").toBeLessThanOrEqual(height / 2);
  else {
    const fifth = (await rows.nth(4).boundingBox())!;
    expect(fifth.y + fifth.height, "five leads without scrolling").toBeLessThanOrEqual(height);
  }
}

test("the home page: navy hero, the picture, and no motion for a visitor who asks for less", async ({ page, baseURL }, info) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1, name: UI.landingPromise })).toBeVisible();
  await expect(page.locator(".home-hero")).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect.poll(() => page.locator(".home-device img").first().evaluate((img: HTMLImageElement) => img.complete)).toBe(true);
  await accessible(page);
  await picture(page, info, "home");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload({ waitUntil: "networkidle" });
  await expect.poll(() => running(page)).toBe(0);
  expect(seen.outside).toEqual([]);
  expect(seen.problems).toEqual([]);
});

test("Find leads with the example, then Leads, Saved lists, Outreach and Settings", async ({ page, baseURL }, info) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
  await expect(page.locator("[data-announcer]")).toHaveText(/^Search finished: \d+ leads\.$/);
  await leadsStartHigh(page);
  await accessible(page);
  await picture(page, info, "leads");
  await panelByKeyboard(page, info);
  const lead = (await names(rowsOf(page, UI.listName)).first().innerText()).trim();
  const open = await openLead(page, lead);
  await accessible(page);
  await picture(page, info, "lead-panel");
  await open.getByRole("button", { name: UI.closePanel }).click();

  await tick(page, lead).check();
  await bulkBar(page).getByRole("button", { name: UI.addToOutreach }).click();
  await expect(page.getByText(fill(UI.addedToOutreach, { count: 1 }))).toBeVisible();

  await goTo(page, UI.navSaved);
  await expect(page.getByRole("table", { name: UI.savedProfiles }).locator("tbody > tr")).toHaveCount(1);
  await accessible(page);
  await picture(page, info, "saved-lists");

  await goTo(page, UI.navOutreach);
  await expect(page.getByRole("table", { name: UI.boardName }).getByRole("button", { name: lead })).toBeVisible();
  await accessible(page);
  await picture(page, info, "outreach");

  await goTo(page, UI.navSettings);
  await page.getByRole("combobox", { name: UI.themeLabel }).selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await accessible(page);
  await picture(page, info, "settings-dark");

  // Reloaded: the page starts again on the example list, and what was saved is still there.
  await page.goto("/results", { waitUntil: "networkidle" });
  await leadsStartHigh(page);
  await picture(page, info, "leads-reloaded");
  await goTo(page, UI.navOutreach);
  await expect(page.getByRole("table", { name: UI.boardName }).getByRole("button", { name: lead })).toBeVisible();
  expect(seen.outside).toEqual([]);
  expect(seen.problems).toEqual([]);
});

test.describe("at a phone's size", () => {
  // No "isMobile": Firefox has no such setting.
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("the leads, the menu and a lead's panel", async ({ page, baseURL }, info) => {
    const seen = watch(page, baseURL!);
    await seen.start();
    await page.goto("/", { waitUntil: "networkidle" });
    await accessible(page);
    await picture(page, info, "phone-home");
    await page.goto("/results", { waitUntil: "networkidle" });
    await leadsStartHigh(page);
    await accessible(page);
    await picture(page, info, "phone-leads");
    await panelByKeyboard(page, info);

    const menu = page.getByRole("button", { name: UI.openMenu });
    await menu.focus();
    await page.keyboard.press("Enter");
    const drawer = page.getByRole("dialog", { name: UI.menuName });
    await expect(drawer).toBeVisible();
    await expect(drawer).toHaveCSS("background-image", /gradient/);
    expect(await focused(page)).not.toBe("body");
    await settled(page);
    await picture(page, info, "phone-menu");
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
    await expect(menu).toBeFocused();
    await goTo(page, UI.navSaved);
    await accessible(page);
    expect(seen.outside).toEqual([]);
    expect(seen.problems).toEqual([]);
  });
});

// TEMPORARY (PF-56): where does Firefox crash? Removed once known.
for (const [name, start, without] of [
  ["A fresh list", "fresh", false],
  ["B fresh list, without the :has rules", "fresh", true],
  ["C after a search", "search", false],
  ["D after a search, without the :has rules", "search", true],
] as const) {
  test(`probe ${name}`, async ({ page }) => {
    const step = (words: string) => console.log(`probe ${name}: ${words}`);
    let crashed = false;
    page.on("crash", () => ((crashed = true), step("CRASH")));
    if (start === "fresh") await page.goto("/results", { waitUntil: "networkidle" });
    else {
      await page.goto("/start", { waitUntil: "networkidle" });
      await confirmExample(page, "US");
    }
    if (without)
      await page.evaluate(() => {
        const drop = (list: CSSRuleList, owner: CSSStyleSheet | CSSGroupingRule) => {
          for (let i = list.length - 1; i >= 0; i--) {
            const rule = list[i] as CSSStyleRule & CSSGroupingRule;
            if (rule.selectorText?.includes(":has(")) owner.deleteRule(i);
            else if (rule.cssRules) drop(rule.cssRules, rule);
          }
        };
        for (const sheet of document.styleSheets) drop(sheet.cssRules, sheet);
      });
    step("page ready");
    const lead = (await names(rowsOf(page, UI.listName)).first().innerText()).trim();
    await tick(page, lead).check();
    step("ticked");
    await page.waitForTimeout(1500);
    step(`waited, crashed: ${crashed}`);
    await expect(bulkBar(page)).toBeVisible();
    step("bar visible");
    await bulkBar(page).getByRole("button", { name: UI.addToOutreach }).click();
    step("clicked");
    await expect(page.getByText(fill(UI.addedToOutreach, { count: 1 }))).toBeVisible();
    step("added");
  });
}
