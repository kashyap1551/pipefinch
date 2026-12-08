import { existsSync } from "node:fs";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { fill } from "../app/fill";
import { UI } from "../app/wording";
import { ALL_EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { rankLeads } from "../lib/ranking/rank";
import { E2E_ACCESS_CODE } from "../playwright.config";
import { accessible, openLead, names, ownerSummary, rowsOf, watch } from "./helpers";

// PF-54: depth, glow and glass (docs/design/new-direction/). The website is dark and moves once on load; the app is calmer and
// follows the visitor's setting. Motion stops for a visitor who asks for less. Pictures go to screenshots/pf-54/; one is taken only
// where none is there yet (`--update-snapshots=all` takes them again). Every person here is invented.

const SITE = "rgb(4, 6, 12)";
const onPhone = (info: TestInfo) => info.project.name === "phone";

/** The animations the page is running, by name. */
const running = (page: Page) =>
  page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => (a as CSSAnimation).animationName ?? "a transition"));

/** How many surfaces on show blur what is behind them. */
const blurred = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll("*")].filter((el) => getComputedStyle(el).backdropFilter !== "none" && el.checkVisibility()).length);

for (const theme of ["light", "dark"] as const) {
  test(`${theme} setting: the home page is dark all the same, with its glass navigation, ribbons and framed picture`, async ({ page, baseURL }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("body")).toHaveCSS("background-color", SITE);
    // A choice of theme would change nothing here, so there is none to make.
    await expect(page.getByRole("button", { name: /theme/i })).toHaveCount(0);
    await expect(page.locator("svg.ribbons")).toHaveCount(1);
    // The ribbons are in sight beside the headline, on a phone too.
    const visible = await page.locator("svg.ribbons path.flow").first().evaluate((path: SVGPathElement) => {
      const at = path.getPointAtLength(path.getTotalLength() / 2).matrixTransform(path.getScreenCTM()!);
      return at.x >= 0 && at.x <= innerWidth && at.y >= 0;
    });
    expect(visible, "the middle of the left ribbon is on screen").toBe(true);
    await expect(page.locator("svg.ribbons")).toHaveAttribute("aria-hidden", "true");
    expect(await page.locator("svg.ribbons image").count(), "drawn, not loaded").toBe(0);
    await expect(page.locator(".site-nav")).toHaveCSS("border-top-left-radius", /px$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("background-image", /linear-gradient/);
    await expect(page.locator(".site-frame")).not.toHaveCSS("transform", "none");
    // Two floating cards beside the picture on a computer; a phone has no room for them.
    const cards = page.locator(".site-float");
    await expect(cards).toHaveCount(2);
    for (const card of await cards.all()) await expect(card).toBeVisible({ visible: !onPhone(info) });
    await accessible(page);
    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems, "console errors and page errors").toEqual([]);
  });

  test(`${theme}: the app has a glass sidebar and top bar, a gradient number card and a rail on each lead`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/results", { waitUntil: "networkidle" });
    if (!onPhone(info)) {
      await expect(page.locator(".app-side .side-panel")).toHaveCSS("border-top-left-radius", "22px");
      await expect(page.locator(".topbar-panel")).toHaveCSS("border-top-left-radius", "18px");
    }
    const hero = page.locator("main .card-accent").filter({ visible: true });
    await expect(hero).toHaveCSS("background-image", /linear-gradient/);
    await expect(hero).toHaveCSS("color", "rgb(255, 255, 255)");
    const rail = await rowsOf(page, UI.listName)
      .first()
      .locator("td")
      .first()
      .evaluate((cell) => {
        const before = getComputedStyle(cell, "::before");
        return { width: before.width, colour: before.backgroundColor };
      });
    expect(rail).toEqual({ width: "3px", colour: theme === "light" ? "rgb(37, 99, 235)" : "rgb(122, 162, 255)" });
    // Each row is its own rounded surface: 4px of the card show between two of them.
    const rows = rowsOf(page, UI.listName);
    const [first, second] = [(await rows.nth(0).boundingBox())!, (await rows.nth(1).boundingBox())!];
    expect(second.y - (first.y + first.height), "between two rows").toBe(4);
    await expect(rows.first().locator("td").first()).toHaveCSS("border-top-left-radius", "14px");
    // The last cell in sight (a phone hides the cells after the name's) ends the row, rounded.
    const end = rows.first().locator("td").filter({ visible: true }).last();
    await expect(end).toHaveCSS("border-top-right-radius", "14px");
    await expect(end).toHaveCSS("border-right-width", "1px");
    const cell = (await end.boundingBox())!;
    expect(Math.abs(cell.x + cell.width - (first.x + first.width)), "at the row's right end").toBeLessThanOrEqual(1);
  });
}

