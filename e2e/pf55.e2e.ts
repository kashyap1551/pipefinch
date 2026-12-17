import { existsSync } from "node:fs";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { exampleRanking } from "../app/exampleRanking";
import { fill } from "../app/fill";
import { homePeople, initials } from "../app/home/people";
import { UI } from "../app/wording";
import { ALL_EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { FIT_NAMES } from "../lib/ranking/fitNames";
import { rankLeads } from "../lib/ranking/rank";
import { E2E_ACCESS_CODE } from "../playwright.config";
import { accessible, ownerSummary, settled, watch } from "./helpers";

// PF-55: Pipefinch's own look, "Signal" (docs/design/own-look/). A navy hero with rings and two people on them, the app in a laptop,
// a light body; in the app a navy sidebar, a pale canvas with blue-tinted shadows, a blue number card and pill buttons. Motion stops
// for a visitor who asks for less. Pictures go to screenshots/pf-55/; one is taken only where none is there yet
// (`--update-snapshots=all` takes them again). Every person here is invented.

const THEMES = ["light", "dark"] as const;
const BODY = { light: "rgb(244, 247, 255)", dark: "rgb(6, 11, 28)" };
const CANVAS = { light: "rgb(243, 246, 253)", dark: "rgb(6, 11, 28)" };
const CARD = { light: "rgb(255, 255, 255)", dark: "rgb(12, 20, 48)" };
/** The navy glow, which the sidebar, the hero and the band share. */
const GLOW = /rgb\(42, 84, 214\)/;
const WHITE = "rgb(255, 255, 255)";
const PILL = /^(9999px|3\.\d+e\+07px)$/;

const onPhone = (info: TestInfo) => info.project.name === "phone";
const people = homePeople(exampleRanking().ranked);

/** The animations the page is running, by name. */
const running = (page: Page) =>
  page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => (a as CSSAnimation).animationName ?? "a transition"));

/** How many surfaces on show blur what is behind them. */
const blurred = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll("*")].filter((el) => getComputedStyle(el).backdropFilter !== "none" && el.checkVisibility()).length);

