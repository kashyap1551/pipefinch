import { existsSync } from "node:fs";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { UI } from "../app/wording";
import { confirmExample, goTo, rowsOf, tick } from "./helpers";

// PF-52: the phone's pages stand on the grey canvas with their cards and list raised on it, a field's border can be seen against
// that grey, and the Leads page's blocks stand apart on a computer. Pictures of Leads and "Find leads" go to screenshots/pf-52/;
// one is taken only where none is there yet (`--update-snapshots=all` takes them again). Every person here is invented.

const SCREENS = ["/results", "/start", "/workspace", "/outreach", "/import", "/settings", "/privacy", "/plans"];
const GROUND = { light: { canvas: "rgb(243, 244, 246)", raised: "rgb(255, 255, 255)" }, dark: { canvas: "rgb(10, 11, 13)", raised: "rgb(23, 24, 29)" } };

/** WCAG 2: https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio, from the browser's "rgb(r, g, b)". */
function contrast(a: string, b: string) {
  const luminance = (colour: string) => {
    const [r, g, bl] = colour.match(/\d+/g)!.slice(0, 3).map((part) => {
      const c = Number(part) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

/** The fields, dropdowns and toggles on show that have no box under them: they stand straight on the canvas. */
const onCanvas = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("main :is(select, textarea, input:not([type=checkbox], [type=radio], [type=hidden]), .toggle)")]
      .filter((el) => el.checkVisibility())
      .filter((el) => {
        for (let box = el.parentElement; box && box !== document.body; box = box.parentElement) if (getComputedStyle(box).backgroundColor !== "rgba(0, 0, 0, 0)") return false;
        return true;
      })
      .map((el) => ({ name: el.getAttribute("aria-label") ?? el.id ?? el.tagName, border: getComputedStyle(el).borderTopColor })),
  );

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: every page of the app stands on the canvas, with its cards raised on it`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    for (const path of SCREENS) {
      await page.goto(path, { waitUntil: "networkidle" });
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), path).toBe(GROUND[theme].canvas);
      const under = await page.locator("main").evaluate((main) => {
        const boxes = [];
        for (let el: Element | null = main; el && el !== document.body; el = el.parentElement) boxes.push(getComputedStyle(el).backgroundColor);
        return boxes;
      });
      for (const ground of under) expect(ground, `${path}: nothing between the page and the canvas`).toBe("rgba(0, 0, 0, 0)");
    }
    await page.goto("/results", { waitUntil: "networkidle" });
    await expect(page.getByRole("table", { name: UI.listName }).locator("..")).toHaveCSS("background-color", GROUND[theme].raised);
    await expect(page.locator("main .card").last()).toBeAttached();
  });

  test(`${theme}: a field, dropdown or toggle on the canvas has a border of 3 to 1 against it`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    const check = async (where: string) => {
      const found = await onCanvas(page);
      for (const { name, border } of found) expect(contrast(border, GROUND[theme].canvas), `${where}: ${name}`).toBeGreaterThanOrEqual(3);
      return found.map((control) => control.name);
    };

    await page.goto("/results", { waitUntil: "networkidle" });
    await check("the Leads page");
    // Since PF-53 the three filters stand in the list's card: their border reaches 3 to 1 against it too.
    for (const label of [UI.filterFit, UI.filterCountry, UI.filterIndustry]) {
      const border = await page.getByRole("combobox", { name: label }).evaluate((el) => getComputedStyle(el).borderTopColor);
      for (const ground of [GROUND[theme].canvas, GROUND[theme].raised]) expect(contrast(border, ground), `the Leads page: ${label}`).toBeGreaterThanOrEqual(3);
    }
    // A lead on the board, so that its page has its own fields to look at.
    const name = (await rowsOf(page, UI.listName).first().locator("button[data-name]").innerText()).trim();
    await tick(page, name).check();
    await page.getByRole("button", { name: UI.addToOutreach }).click();
    await goTo(page, UI.navOutreach);
    await check("the outreach board");

    await page.goto("/start", { waitUntil: "networkidle" });
    await page.getByLabel(UI.exampleLabel).selectOption("US");
    await expect(page.getByRole("heading", { name: UI.proposalHeading })).toBeVisible();
    await check("Find leads");
    for (const path of ["/import", "/settings", "/workspace", "/plans"]) {
      await page.goto(path, { waitUntil: "networkidle" });
      await check(path);
    }
  });
}

test("on a computer, 20px between the headline's block, the number cards and the list", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the phone keeps its list high");
  await page.goto("/results", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  // The headline's block is the headline and the folded facts under it; the list's block is its card.
  const head = (await page.locator("main h2.headline + div").boundingBox())!;
  const cards = (await page.locator("main ul:has(.number)").filter({ visible: true }).boundingBox())!;
  const list = (await page.getByRole("region", { name: UI.listName, exact: true }).boundingBox())!;
  expect(cards.y - (head.y + head.height), "above the number cards").toBe(20);
  expect(list.y - (cards.y + cards.height), "under the number cards").toBe(20);
});

// GitHub's Linux draws text a little wider than a Mac and keeps room for a scroll bar, so a searched demo list's note takes two
// lines there. PF-9's rule must hold with it: this makes the second line on any machine.
test("on a computer, five leads still need no scrolling when the note above the list takes two lines", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the phone's note takes two lines anyway");
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
  const rows = rowsOf(page, UI.listName);
  await expect(rows.first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const note = page.locator("main [data-note]");
  await note.evaluate((el) => (el.style.maxWidth = "40rem"));
  expect((await note.boundingBox())!.height, "two lines of 18px").toBe(36);
  const fifth = (await rows.nth(4).boundingBox())!;
  expect(fifth.y + fifth.height).toBeLessThanOrEqual(800);
});

async function picture(page: Page, info: TestInfo, name: string, theme: string) {
  const path = `screenshots/pf-52/${name}-${info.project.name}-${theme}.png`;
  if (info.config.updateSnapshots !== "all" && existsSync(path)) return;
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(0, 0);
  // The window is made as tall as the page, so that nothing that sticks to its bottom covers the content.
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.width, height: Math.max(screen.height, await page.evaluate(() => document.documentElement.scrollHeight)) });
  await page.screenshot({ path, animations: "disabled" });
  await page.setViewportSize(screen);
}

for (const theme of ["light", "dark"] as const) {
  test(`pictures of Leads and Find leads, ${theme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/results", { waitUntil: "networkidle" });
    await picture(page, info, "leads", theme);

    await page.goto("/start", { waitUntil: "networkidle" });
    await page.getByLabel(UI.exampleLabel).selectOption("US");
    await expect(page.getByRole("heading", { name: UI.proposalHeading })).toBeVisible();
    await picture(page, info, "find-leads", theme);
  });
}