test("a card lifts under the pointer and a lead's row moves a little; a card with fields in it stays still", async ({ page }, info) => {
  test.skip(onPhone(info), "a phone has no pointer to hover with");
  await page.goto("/results", { waitUntil: "networkidle" });
  const card = page.locator("main .card-accent").filter({ visible: true });
  await card.hover();
  await expect(card).toHaveCSS("translate", "0px -2px");
  const row = rowsOf(page, UI.listName).first();
  await row.hover();
  await expect(row).toHaveCSS("translate", "2px");
  // Nothing scrolls sideways because of it.
  expect(await page.locator(".table-inset").evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);

  await page.goto("/start?example=US", { waitUntil: "networkidle" });
  const form = page.locator("main .card:has(input)").first();
  await form.hover();
  await expect(form).toHaveCSS("translate", "none");
});

test("without a request for less motion, the home page has its one load sequence, then the ribbons flow and the glow drifts", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("svg.ribbons")).toBeAttached();
  const sequence = await page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => (a as CSSAnimation).animationName === "site-rise")
      .map((a) => a.effect!.getTiming().delay)
      .sort((x, y) => Number(x) - Number(y)),
  );
  expect(sequence, "text rises, one part after the other").toEqual([0, 120, 240, 380]);
  const all = await running(page);
  expect(all).toContain("site-flow");
  expect(all).toContain("site-drift");
});

test("with a request for less motion, nothing moves anywhere", async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/", "/results", "/start", "/settings"]) {
    await page.goto(path);
    await expect(page.locator("main")).toBeAttached();
    expect(await running(page), path).toEqual([]);
  }
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("opacity", "1");
  await page.goto("/results", { waitUntil: "networkidle" });
  const card = page.locator("main .card-accent").filter({ visible: true });
  await expect(card).toHaveCSS("transition-duration", "0s");
  await expect(page.locator("body")).toHaveCSS("transition-duration", "0s");
  if (!onPhone(info)) {
    await card.hover();
    expect(await running(page), "hovering").toEqual([]);
  }
});

test("no screen blurs more than two surfaces at once", async ({ page }, info) => {
  await page.goto("/", { waitUntil: "networkidle" });
  expect(await blurred(page), "the home page").toBe(1);
  // On a computer the sidebar and the top bar; on a phone the top bar alone.
  const wanted = onPhone(info) ? 1 : 2;
  for (const path of ["/results", "/start", "/workspace", "/outreach", "/import", "/settings", "/privacy", "/plans"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    expect(await blurred(page), path).toBe(wanted);
  }
  await page.goto("/results", { waitUntil: "networkidle" });
  await openLead(page, (await names(rowsOf(page, UI.listName)).first().innerText()).trim());
  expect(await blurred(page), "a lead's panel adds none").toBeLessThanOrEqual(2);
  if (onPhone(info)) {
    await page.goto("/results", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: UI.openMenu }).click();
    expect(await blurred(page), "the menu adds none").toBeLessThanOrEqual(2);
  }
});

// The pictures.

/** Five invented leads in the shape of a live answer, as in e2e/pf53.e2e.ts. No provider is reached. */
const stubLiveSearch = (page: Page) =>
  page.route("**/api/search", (route) => {
    const body = route.request().postDataJSON() as { icp: Parameters<typeof rankLeads>[1] };
    const leads = ALL_EXAMPLE_LEADS.map((lead) => ({ ...lead, source: "pdl" as const }));
    return route.fulfill({ json: { ok: true, mode: "live", total: 120, realLeadsLeft: 61, ranked: rankLeads(leads, body.icp).ranked.slice(0, 5), excluded: [] } });
  });

async function picture(page: Page, info: TestInfo, name: string, theme: string, whole = false) {
  const path = `screenshots/pf-54/${name}-${info.project.name}-${theme}.png`;
  if (info.config.updateSnapshots !== "all" && existsSync(path)) return;
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(0, 0);
  // "disabled" runs the load sequence to its end and stops what repeats.
  await page.screenshot({ path, animations: "disabled", fullPage: whole });
}

for (const theme of ["light", "dark"] as const) {
  test(`pictures of the new direction, ${theme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });

    await page.goto("/", { waitUntil: "networkidle" });
    await picture(page, info, "home", theme, true);

    await page.goto("/results", { waitUntil: "networkidle" });
    await picture(page, info, "leads-example", theme);

    await page.goto("/start", { waitUntil: "networkidle" });
    await page.getByLabel(UI.exampleLabel).selectOption("US");
    await expect(page.getByRole("heading", { name: UI.proposalHeading })).toBeVisible();
    await picture(page, info, "find-leads", theme);

    await stubLiveSearch(page);
    await ownerSummary(page).click();
    await page.getByLabel(UI.ownerLabel, { exact: true }).fill(E2E_ACCESS_CODE);
    await page.getByLabel(UI.ownerSize).selectOption("5");
    await page.getByRole("button", { name: UI.confirm }).click();
    await page.waitForURL("**/results");
    await expect(page.getByText(fill(UI.leadsLeft, { n: 61 }), { exact: true })).toBeVisible();
    await picture(page, info, "leads-searched", theme);

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByText(UI.lastSearchKept)).toBeVisible();
    await picture(page, info, "leads-reloaded", theme);
  });
}