const box = async (target: Locator) => (await target.boundingBox())!;
const overlap = (a: Awaited<ReturnType<typeof box>>, b: Awaited<ReturnType<typeof box>>) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const theme of THEMES) {
  test(`${theme}: the home page opens on navy with rings, three faces in the headline and two people from the list`, async ({ page, baseURL }) => {
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();
    await page.goto("/", { waitUntil: "networkidle" });
    await settled(page);
    await expect(page.locator("body")).toHaveCSS("background-color", BODY[theme]);
    const hero = page.locator(".home-hero");
    await expect(hero).toHaveCSS("background-image", GLOW);
    await expect(hero).toHaveCSS("color", WHITE);
    await expect(hero.locator("svg.home-rings")).toHaveAttribute("aria-hidden", "true");
    expect(await hero.locator("svg.home-rings circle").count(), "rings and their points").toBeGreaterThanOrEqual(7);
    expect(await page.locator("svg.ribbons").count(), "PF-54's ribbons are gone").toBe(0);

    const heading = page.getByRole("heading", { level: 1, name: UI.landingPromise });
    await expect(heading).toBeVisible();
    await expect(heading.locator(".home-faces")).toHaveAttribute("aria-hidden", "true");
    await expect(heading.locator("[data-face]")).toHaveText(people.faces.map((r) => initials(r.lead.person.fullName)));

    // Every word of a chip is a lead's.
    const chips = hero.locator("[data-chip]");
    await expect(chips).toHaveCount(people.chips.length);
    for (const [i, { lead, fit }] of people.chips.entries()) {
      await expect(chips.nth(i)).toBeVisible();
      await expect(chips.nth(i).locator(":scope > span")).toHaveText([initials(lead.person.fullName), new RegExp(`^${lead.person.fullName}\\s*${lead.person.jobTitle}$`), FIT_NAMES[fit]]);
    }
    // They stand clear of the words, the buttons and the picture, and inside the window.
    const clear = [heading, page.getByText(UI.landingLine), page.getByRole("link", { name: UI.tryDemo }), page.getByRole("link", { name: UI.viewGitHub }), page.getByText(UI.landingNote), page.locator(".home-bezel")];
    // At the project's own size, and on a computer at the narrowest window with chips at the sides, a wide one and a tablet's.
    const own = page.viewportSize()!;
    const widths = own.width > 400 ? [own.width, 1152, 1600, 800] : [own.width];
    for (const width of widths) {
      await page.setViewportSize({ width, height: own.height });
      for (const [i, chip] of (await chips.all()).entries()) {
        const at = await box(chip);
        expect(at.x, `${width}px: chip ${i}, inside the window`).toBeGreaterThanOrEqual(0);
        expect(at.x + at.width, `${width}px: chip ${i}, inside the window`).toBeLessThanOrEqual(width);
        for (const [n, thing] of clear.entries()) expect(overlap(at, await box(thing)), `${width}px: chip ${i} covers thing ${n}`).toBe(false);
      }
    }
    await page.setViewportSize(own);
    await accessible(page);
    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems, "console errors and page errors").toEqual([]);
  });

  test(`${theme}: below the hero, the app in a laptop, the steps on a timeline, the lead cards, the band and a last button`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/", { waitUntil: "networkidle" });
    await settled(page);

    // The picture rises from the navy into the body: it starts inside the hero and ends below it.
    const [hero, screen] = [await box(page.locator(".home-hero")), await box(page.locator(".home-bezel"))];
    expect(screen.y).toBeLessThan(hero.y + hero.height);
    expect(screen.y + screen.height).toBeGreaterThan(hero.y + hero.height);
    await expect(page.locator(".home-base")).toBeVisible({ visible: !onPhone(info) });

    const steps = page.getByRole("list", { name: UI.stepsHeading }).getByRole("listitem");
    await expect(steps.locator(".home-node")).toHaveText(["1", "2", "3"]);
    const nodes = await Promise.all((await steps.locator(".home-node").all()).map(box));
    if (onPhone(info)) expect(new Set(nodes.map((n) => n.x)).size, "one under the other").toBe(1);
    else expect(new Set(nodes.map((n) => n.y)).size, "side by side").toBe(1);
    // The line joins each circle to the next; there is none after the last.
    const lines = await steps.evaluateAll((items) => items.map((li) => getComputedStyle(li, "::before").content));
    expect(lines).toEqual(['""', '""', "none"]);

    const cards = page.locator("[data-lead-card]");
    await expect(cards).toHaveCount(people.cards.length);
    for (const [i, { item }] of people.cards.entries()) {
      await expect(cards.nth(i)).toContainText(item.lead.person.fullName);
      await expect(cards.nth(i).locator(".badge")).toHaveText(FIT_NAMES[item.fit]);
      await expect(cards.nth(i)).toHaveCSS("background-color", CARD[theme]);
    }

    await expect(page.locator(".home-band")).toHaveCSS("background-image", GLOW);
    await expect(page.locator(".home-band p")).toHaveCount(3);

    // PF-98: "Find leads" is also the second button at the top; the last one is the closing button.
    const last = page.getByRole("main").getByRole("link", { name: UI.navFind, exact: true }).last();
    await expect(last).toHaveCSS("border-top-left-radius", PILL);
    await expect(last).toHaveAttribute("href", "/start");
  });

  test(`${theme}: the app has a navy sidebar, a pale canvas, tinted shadows, a blue number card and pills`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/results", { waitUntil: "networkidle" });
    await expect(page.locator("body")).toHaveCSS("background-color", CANVAS[theme]);
    if (onPhone(info)) await page.getByRole("button", { name: UI.openMenu }).click();
    const panel = onPhone(info) ? page.getByRole("dialog", { name: UI.menuName }) : page.locator(".app-side .side-panel");
    await expect(panel).toHaveCSS("background-image", GLOW);
    await expect(panel.getByRole("link", { name: UI.navLeads, exact: true })).toHaveCSS("color", WHITE);
    await expect(panel.getByRole("link", { name: UI.navLeads, exact: true })).toHaveCSS("background-color", "rgba(255, 255, 255, 0.14)");
    await expect(panel.getByRole("link", { name: UI.navSaved, exact: true })).toHaveCSS("color", "rgba(255, 255, 255, 0.84)");
    // On the navy the focus ring is white, or it could not be seen.
    await panel.getByRole("link", { name: UI.navSaved, exact: true }).focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(panel.getByRole("link", { name: UI.navSaved, exact: true })).toHaveCSS("outline-color", WHITE);
    if (onPhone(info)) await page.keyboard.press("Escape");

    const hero = page.locator("main .card-accent").filter({ visible: true });
    await expect(hero).toHaveCSS("background-image", /repeating-radial-gradient.*linear-gradient/);
    await expect(hero).toHaveCSS("color", WHITE);
    const list = page.getByRole("region", { name: UI.listName, exact: true });
    await expect(list).toHaveCSS("background-color", CARD[theme]);
    await expect(list).toHaveCSS("border-top-left-radius", "18px");
    if (theme === "light") await expect(list).toHaveCSS("box-shadow", /rgba\(37, 99, 235, 0\.4\)/);
    if (!onPhone(info)) await expect(page.locator(".topbar-panel")).toHaveCSS("border-top-left-radius", PILL);
    await expect(page.getByRole("button", { name: /theme/i })).toHaveCSS("border-top-left-radius", PILL);
    await expect(page.getByRole("banner").locator("summary").getByText(UI.exportTop)).toHaveCSS("border-top-left-radius", PILL);

    // The search field is a pill too.
    await page.goto("/start?example=US", { waitUntil: "networkidle" });
    await expect(page.getByRole("combobox", { name: UI.addIndustry, exact: true })).toHaveCSS("border-top-left-radius", PILL);
    await expect(page.getByRole("button", { name: UI.confirm })).toHaveCSS("border-top-left-radius", PILL);
    await accessible(page);
  });
}

