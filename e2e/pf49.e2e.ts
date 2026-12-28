import { existsSync } from "node:fs";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { LEVEL_NAMES, UI } from "../app/wording";
import { LEVEL_CHOICES, RETIRED_LEVELS } from "../lib/icp/pickers";
import { accessible, apiRequests, bulkBar, goTo, names, openMore, rowsOf, tick } from "./helpers";

// The profile form (PF-49): one choice is one action, the chosen ones stand above their picker, and every dropdown's arrow has
// room. The pictures of the form are kept in screenshots/pf-49/: one is taken only where none is there yet
// (`--update-snapshots=all` takes them again; the "before" ones were taken from the form as it was). Every person is invented.

const group = (scope: Page | Locator, name: string) => scope.getByRole("group", { name, exact: true });
const chip = (field: Locator, list: string, text: string) => field.getByRole("list", { name: list, exact: true }).getByRole("listitem").filter({ hasText: text });
const dropdown = (field: Locator, name: string) => field.getByRole("combobox", { name, exact: true });
const level = (row: Locator, code: keyof typeof LEVEL_NAMES) => row.getByRole("button", { name: LEVEL_NAMES[code], exact: true });

async function isAbove(upper: Locator, lower: Locator) {
  const [a, b] = [(await upper.boundingBox())!, (await lower.boundingBox())!];
  expect(a.y + a.height, "the chosen one stands above its picker").toBeLessThanOrEqual(b.y);
}

/** Moves the focus with the Tab key alone. */
async function tabTo(page: Page, target: Locator, key: "Tab" | "Shift+Tab" = "Tab") {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press(key);
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error("the Tab key did not reach the element");
}

async function openForm(page: Page) {
  await page.goto("/start", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: UI.fillMyself }).click();
  return {
    industries: group(page, UI.profileIndustries),
    sizes: group(page, UI.profileSizes),
    countries: group(page, UI.profileCountries),
    buyers: group(page, UI.profileBuyers),
  };
}

test("with the mouse: each choice is one action, appears above its picker and is not offered again", async ({ page }) => {
  const { industries, sizes, countries, buyers } = await openForm(page);
  await expect(page.getByRole("button", { name: /^Add\b/ })).toHaveCount(0);

  const size = dropdown(sizes, UI.addSize);
  await size.selectOption("11-50");
  await expect(chip(sizes, UI.profileSizes, "11–50 people")).toBeVisible();
  await isAbove(chip(sizes, UI.profileSizes, "11–50 people"), size);
  await expect(size).toHaveValue("");
  await expect(size.locator('option[value="11-50"]')).toHaveCount(0);
  await expect(sizes.getByRole("status")).toHaveText("11–50 people added");

  const country = dropdown(countries, UI.addCountry);
  await country.selectOption("united states");
  await isAbove(chip(countries, UI.profileCountries, "United States"), country);
  await expect(country.locator('option[value="united states"]')).toHaveCount(0);
  await expect(countries.getByRole("status")).toHaveText("United States added");

  const department = dropdown(buyers, UI.addBuyer);
  await expect(buyers).toContainText(UI.buyersHelp);
  await department.selectOption("operations");
  const row = group(buyers, "Operations");
  await expect(row).toContainText(UI.anyLevel);
  await isAbove(row, department);
  await expect(department.locator('option[value="operations"]')).toHaveCount(0);
  await expect(buyers.getByRole("status")).toHaveText("Operations added");

  // All offered levels at once, under the names people use (PF-50: eight; "Trainee" and "Unpaid role" are no longer offered).
  for (const code of LEVEL_CHOICES) await expect(level(row, code)).toBeVisible();
  for (const code of RETIRED_LEVELS) await expect(level(row, code)).toHaveCount(0);
  for (const code of ["director", "vp"] as const) {
    await expect(level(row, code)).toHaveAttribute("aria-pressed", "false");
    await level(row, code).click();
    await expect(level(row, code)).toHaveAttribute("aria-pressed", "true");
  }
  await expect(row).not.toContainText(UI.anyLevel);

  // An industry, from the list that is found by typing: its chip is above the box too.
  const search = dropdown(industries, UI.addIndustry);
  await search.click();
  await industries.getByRole("option", { name: "logistics and supply chain" }).click();
  await isAbove(chip(industries, UI.profileIndustries, "logistics and supply chain"), search);
  await expect(industries.getByRole("status").filter({ hasText: "logistics and supply chain added" })).toHaveCount(1);

  // And in the box before the profile: under its heading, above the box.
  await openMore(page);
  const known = page.getByRole("combobox", { name: UI.knownIndustries, exact: true });
  await known.click();
  await page.getByRole("option", { name: "Banking", exact: true }).first().click();
  await isAbove(page.getByRole("list", { name: UI.knownIndustries }).getByRole("listitem"), known);

  // No picker has a second step left.
  await expect(page.getByRole("button", { name: /^Add\b/ })).toHaveCount(0);
});

