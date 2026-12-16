import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { UI } from "../app/wording";
import { accessible, closeLead, confirmExample, goTo, names, openLead, panel, rowsOf } from "./helpers";

// PF-91: the accessibility scan (axe) of every route of the app, in light and dark, on a computer and on a phone (the project says which),
// and of the states a visitor reaches inside them: the Leads page, a lead's panel with its research and its draft, the export menu.
// Every page.tsx under app/ is named here; a test below fails when a new one is added and not named.

const ROUTES = ["/", "/start", "/start?example=US", "/results", "/workspace", "/outreach", "/import", "/settings", "/privacy", "/plans", "/does-not-exist"];

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: every route passes the accessibility scan`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    for (const route of ROUTES) {
      await page.goto(route, { waitUntil: "networkidle" });
      await accessible(page);
    }
    // The old address of the profile screen ends on Find leads.
    await page.goto("/profile?example=US", { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/start\?example=US$/);
    await accessible(page);
  });

  test(`${theme}: the states inside the Leads page pass the scan`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/start?example=US", { waitUntil: "networkidle" });
    await confirmExample(page, "US");
    const rows = rowsOf(page, UI.listName);
    await expect(rows.first()).toBeVisible();
    await accessible(page);

    const name = (await names(rows).first().textContent())!;
    await openLead(page, name);
    await panel(page).getByRole("button", { name: UI.researchButton }).click();
    await expect(panel(page).getByText(UI.researchHeading, { exact: true }).first()).toBeVisible();
    await accessible(page);
    await panel(page).getByRole("button", { name: UI.draftEmail }).click();
    await expect(panel(page).getByRole("region", { name: `${UI.draftHeading} ${name}` })).toBeVisible();
    await accessible(page);
    await closeLead(page);

    await page.getByRole("checkbox", { name: `${UI.pick} ${name}`, exact: true }).check();
    await accessible(page);
    await goTo(page, UI.navSaved);
    await accessible(page);
  });
}

test("every page of the app is in the list above", () => {
  const found: string[] = [];
  const walk = (dir: string, route: string) => {
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) {
        if (entry !== "api") walk(path, `${route}${route.endsWith("/") ? "" : "/"}${entry}`);
      } else if (entry === "page.tsx") found.push(route);
    }
  };
  walk("app", "/");
  const named = new Set([...ROUTES.map((r) => r.split("?")[0]), "/profile"]);
  expect(found.filter((route) => !named.has(route)), "pages not scanned").toEqual([]);
});
