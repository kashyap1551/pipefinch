import { expect, test, type Locator, type Page } from "@playwright/test";
import { fill } from "../app/fill";
import { UI } from "../app/wording";
import { accessible, bulkBar, confirmExample, expectRing, focused, names, panel, rowsOf, sidebar, tick } from "./helpers";

// PF-56: the app by keyboard alone. Every thing that Tab reaches shows its focus ring (3 to 1 against what is next to it), Tab
// reaches everything and is never stuck, a panel keeps the keyboard and gives it back, and a button that goes away does not take
// the user's place with it. Every person here is invented.

test.use({ contextOptions: { reducedMotion: "reduce" } });

/** Presses Tab until the thing has the keyboard, and checks that it shows. */
async function tabTo(page: Page, thing: Locator, key: "Tab" | "Shift+Tab" = "Tab") {
  await expect(thing).toBeVisible();
  for (let press = 0; press < 150; press++) {
    await page.keyboard.press(key);
    if (await thing.evaluate((el) => el === document.activeElement)) return expectRing(page);
  }
  throw new Error(`Tab never reached ${thing}; the keyboard is on ${await focused(page)}`);
}

/** To a screen by the sidebar, which on a phone is behind the menu button. */
async function go(page: Page, place: string) {
  const menu = page.getByRole("button", { name: UI.openMenu });
  if (await menu.isVisible()) {
    await tabTo(page, menu);
    await page.keyboard.press("Enter");
  }
  await tabTo(page, sidebar(page).getByRole("link", { name: place, exact: true }));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: place, exact: true })).toBeVisible();
}

/** Tab and Shift+Tab never leave the open panel for the page behind it (the browser's own bar may come in between). */
async function keepsKeyboard(page: Page, dialog: Locator) {
  for (const key of ["Tab", "Shift+Tab"] as const) {
    for (let press = 0; press < 25; press++) {
      await page.keyboard.press(key);
      expect(await dialog.evaluate((el) => el.contains(document.activeElement) || document.activeElement === document.body), `${key}: the keyboard is on ${await focused(page)}`).toBe(true);
      if (await dialog.evaluate((el) => el.contains(document.activeElement))) await expectRing(page);
    }
  }
}

/** On a new list's page the keyboard is on its heading (PF-58): the reader starts at the top of what is new. */
async function onHeading(page: Page) {
  await expect(page.getByRole("heading", { level: 1, name: UI.leadsHeading, exact: true })).toBeFocused();
  await expectRing(page);
}

/** Goes round the page with Tab: each stop shows its ring, the round ends, and nothing on show was left out. */
async function walk(page: Page) {
  let stops = 0;
  for (;;) {
    await page.keyboard.press("Tab");
    const fresh = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body || el.dataset.stop !== undefined) return false;
      el.dataset.stop = "";
      return true;
    });
    if (!fresh) break;
    await expectRing(page);
    expect(++stops, "the round ends").toBeLessThan(150);
  }
  const missed = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, summary, [tabindex]")]
      // A group of radio buttons is one stop; the arrows go through it.
      .filter((el) => !el.matches(':disabled, [tabindex="-1"], input[type="hidden"], input[type="radio"]') && el.checkVisibility({ visibilityProperty: true }) && !el.closest("[inert], dialog:not([open])"))
      .filter((el) => el.dataset.stop === undefined)
      .map((el) => el.outerHTML.slice(0, 120)),
  );
  expect(missed, "Tab reaches everything on show").toEqual([]);
  expect(stops).toBeGreaterThan(0);
}

/** A saved list with one lead on the outreach board, so that every screen has something on it. */
async function withData(page: Page) {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
  const first = (await names(rowsOf(page, UI.listName)).first().innerText()).trim();
  await tick(page, first).check();
  await bulkBar(page).getByRole("button", { name: UI.addToOutreach }).click();
  await expect(page.getByText(fill(UI.addedToOutreach, { count: 1 }))).toBeVisible();
}

for (const path of ["/", "/start", "/start?example=US", "/results", "/workspace", "/outreach", "/import", "/settings", "/privacy", "/plans", "/nothing-here"]) {
  test(`Tab goes round ${path}: every stop shows, nothing is left out`, async ({ page }) => {
    await withData(page);
    await page.goto(path, { waitUntil: "networkidle" });
    await walk(page);
  });
}

