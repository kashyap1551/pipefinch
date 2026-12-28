import { existsSync } from "node:fs";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { LEVEL_NAMES, UI } from "../app/wording";
import { buyers as quotedBuyers, from, unstated } from "../lib/icp/quoted";
import { apiRequests, openMore, serverAiOn } from "./helpers";

// PF-50: PF-49's leftovers in the browser, and pictures of the home page, Leads, Profile and Settings in screenshots/pf-50/. A
// picture is taken only where none is there yet (`--update-snapshots=all` takes them again). Every person in them is invented.

// The "before" pictures were taken with this file before the look changed; the ones taken now are "after".
const PREFIX = "after";

const group = (scope: Page | Locator, name: string) => scope.getByRole("group", { name, exact: true });

/** Moves the focus with the Tab key alone. */
async function tabTo(page: Page, target: Locator, key: "Tab" | "Shift+Tab" = "Tab") {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press(key);
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error("the Tab key did not reach the element");
}

test("by keyboard alone: after a chip or a buyer's row is removed, the focus is on that field's picker", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  // The box of industries one knows stands behind "More" (PF-106): it is opened first, for the last steps below.
  await openMore(page);
  await tabTo(page, page.getByRole("button", { name: UI.fillMyself }), "Shift+Tab");
  await page.keyboard.press("Enter");

  const industries = group(page, UI.profileIndustries);
  const search = industries.getByRole("combobox", { name: UI.addIndustry });
  await tabTo(page, search);
  await page.keyboard.type("banking");
  await page.keyboard.press("Enter");
  await tabTo(page, industries.getByRole("button", { name: `${UI.remove} banking` }), "Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(search).toBeFocused();

  const sizes = group(page, UI.profileSizes);
  const size = sizes.getByRole("combobox", { name: UI.addSize });
  await tabTo(page, size);
  // Two chips, so that one removal leaves the other: the picker gets the focus then too, not only when the list is gone.
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
  }
  await tabTo(page, sizes.getByRole("button", { name: /^Remove / }).first(), "Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(size).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(sizes).toContainText(UI.noneChosen);
  await expect(size).toBeFocused();

  const buyersField = group(page, UI.profileBuyers);
  const department = buyersField.getByRole("combobox", { name: UI.addBuyer });
  await tabTo(page, department);
  await page.keyboard.type("op");
  await page.keyboard.press("Enter");
  await tabTo(page, buyersField.getByRole("button", { name: `${UI.remove} Operations` }), "Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(group(buyersField, "Operations")).toHaveCount(0);
  await expect(department).toBeFocused();

  // The box for industries one knows already, above the profile, is the same picker.
  const known = page.getByRole("combobox", { name: UI.knownIndustries, exact: true });
  await tabTo(page, known, "Shift+Tab");
  await page.keyboard.type("banking");
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByRole("list", { name: UI.knownIndustries }).getByRole("button"), "Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(known).toBeFocused();
});

test("a profile that holds Trainee or Unpaid role shows them, lets them be turned off, and is sent as it stands", async ({ page }) => {
  await serverAiOn(page);
  // What the server would answer, invented: a proposal whose buyer holds the two levels that are no longer offered.
  const proposal = {
    industries: from("banks", "banking"),
    sizeBands: from("small", "11-50"),
    hqCountries: from("in Germany", "germany"),
    buyers: quotedBuyers("trainees", ["director", "training", "unpaid"], "operations"),
    exclusions: unstated(),
    notes: "",
  };
  await page.route("**/api/profile", (route) => route.fulfill({ json: { ok: true, proposal } }));
  const asked = apiRequests(page);

  await page.goto("/start", { waitUntil: "networkidle" });
  await page.getByLabel(UI.descriptionLabel).fill("We sell invented training software to small banks in Germany.");
  await page.getByRole("button", { name: UI.suggest }).click();

  const row = group(group(page, UI.profileBuyers), "Operations");
  const trainee = row.getByRole("button", { name: LEVEL_NAMES.training, exact: true });
  const unpaid = row.getByRole("button", { name: LEVEL_NAMES.unpaid, exact: true });
  await expect(trainee).toHaveAttribute("aria-pressed", "true");
  await expect(unpaid).toHaveAttribute("aria-pressed", "true");

  // Turned off, it is gone, as it is not offered; the focus stays in the row.
  await trainee.focus();
  await page.keyboard.press("Enter");
  await expect(trainee).toHaveCount(0);
  await expect(row.getByRole("button", { name: LEVEL_NAMES.entry, exact: true })).toBeFocused();

  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
  expect(JSON.parse(asked.find((r) => r.path === "/api/search")!.body).icp.buyers).toEqual([{ role: "operations", levels: ["director", "unpaid"] }]);
});

test("the profile on the Leads page is written as the form writes it", async ({ page }, info) => {
  await page.goto("/results", { waitUntil: "networkidle" });
  if (info.project.name === "phone") await page.getByRole("button", { name: UI.profileHeading, exact: true }).click();
  await expect(page.getByRole("region", { name: UI.profileHeading, exact: true })).toContainText("Operations: Director, VP");
});

test("the home page's \"Enter access code\" opens the access-code box, ready to type in", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: UI.landingAccess }).click();
  await page.waitForURL("**/start#access-code");
  await expect(page.getByLabel(UI.ownerLabel)).toBeFocused();

  // Without that ending the box stays closed.
  await page.goto("/start", { waitUntil: "networkidle" });
  await expect(page.getByLabel(UI.ownerLabel)).toBeHidden();
});

async function picture(page: Page, info: TestInfo, name: string, theme: string) {
  const path = `screenshots/pf-50/${PREFIX}-${name}-${info.project.name}-${theme}.png`;
  if (info.config.updateSnapshots !== "all" && existsSync(path)) return;
  await page.evaluate(() => document.fonts.ready);
  // The home page's first screen is measured by the window's height, so it is photographed whole with the window as it is.
  if (name === "home") {
    await page.screenshot({ path, animations: "disabled", fullPage: true });
    return;
  }
  // Elsewhere the window is made as tall as the page, so that nothing that sticks to its bottom covers the content.
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.width, height: Math.max(screen.height, await page.evaluate(() => document.documentElement.scrollHeight)) });
  await page.screenshot({ path, animations: "disabled" });
  await page.setViewportSize(screen);
}

for (const theme of ["light", "dark"] as const) {
  test(`pictures of four pages, ${theme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });

    await page.goto("/", { waitUntil: "networkidle" });
    await picture(page, info, "home", theme);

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
