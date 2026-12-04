import { expect, test, type Page } from "@playwright/test";
import { UI } from "../app/wording";
import { EXAMPLES } from "../lib/demo/examples";
import { THEME_KEY } from "../lib/theme";
import { accessible, apiRequests, watch } from "./helpers";

// The landing page, the top bar and the theme. Screenshots go to e2e/screenshots/pf-7n/ (not kept in git).

const PAGES = ["/", "/start", "/profile", "/import", "/workspace", "/privacy"];
const LIGHT = "rgb(246, 244, 238)";
const DARK = "rgb(17, 23, 21)";

const bar = (page: Page) => page.getByRole("navigation", { name: UI.navName });
const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test("the landing page: promise, three steps, honest note, and 'Try the demo' opens the tool with an example", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);

  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1, name: UI.landingPromise })).toBeVisible();
  await expect(page.getByRole("list", { name: UI.stepsHeading }).getByRole("heading", { level: 3 })).toHaveText([UI.stepDescribe, UI.stepCheck, UI.stepRank]);
  await expect(page.getByText(UI.landingNote)).toBeVisible();
  await accessible(page);

  await page.getByRole("link", { name: UI.tryDemo }).click();
  const example = EXAMPLES.find((e) => e.id === "T1")!;
  await expect(page.getByLabel(UI.descriptionLabel)).toHaveValue(example.description);
  await expect(page.getByText(UI.sourceExample)).toBeVisible();
  expect(asked, "opening an example sends nothing").toEqual([]);
  await page.getByRole("button", { name: UI.confirm }).click();
  await expect(page.getByRole("list", { name: UI.listName }).locator(":scope > li").first()).toBeVisible();

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("an example that does not exist in the address changes nothing", async ({ page }) => {
  await page.goto("/profile?example=T99", { waitUntil: "networkidle" });
  await expect(page.getByLabel(UI.descriptionLabel)).toHaveValue("");
  await expect(page.getByRole("button", { name: UI.confirm })).toHaveCount(0);
});

test("every page has the top bar, in one row, with the three places and the theme", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path, { waitUntil: "networkidle" });
    const parts = [bar(page).getByRole("link", { name: UI.brand, exact: true })];
    for (const name of [UI.navStart, UI.navWorkspace, UI.navPrivacy]) parts.push(bar(page).getByRole("link", { name, exact: true }));
    const boxes = await Promise.all([...parts, bar(page).getByRole("combobox", { name: UI.themeLabel })].map((part) => part.boundingBox()));
    const middles = boxes.map((box) => box!.y + box!.height / 2);
    expect(Math.max(...middles) - Math.min(...middles), `${path}: one row`).toBeLessThan(4);
    for (const box of boxes) expect(box!.x + box!.width, `${path}: nothing off the screen`).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
  await bar(page).getByRole("link", { name: UI.navStart, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: UI.title })).toBeVisible();
});

test("the theme follows the system until one is chosen; the choice is kept and set before the page is drawn", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/", { waitUntil: "networkidle" });
  expect(await background(page)).toBe(DARK);
  await page.emulateMedia({ colorScheme: "light" });
  expect(await background(page)).toBe(LIGHT);

  const choice = bar(page).getByRole("combobox", { name: UI.themeLabel });
  await expect(choice).toHaveValue("system");
  await choice.selectOption("dark");
  expect(await background(page)).toBe(DARK);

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
  await expect(choice).toHaveValue("dark");

  await bar(page).getByRole("link", { name: UI.navPrivacy, exact: true }).click();
  await expect(bar(page).getByRole("combobox", { name: UI.themeLabel })).toHaveValue("dark");
  expect(await background(page)).toBe(DARK);

  await bar(page).getByRole("combobox", { name: UI.themeLabel }).selectOption("system");
  expect(await background(page)).toBe(LIGHT);
  expect(await page.evaluate((key) => localStorage.getItem(key), THEME_KEY)).toBeNull();
});

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: each screen passes the accessibility scan, and is photographed`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const shot = (name: string) => page.screenshot({ path: `e2e/screenshots/pf-7n/${name}-${info.project.name}-${theme}.png`, fullPage: true });

    await page.goto("/", { waitUntil: "networkidle" });
    await accessible(page);
    await shot("landing");

    await page.goto("/profile?example=T2", { waitUntil: "networkidle" });
    await accessible(page);
    await shot("profile");

    await page.getByRole("button", { name: UI.confirm }).click();
    const cards = page.getByRole("list", { name: UI.listName }).locator(":scope > li");
    await expect(cards.first()).toBeVisible();
    await accessible(page);
    await shot("results");

    await cards.first().getByRole("checkbox").check();
    await cards.first().getByRole("button", { name: UI.draftEmail }).click();
    await expect(cards.first().getByRole("region")).toBeVisible();
    await accessible(page);
    await cards.first().screenshot({ path: `e2e/screenshots/pf-7n/draft-${info.project.name}-${theme}.png` });

    await bar(page).getByRole("link", { name: UI.navWorkspace, exact: true }).click();
    await page.getByRole("button", { name: new RegExp(`^${UI.openProfile}: `) }).click();
    await expect(page.getByRole("list", { name: UI.savedListName })).toBeVisible();
    await accessible(page);
    await shot("workspace");

    await page.goto("/privacy", { waitUntil: "networkidle" });
    await accessible(page);
    await shot("privacy");

    await page.goto("/start", { waitUntil: "networkidle" });
    await accessible(page);
    await page.goto("/import", { waitUntil: "networkidle" });
    await accessible(page);
  });
}
