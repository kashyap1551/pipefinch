import { expect, test, type Page } from "@playwright/test";
import { PRIVACY } from "../app/privacy/text";
import { UI } from "../app/wording";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLES } from "../lib/demo/examples";
import { THEME_KEY } from "../lib/theme";
import { accessible, apiRequests, closeLead, confirmExample, goTo, names, openLead, panel, rowsOf, sidebar, watch } from "./helpers";

// The first page, the frame of the app (sidebar, phone drawer, top bar), the theme and the font. Screenshots go to
// e2e/screenshots/pf-8/ (not kept in git).

const SCREENS: [path: string, heading: string][] = [
  ["/start", UI.findHeading],
  ["/results", UI.leadsHeading],
  ["/workspace", UI.workspaceHeading],
  ["/outreach", UI.navOutreach],
  ["/import", UI.importHeading],
  ["/settings", UI.settingsHeading],
  ["/privacy", PRIVACY.heading],
];
const PLACES: [path: string, label: string][] = [
  ["/start", UI.navFind],
  ["/results", UI.navLeads],
  ["/workspace", UI.navSaved],
  ["/outreach", UI.navOutreach],
  ["/import", UI.navImport],
  ["/settings", UI.navSettings],
  ["/privacy", UI.navPrivacy],
];
// The canvas of the Product Family look (PF-50).
const LIGHT = "rgb(243, 244, 246)";
const DARK = "rgb(10, 11, 13)";

const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const drawer = (page: Page) => page.getByRole("dialog", { name: UI.menuName });
const themeButton = (page: Page, theme: string) => page.getByRole("button", { name: UI.themeChange.replace("{theme}", theme) });

test("the first page: promise, two buttons, a picture of the Leads page, three steps; 'Try the demo' opens an example", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);

  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1, name: UI.landingPromise })).toBeVisible();
  await expect(page.getByText(UI.landingLine)).toBeVisible();
  await expect(page.getByRole("link", { name: UI.viewGitHub })).toHaveAttribute("href", "https://github.com/kashyap1551/pipefinch");
  const preview = page.getByRole("figure", { name: UI.previewName });
  // PF-50: the picture is a screenshot of the Leads page, made from the demo data (e2e/homePicture.e2e.ts). It has loaded.
  const picture = preview.getByRole("img", { name: UI.previewAlt });
  await expect(picture).toBeVisible();
  expect(await picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(preview.getByText(UI.previewNote)).toBeVisible();
  await expect(page.getByRole("list", { name: UI.stepsHeading }).getByRole("heading", { level: 3 })).toHaveText([UI.stepDescribe, UI.stepCheck, UI.stepRank]);
  await expect(page.getByText(UI.landingNote)).toBeVisible();
  // The first page stands outside the app's frame.
  await expect(sidebar(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: UI.openMenu })).toHaveCount(0);
  await accessible(page);

  await page.getByRole("link", { name: UI.tryDemo }).click();
  const example = EXAMPLES[0];
  await expect(page.getByLabel(UI.descriptionLabel)).toHaveValue(example.description);
  await expect(page.getByText(UI.sourceExample)).toBeVisible();
  expect(asked, "opening an example sends nothing").toEqual([]);
  await page.getByRole("button", { name: UI.confirm }).click();
  await expect(rowsOf(page, UI.listName)).toHaveCount(EXAMPLE_LEADS[example.id].length);

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("an example that does not exist in the address changes nothing, and the old profile address still arrives", async ({ page }) => {
  await page.goto("/start?example=T99", { waitUntil: "networkidle" });
  await expect(page.getByLabel(UI.descriptionLabel)).toHaveValue("");
  await expect(page.getByRole("button", { name: UI.confirm })).toHaveCount(0);

  await page.goto("/profile?example=SE", { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/start\?example=SE$/);
  await expect(page.getByLabel(UI.descriptionLabel)).toHaveValue(EXAMPLES.find((e) => e.id === "SE")!.description);
});

test("on a wide screen every screen of the app has the sidebar, with the present place marked", async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== "desktop", "the phone has a drawer instead");
  const seen = watch(page, baseURL!);
  await seen.start();
  for (const [path, heading] of SCREENS) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    for (const [, label] of PLACES) await expect(sidebar(page).getByRole("link", { name: label, exact: true })).toBeVisible();
    await expect(sidebar(page).getByRole("link", { name: UI.brand, exact: true })).toHaveAttribute("href", "/");
    await expect(sidebar(page).getByText(UI.demoBadge)).toBeVisible();
    await expect(sidebar(page).locator('[aria-current="page"]')).toHaveText(PLACES.find(([p]) => p === path)![1]);
    await expect(page.getByRole("button", { name: UI.openMenu })).toBeHidden();
    const box = (await sidebar(page).boundingBox())!;
    expect(box.x, `${path}: on the left`).toBe(0);
    expect(Math.round(box.width), `${path}: about 232px`).toBeGreaterThanOrEqual(230);
    expect(Math.round(box.width)).toBeLessThanOrEqual(233);
    await accessible(page);
  }
  // From place to place by the sidebar.
  for (const [path, label] of PLACES) {
    await sidebar(page).getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
  }
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("on a phone the sidebar is a drawer behind the menu button, and everything fits", async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== "phone", "a wide screen shows the sidebar");
  const seen = watch(page, baseURL!);
  await seen.start();
  for (const [path, heading] of SCREENS) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(sidebar(page)).toHaveCount(0);
    await accessible(page); // and no sideways scroll at 390px
  }

  const menu = page.getByRole("button", { name: UI.openMenu });
  await menu.click();
  await expect(drawer(page)).toBeVisible();
  for (const [, label] of PLACES) await expect(drawer(page).getByRole("link", { name: label, exact: true })).toBeVisible();
  await expect(drawer(page).getByText(UI.demoBadge)).toBeVisible();
  await accessible(page);
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toHaveCount(0);
  await expect(menu).toBeFocused();

  await menu.click();
  await drawer(page).getByRole("button", { name: UI.closeMenu }).click();
  await expect(drawer(page)).toHaveCount(0);

  await menu.click();
  await drawer(page).getByRole("link", { name: UI.navSaved, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: UI.workspaceHeading })).toBeVisible();
  await expect(drawer(page)).toHaveCount(0);

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("the theme follows the system until one is chosen; the choice is kept and set before the page is drawn", async ({ page }) => {
  // On a page of the app: the home page is dark whatever is chosen (PF-54). A change of theme fades over, so the colour is waited for.
  const shows = (colour: string) => expect.poll(() => background(page)).toBe(colour);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/results", { waitUntil: "networkidle" });
  await shows(DARK);
  await page.emulateMedia({ colorScheme: "light" });
  await shows(LIGHT);

  // The button goes round: system, light, dark.
  await themeButton(page, UI.themeSystem).click();
  await themeButton(page, UI.themeLight).click();
  await expect(themeButton(page, UI.themeDark)).toBeVisible();
  await shows(DARK);

  // The attribute is there as soon as the head has run, before any of the app's own code: no flash of the other theme.
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      if (!document.body) return;
      (window as unknown as { themeAtFirstBody: string | null }).themeAtFirstBody = document.documentElement.getAttribute("data-theme");
      observer.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
  await page.reload({ waitUntil: "networkidle" });
  expect(await page.evaluate(() => (window as unknown as { themeAtFirstBody: string | null }).themeAtFirstBody)).toBe("dark");
  await expect(themeButton(page, UI.themeDark)).toBeVisible();

  // The same choice, as a list, in Settings.
  await page.goto("/settings", { waitUntil: "networkidle" });
  const choice = page.getByRole("combobox", { name: UI.themeLabel });
  await expect(choice).toHaveValue("dark");
  await goTo(page, UI.navPrivacy);
  await shows(DARK);
  await goTo(page, UI.navSettings);
  await choice.selectOption("system");
  await shows(LIGHT);
  expect(await page.evaluate((key) => localStorage.getItem(key), THEME_KEY)).toBeNull();
});