test("find leads from the example, open a lead, export, add to outreach and save a list, by keyboard alone", async ({ page }) => {
  test.slow();
  await page.goto("/start", { waitUntil: "networkidle" });
  const example = page.getByLabel(UI.exampleLabel);
  await tabTo(page, example);
  // Typing a name's first letters picks it in a closed list.
  await page.keyboard.type("Sample");
  await expect(example).toHaveValue("US");
  await tabTo(page, page.getByRole("button", { name: UI.confirm }));
  await page.keyboard.press("Enter");
  await page.waitForURL("**/results");
  await onHeading(page);

  const rows = rowsOf(page, UI.listName);
  const [first, second] = [names(rows).nth(0), names(rows).nth(1)];
  await tabTo(page, first);
  await page.keyboard.press("ArrowDown");
  await expect(second).toBeFocused();
  await expectRing(page);
  await page.keyboard.press("ArrowUp");
  await expect(first).toBeFocused();

  // The panel of a lead.
  const lead = (await first.innerText()).trim();
  await page.keyboard.press("Enter");
  const open = panel(page);
  await expect(open.getByRole("heading", { level: 2, name: lead })).toBeVisible();
  await expect.poll(() => open.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await keepsKeyboard(page, open);

  // Its buttons that go away hand the keyboard on.
  await tabTo(page, open.getByRole("button", { name: UI.findEmail }));
  await page.keyboard.press("Enter");
  await expect(open.getByRole("button", { name: UI.findEmail })).toHaveCount(0);
  expect(await focused(page), "the keyboard stays in the panel after finding the email").not.toBe("body");
  await expectRing(page);
  // When the draft is there, the keyboard is on its heading (PF-60; until then it went back to the button).
  const write = open.getByRole("button", { name: UI.draftEmail });
  await tabTo(page, write);
  await page.keyboard.press("Enter");
  const drafted = open.getByRole("region", { name: new RegExp(`^${UI.draftHeading} `) });
  await expect(drafted.getByRole("button", { name: UI.copy })).toBeVisible();
  await expect(drafted.getByRole("heading", { level: 3 })).toBeFocused();
  await expectRing(page);
  await tabTo(page, open.getByRole("button", { name: UI.addToOutreach }));
  await page.keyboard.press("Enter");
  await expect(open.getByRole("link", { name: UI.navOutreach, exact: true })).toBeFocused();
  await expectRing(page);

  await page.keyboard.press("Escape");
  await expect(open).toHaveCount(0);
  await expect(first).toBeFocused();
  await expectRing(page);
  // The panel's own close button gives the keyboard back too.
  await page.keyboard.press("Enter");
  await tabTo(page, open.getByRole("button", { name: UI.closePanel }));
  await page.keyboard.press("Enter");
  await expect(open).toHaveCount(0);
  await expect(first).toBeFocused();

  // Export.
  const summary = page.locator("summary").filter({ hasText: UI.exportTop });
  await tabTo(page, summary, "Shift+Tab");
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByRole("button", { name: UI.hubspot, exact: true }));
  const download = page.waitForEvent("download");
  await page.keyboard.press("Enter");
  expect((await download).suggestedFilename()).toBe("pipefinch-hubspot.csv");
  await expect(summary).toBeFocused();
  // A menu the keyboard has left closes: left open, it would cover the boxes under it.
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByRole("button", { name: UI.pipedrive, exact: true }));
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: UI.hubspot, exact: true })).toBeHidden();
  await expectRing(page);

  // Pick a second lead and add it from the bar.
  const name = (await second.innerText()).trim();
  await tabTo(page, tick(page, name));
  await page.keyboard.press("Space");
  await expect(bulkBar(page)).toBeVisible();
  await tabTo(page, bulkBar(page).getByRole("button", { name: UI.addToOutreach }));
  await page.keyboard.press("Enter");
  await expect(page.getByText(fill(UI.addedToOutreach, { count: 1 }))).toBeVisible();
  // "Send to my CRM", then back out of it.
  const crm = bulkBar(page).getByRole("button", { name: UI.crmSend });
  await tabTo(page, crm);
  await page.keyboard.press("Enter");
  await expect(page.getByLabel(UI.crmAddressLabel)).toBeFocused();
  await tabTo(page, bulkBar(page).getByRole("button", { name: UI.cancel }));
  await page.keyboard.press("Enter");
  await expect(crm).toBeFocused();
  // Clearing the picks takes the bar away; the keyboard goes to "select all".
  await tabTo(page, bulkBar(page).getByRole("button", { name: UI.clearPicks }));
  await page.keyboard.press("Enter");
  await expect(bulkBar(page)).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: UI.selectAll })).toBeFocused();
  await expectRing(page);

  // The search was saved as a list: rename it, think of deleting it, open it.
  await go(page, UI.navSaved);
  const row = page.getByRole("table", { name: UI.savedProfiles }).locator("tbody > tr");
  await tabTo(page, row.getByRole("button", { name: new RegExp(`^${UI.renameProfile}:`) }));
  await page.keyboard.press("Enter");
  await expect(page.getByLabel(UI.newName)).toBeFocused();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Invented list");
  await page.keyboard.press("Enter");
  await expect(row.getByRole("button", { name: `${UI.renameProfile}: Invented list` })).toBeFocused();
  await expectRing(page);
  const del = row.getByRole("button", { name: `${UI.deleteProfile}: Invented list` });
  await tabTo(page, del);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: UI.cancel })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(del).toBeFocused();
  await tabTo(page, row.getByRole("button", { name: `${UI.openProfile}: Invented list` }), "Shift+Tab");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/results");
  await onHeading(page);

  // The outreach board.
  await go(page, UI.navOutreach);
  const onBoard = page.getByRole("table", { name: UI.boardName }).getByRole("button", { name: lead });
  await tabTo(page, onBoard);
  await page.keyboard.press("Enter");
  const mark = page.getByRole("dialog", { name: UI.boardPanel });
  await expect(mark).toBeVisible();
  await keepsKeyboard(page, mark);
  await tabTo(page, mark.getByLabel(UI.boardStatus));
  await page.keyboard.type(UI.statusEmailed);
  await tabTo(page, mark.getByRole("button", { name: UI.boardSave }));
  await page.keyboard.press("Enter");
  await expect(mark).toHaveCount(0);
  await expect(onBoard).toBeFocused();
  await expectRing(page);
  await expect(page.getByRole("row", { name: new RegExp(lead) })).toContainText(UI.statusEmailed);

  // Settings: think of deleting everything.
  await go(page, UI.navSettings);
  const erase = page.getByRole("button", { name: UI.eraseEverything });
  await tabTo(page, erase);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: UI.cancel })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(erase).toBeFocused();
  await expectRing(page);
  await accessible(page);
});