test("by keyboard alone: moving adds nothing, Enter adds, the focus stays, and a chip can be removed", async ({ page }) => {
  const asked = apiRequests(page);
  const { sizes, countries, buyers } = await openForm(page);

  const size = dropdown(sizes, UI.addSize);
  await tabTo(page, size);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(size).toHaveValue("11-50");
  await expect(sizes.getByRole("list")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await isAbove(chip(sizes, UI.profileSizes, "11–50 people"), size);
  await expect(size).toBeFocused();
  await expect(size).toHaveValue("");
  await expect(size.locator('option[value="11-50"]')).toHaveCount(0);

  const country = dropdown(countries, UI.addCountry);
  await tabTo(page, country);
  await page.keyboard.type("united s");
  await expect(country).toHaveValue("united states");
  await expect(countries.getByRole("list")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await isAbove(chip(countries, UI.profileCountries, "United States"), country);
  await expect(countries.getByRole("status")).toHaveText("United States added");
  await expect(country).toBeFocused();

  const department = dropdown(buyers, UI.addBuyer);
  await tabTo(page, department);
  await page.keyboard.type("op");
  await expect(group(buyers, "Operations")).toHaveCount(0);
  await page.keyboard.press("Enter");
  const row = group(buyers, "Operations");
  await expect(row).toBeVisible();
  await expect(department).toBeFocused();

  // The row stands before its picker, so the levels are reached by going back.
  await tabTo(page, level(row, "director"), "Shift+Tab");
  await page.keyboard.press("Space");
  await expect(level(row, "director")).toHaveAttribute("aria-pressed", "true");
  await tabTo(page, level(row, "vp"), "Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(level(row, "vp")).toHaveAttribute("aria-pressed", "true");

  const remove = countries.getByRole("button", { name: "Remove United States" });
  await tabTo(page, remove, "Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(countries).toContainText(UI.noneChosen);
  await expect(countries.getByRole("status")).toHaveText("");
  await expect(country.locator('option[value="united states"]')).toHaveCount(1);
  expect(asked, "choosing sends nothing").toEqual([]);
});

test("the buyers: at three the picker says so, a department can be removed, and a buyer without one needs a top level", async ({ page }) => {
  const { buyers } = await openForm(page);
  const department = dropdown(buyers, UI.addBuyer);
  await department.selectOption("no role");
  const open = group(buyers, "Any role (owners and top managers)");
  await expect(level(open, "owner")).toHaveAttribute("aria-pressed", "true");
  await level(open, "owner").click();
  await expect(open).toContainText(UI.openBuyerNeeds);

  await department.selectOption("sales");
  await department.selectOption("finance");
  await expect(buyers).toContainText(UI.pickerFull);
  await expect(department.locator("option")).toHaveCount(1);

  await buyers.getByRole("button", { name: "Remove Sales" }).click();
  await expect(group(buyers, "Sales")).toHaveCount(0);
  await expect(buyers).not.toContainText(UI.pickerFull);
  await expect(department.locator('option[value="sales"]')).toHaveCount(1);
});

test("the example Sample Dispatch (United States) sends the same profile as the old form did", async ({ page }) => {
  const asked = apiRequests(page);
  await page.goto("/start", { waitUntil: "networkidle" });
  await page.getByLabel(UI.exampleLabel).selectOption("US");
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
  expect(asked.map((r) => r.path)).toEqual(["/api/search"]);
  // Written out as the old form sent it: the same values, in the same order.
  expect(JSON.parse(asked[0].body)).toEqual({
    icp: {
      industries: ["transportation/trucking/railroad", "logistics and supply chain"],
      sizeBands: ["201-500", "501-1000"],
      hqCountries: ["united states"],
      buyers: [{ role: "operations", levels: ["director", "vp"] }],
      exclusions: { companyDomains: [], industries: [], titleKeywords: [] },
    },
    size: 20,
    demoSet: "US",
  });
});

/** The arrow is ours: 12px inside the right border, in the middle of the height, and the text keeps clear of it. */
async function arrowsHaveRoom(page: Page, atLeast: number) {
  const selects = page.locator("select:visible");
  await expect.poll(() => selects.count()).toBeGreaterThanOrEqual(atLeast);
  for (const style of await selects.evaluateAll((all) =>
    all.map((el) => {
      const s = getComputedStyle(el);
      return { appearance: s.appearance, position: s.backgroundPosition, image: s.backgroundImage, padding: parseFloat(s.paddingRight) };
    }),
  )) {
    expect(style.appearance).toBe("none");
    expect(style.image).toContain("data:image/svg+xml");
    expect(style.position).toBe("calc(100% - 12px) 50%");
    expect(style.padding).toBeGreaterThanOrEqual(32);
  }
}

for (const theme of ["light", "dark"] as const) {
  test(`every dropdown's arrow has room, and the form passes the accessibility scan, ${theme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const shot = (name: string) => page.screenshot({ path: `e2e/screenshots/pf-49/${name}-${info.project.name}-${theme}.png` });

    const { buyers } = await openForm(page);
    await dropdown(buyers, UI.addBuyer).selectOption("sales");
    await level(group(buyers, "Sales"), "director").click();
    await accessible(page);

    await page.getByLabel(UI.exampleLabel).selectOption("US");
    await arrowsHaveRoom(page, 4);
    await accessible(page);

    // The leads' filters and the choice of CRM.
    await page.getByRole("button", { name: UI.confirm }).click();
    await page.waitForURL("**/results");
    await tick(page, (await names(rowsOf(page, UI.listName)).first().textContent())!).check();
    await expect(bulkBar(page).getByLabel(UI.exportTarget)).toBeVisible();
    await arrowsHaveRoom(page, 4);
    await shot("leads");

    await goTo(page, UI.navSettings);
    await arrowsHaveRoom(page, 1);
    await shot("settings");
  });

  test(`pictures of the profile form, ${theme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/start", { waitUntil: "networkidle" });
    await page.getByLabel(UI.exampleLabel).selectOption("US");
    await expect(page.getByRole("heading", { name: UI.proposalHeading })).toBeVisible();
    // The window is made as tall as the page for this one, so that the bar at the bottom covers nothing.
    const screen = page.viewportSize()!;
    await page.setViewportSize({ width: screen.width, height: await page.evaluate(() => document.documentElement.scrollHeight) });
    await picture(page, info, `after-form-${info.project.name}-${theme}`);
    await page.setViewportSize(screen);

    // A browser's own dropdown cannot be photographed open; the industry list is part of the page.
    const industries = group(page, UI.profileIndustries);
    const box = dropdown(industries, UI.addIndustry);
    await box.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await box.click();
    await expect(industries.getByRole("listbox")).toBeVisible();
    await picture(page, info, `after-open-${info.project.name}-${theme}`);
  });
}

async function picture(page: Page, info: TestInfo, name: string) {
  const path = `screenshots/pf-49/${name}.png`;
  if (info.config.updateSnapshots === "all" || !existsSync(path)) await page.screenshot({ path, animations: "disabled" });
}