test("the font is Inter, from this site, at 14px", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  await page.goto("/results", { waitUntil: "networkidle" });
  const look = await page.evaluate(async () => {
    await document.fonts.ready;
    const style = getComputedStyle(document.body);
    return { family: style.fontFamily, size: style.fontSize, loaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family) };
  });
  expect(look.family).toMatch(/^["']?[^,]*Inter/);
  expect(look.size).toBe("14px");
  expect(look.loaded.some((family) => family.includes("Inter"))).toBe(true);
  expect(seen.outside, "no font from another host").toEqual([]);
});

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: each screen passes the accessibility scan, and is photographed`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const shot = (name: string, whole = true) => page.screenshot({ path: `e2e/screenshots/pf-8/${name}-${info.project.name}-${theme}.png`, fullPage: whole });

    await page.goto("/", { waitUntil: "networkidle" });
    await accessible(page);
    await shot("landing");

    await page.goto("/start?example=US", { waitUntil: "networkidle" });
    await accessible(page);
    await shot("find-leads", false);

    await confirmExample(page, "US");
    const rows = rowsOf(page, UI.listName);
    await expect(rows.first()).toBeVisible();
    await accessible(page);
    await shot("leads");

    const name = (await names(rows).first().textContent())!;
    await openLead(page, name);
    await panel(page).getByRole("button", { name: UI.draftEmail }).click();
    await expect(panel(page).getByRole("region", { name: `${UI.draftHeading} ${name}` })).toBeVisible();
    await accessible(page);
    await panel(page).evaluate((el) => el.scrollTo(0, 0));
    await shot("leads-panel", false);
    await closeLead(page);

    await goTo(page, UI.navSaved);
    await expect(rowsOf(page, UI.savedProfiles)).toHaveCount(1);
    await accessible(page);
    await shot("saved-lists");

    await goTo(page, UI.navSettings);
    await accessible(page);
    await shot("settings");

    await goTo(page, UI.navPrivacy);
    await accessible(page);
    await shot("privacy");

    await goTo(page, UI.navImport);
    await accessible(page);
  });
}
