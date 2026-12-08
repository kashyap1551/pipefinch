import { existsSync, readFileSync } from "node:fs";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { PRIVACY } from "../app/privacy/text";
import { UI } from "../app/wording";
import { goTo, names, openLead, rowsOf, sidebar } from "./helpers";

// PF-51: no panel around the pages, the tab icon, "Strong" for a high fit on every screen, and pictures of Leads, Profile and
// Settings in screenshots/pf-51/. A picture is taken only where none is there yet (`--update-snapshots=all` takes them again).
// Every person in them is invented.

const SCREENS = ["/results", "/start","/workspace", "/outreach", "/import", "/settings", "/privacy", "/plans"];

/** What stands between the page's content and the window: every box around <main>, and the top bar. */
const around = (page: Page) =>
  page.evaluate(() => {
    const look = (el: Element) => {
      const s = getComputedStyle(el);
      return {
        background: s.backgroundColor,
        edges: [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].join(" "),
        shadow: s.boxShadow,
      };
    };
    const boxes = [];
    for (let el = document.querySelector("main")!.parentElement; el && el !== document.body; el = el.parentElement) boxes.push(look(el));
    return { canvas: getComputedStyle(document.body).backgroundColor, boxes, main: look(document.querySelector("main")!), bar: look(document.querySelector("main")!.parentElement!.querySelector(":scope > header")!) };
  });

const CLEAR = "rgba(0, 0, 0, 0)";
const BAR = { light: "rgb(255, 255, 255)", dark: "rgb(12, 20, 48)" };
const NO_EDGES = "0px 0px 0px 0px";

for (const theme of ["light", "dark"] as const) {
  test(`${theme}, on a computer: no panel; the content stands on the canvas, spaced as in the approved picture`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "the phone has its own rule below");
    await page.emulateMedia({ colorScheme: theme });
    for (const path of SCREENS) {
      await page.goto(path, { waitUntil: "networkidle" });
      const seen = await around(page);
      expect(seen.boxes.length, path).toBeGreaterThan(0);
      for (const box of [...seen.boxes, seen.main]) expect(box, path).toEqual({ background: CLEAR, edges: NO_EDGES, shadow: "none" });
      // PF-54: the top bar is a panel inside a bare strip that stays on the window when the page is scrolled. PF-55: a white pill
      // (in dark, a card's navy), solid, so that nothing shows through it.
      expect(seen.bar, path).toEqual({ background: CLEAR, edges: NO_EDGES, shadow: "none" });
      const pill = await page.locator(".topbar-panel").evaluate((el) => ({ background: getComputedStyle(el).backgroundColor, edge: getComputedStyle(el).borderTopWidth }));
      expect(pill, path).toEqual({ background: BAR[theme], edge: "1px" });
      // The content starts under the title, on the narrow pages too, also in a window wider than a page's column.
      for (const wide of [1280, 1800]) {
        await page.setViewportSize({ width: wide, height: 800 });
        const [main, bar] = [(await page.locator("main").boundingBox())!, (await page.locator("header:has(h1)").boundingBox())!];
        expect(main.x, `${path} at ${wide}: under the title`).toBe(bar.x);
      }
      await page.setViewportSize({ width: 1280, height: 800 });
    }

    // docs/design/kit.css, k-main: 18px at the top, 28px at the right, 32px at the bottom, 12px right of the sidebar.
    await page.goto("/results", { waitUntil: "networkidle" });
    const nav = (await sidebar(page).locator("..").boundingBox())!;
    const main = (await page.locator("main").boundingBox())!;
    const title = (await page.getByRole("heading", { level: 1, name: UI.leadsHeading }).locator("..").boundingBox())!;
    const button = (await page.getByRole("button", { name: /theme/i }).boundingBox())!;
    // The page's own right edge, not the window's: where scroll bars take room (Linux, Windows), the app keeps that room free
    // beside the page (app/globals.css, scrollbar-gutter).
    const width = await page.evaluate(() => document.body.getBoundingClientRect().right);
    expect(main.x - (nav.x + nav.width), "left of the content").toBe(12);
    expect(title.x - (nav.x + nav.width), "left of the top bar").toBe(12);
    expect(width - (main.x + main.width), "right of the content").toBe(28);
    // Since PF-54 the 28px are to the top bar's panel; its button stands 9px inside it.
    const panel = (await page.locator(".topbar-panel").boundingBox())!;
    expect(width - (panel.x + panel.width), "right of the top bar").toBe(28);
    expect(panel.x + panel.width - (button.x + button.width), "the button inside the panel").toBe(9);
    expect(button.y, "above the top bar").toBe(18);
    const below = await page.locator("main").evaluate((el) => {
      const column = getComputedStyle(el.parentElement!);
      return column.paddingBottom;
    });
    expect(below, "under the content").toBe("32px");

    // Scrolled, the top bar is still there and nothing shows through above it.
    await page.setViewportSize({ width: 1280, height: 400 });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const stuck = (await page.locator(".topbar-panel").boundingBox())!;
    expect(stuck.y, "the bar sticks to the window's top").toBe(0);
  });
}