test("a search started with the mouse moves the keyboard too, and draws no ring for it; a reload does not move it", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
  const heading = page.getByRole("heading", { level: 1, name: UI.leadsHeading, exact: true });
  await expect(heading).toBeFocused();
  expect(await heading.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("none");
  await page.reload({ waitUntil: "networkidle" });
  await expect(heading).toBeVisible();
  await expect(heading).not.toBeFocused();
});

test("a search that fails leaves the keyboard on the button that started it", async ({ page }) => {
  // The connection drops: the page says so.
  await page.route("**/api/search", (route) => route.abort());
  await page.goto("/start?example=US", { waitUntil: "networkidle" });
  const confirm = page.getByRole("button", { name: UI.confirm });
  await tabTo(page, confirm);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(confirm).toBeFocused();
  await expectRing(page);
});

test("settings: forgetting a name or an address leaves the keyboard in its box", async ({ page }) => {
  await page.goto("/settings", { waitUntil: "networkidle" });
  for (const [label, value, save, forget] of [
    [UI.signLabel, "Invented Sender", UI.signSave, UI.signForget],
    [UI.crmAddressLabel, "https://example.org/hook", UI.settingsSave, UI.settingsForget],
  ] as const) {
    const box = page.getByLabel(label, { exact: true });
    await tabTo(page, box);
    await page.keyboard.type(value);
    await tabTo(page, page.getByRole("button", { name: save, exact: true }));
    await page.keyboard.press("Enter");
    const button = page.getByRole("button", { name: forget, exact: true });
    await tabTo(page, button);
    await page.keyboard.press("Enter");
    await expect(button).toHaveCount(0);
    await expect(box).toBeFocused();
    await expectRing(page);
  }
});