test("a card lifts under the pointer; a card with fields in it stays still", async ({ page }, info) => {
  test.skip(onPhone(info), "a phone has no pointer to hover with");
  await page.goto("/results", { waitUntil: "networkidle" });
  const card = page.locator("main .card-accent").filter({ visible: true });
  await card.hover();
  await expect(card).toHaveCSS("translate", "0px -2px");

  await page.goto("/start?example=US", { waitUntil: "networkidle" });
  const form = page.locator("main .card:has(input)").first();
  await form.hover();
  await expect(form).toHaveCSS("translate", "none");
});

test("without a request for less motion, the home page has its one load sequence, the rings pulse and the chips float", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("svg.home-rings")).toBeAttached();
  const sequence = await page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => (a as CSSAnimation).animationName === "signal-in")
      .map((a) => a.effect!.getTiming().delay)
      .sort((x, y) => Number(x) - Number(y)),
  );
  expect(sequence, "the parts rise one after the other").toEqual([0, 120, 240, 380]);
  const all = await running(page);
  expect(all).toContain("signal-pulse");
  expect(all.filter((name) => name === "signal-float")).toHaveLength(2);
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

test("no screen blurs more than two surfaces at once", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  expect(await blurred(page), "the home page: its two chips").toBe(2);
  for (const path of ["/results", "/start", "/workspace", "/outreach", "/import", "/settings", "/privacy", "/plans"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    expect(await blurred(page), path).toBe(0);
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
  const path = `screenshots/pf-55/${name}-${info.project.name}-${theme}.png`;
  if (info.config.updateSnapshots !== "all" && existsSync(path)) return;
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(0, 0);
  // "disabled" runs the load sequence to its end and stops what repeats.
  await page.screenshot({ path, animations: "disabled", fullPage: whole });
}

for (const theme of THEMES) {
  test(`pictures of Signal, ${theme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });

    await page.goto("/", { waitUntil: "networkidle" });
    await picture(page, info, "home", theme, true);

    await page.goto("/results", { waitUntil: "networkidle" });
    await picture(page, info, "leads-example", theme);
    if (onPhone(info)) {
      await page.getByRole("button", { name: UI.openMenu }).click();
      await picture(page, info, "menu", theme);
      await page.keyboard.press("Escape");
    }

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