// PF-52: the phone stands on the canvas too. Before, it had a white ground of its own.
test("on a phone the page stands on the canvas too, edge to edge, with the line under the top bar", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "a wide screen is checked above");
  await page.goto("/results", { waitUntil: "networkidle" });
  const seen = await around(page);
  for (const box of [...seen.boxes, seen.main]) expect(box).toEqual({ background: CLEAR, edges: NO_EDGES, shadow: "none" });
  // PF-55: the phone's bar is solid white too, edge to edge, with its line.
  expect(seen.bar).toEqual({ background: BAR.light, edges: "0px 0px 1px 0px", shadow: "none" });
  const main = (await page.locator("main").boundingBox())!;
  expect([main.x, main.width]).toEqual([0, 390]);
});

test("the tab shows Pipefinch's own mark, and a phone's home screen has a picture of it", async ({ page, request }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const icons = page.locator('head link[rel="icon"]');
  await expect(icons).toHaveCount(1);
  await expect(icons).toHaveAttribute("type", "image/svg+xml");
  const svg = await request.get((await icons.getAttribute("href"))!);
  expect(svg.status()).toBe(200);
  expect(await svg.text()).toBe(readFileSync("app/icon.svg", "utf8"));

  const apple = page.locator('head link[rel="apple-touch-icon"]');
  await expect(apple).toHaveAttribute("sizes", "180x180");
  const png = await request.get((await apple.getAttribute("href"))!);
  expect([png.status(), png.headers()["content-type"]]).toEqual([200, "image/png"]);
});

/** Everything a visitor reads or hears on the page as it stands: its text, hidden choices of a list, and the spoken names. */
const everyWord = (page: Page) =>
  page.evaluate(() => {
    const spoken = [...document.querySelectorAll("[aria-label], [alt], [title]")].flatMap((el) => ["aria-label", "alt", "title"].map((a) => el.getAttribute(a) ?? ""));
    const choices = [...document.querySelectorAll("option")].map((o) => o.textContent ?? "");
    return [document.title, document.body.innerText, ...choices, ...spoken].join("\n");
  });

test('a high fit is "Strong" on every screen that names it, and "High" is on none', async ({ page }) => {
  const read = async (where: string) => expect(await everyWord(page), where).not.toMatch(/\bHigh\b|\bhigh fit/);

  await page.goto("/results", { waitUntil: "networkidle" });
  const rows = rowsOf(page, UI.listName);
  await expect(rows.first().getByText("Strong", { exact: true })).toBeVisible();
  await expect(page.getByLabel(UI.filterFit).locator("option")).toHaveText([UI.filterAll, "Strong", "Medium", "Low"]);
  await page.getByText(UI.ruleHeading, { exact: true }).click();
  await expect(page.getByText("Strong: every point is met.")).toBeVisible();
  await read("the Leads page");

  const open = await openLead(page, (await names(rows).first().innerText()).trim());
  await expect(open.getByText("Strong fit", { exact: true })).toBeVisible();
  await read("a lead's panel");
  await open.getByRole("button", { name: UI.addToOutreach }).click();
  await open.getByRole("button", { name: UI.closePanel }).click();

  await goTo(page, UI.navOutreach);
  await read("the outreach board");
  await goTo(page, UI.navSaved);
  await read("saved lists");
  await goTo(page, UI.navPrivacy);
  await expect(page.getByRole("heading", { level: 1, name: PRIVACY.heading })).toBeVisible();
  await read("privacy");
  await page.goto("/", { waitUntil: "networkidle" });
  await read("the first page");
});

// The PNG for a phone's home screen is drawn from app/icon.svg. The tile fills the whole square: the phone rounds its corners itself.
test("the apple icon is drawn from the tab icon", async ({ page }, info) => {
  const file = "app/apple-icon.png";
  test.skip(info.project.name !== "desktop", "one project draws it");
  test.skip(info.config.updateSnapshots !== "all" && existsSync(file), "it is there");
  await page.setViewportSize({ width: 180, height: 180 });
  const svg = readFileSync("app/icon.svg", "utf8").replace(/ rx="[^"]*"/, "").replace("<svg ", '<svg width="180" height="180" ');
  await page.setContent(`<style>body{margin:0}svg{display:block}</style>${svg}`);
  await page.screenshot({ path: file });
});

async function picture(page: Page, info: TestInfo, name: string, theme: string) {
  const path = `screenshots/pf-51/${name}-${info.project.name}-${theme}.png`;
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
  test(`pictures of Leads, Profile and Settings, ${theme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });

    await page.goto("/results", { waitUntil: "networkidle" });
    await picture(page, info, "leads", theme);

    await page.goto("/start", { waitUntil: "networkidle" });
    await page.getByLabel(UI.exampleLabel).selectOption("US");
    await expect(page.getByRole("heading", { name: UI.proposalHeading })).toBeVisible();
    await picture(page, info, "profile", theme);

    await page.goto("/settings", { waitUntil: "networkidle" });
    await picture(page, info, "settings", theme);
  });
}
