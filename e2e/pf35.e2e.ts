import { expect, test } from "@playwright/test";
import { UI } from "../app/wording";
import { SAMPLE_FILE_NAME } from "../lib/csv/sample";
import { accessible, apiRequests, bulkBar, confirmExample, goTo, openLead, rowsOf, watch } from "./helpers";

// PF-35: the front door with no AI, the import page, "Add to outreach", the record behind a reason, and the 404 page. Screenshots go to
// e2e/screenshots/pf-35/ (not kept in git). Every person is invented.

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: the changed pages pass the accessibility scan, and are photographed`, async ({ page, baseURL }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();
    const asked = apiRequests(page);
    const shot = (name: string, whole = true) => page.screenshot({ path: `e2e/screenshots/pf-35/${name}-${info.project.name}-${theme}.png`, fullPage: whole });

    // The front door: the example first, no button that asks the AI, a link to the import page.
    await page.goto("/start", { waitUntil: "networkidle" });
    await expect(page.getByRole("button", { name: UI.suggest })).toHaveCount(0);
    await accessible(page);
    await shot("start");

    // The import page: the columns it reads, the sample file, the saved profiles.
    await page.getByRole("link", { name: UI.rankOwnList }).click();
    await page.waitForURL("**/import");
    await expect(page.getByText(UI.importColumnsHeading)).toBeVisible();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: UI.importSample }).click();
    expect((await download).suggestedFilename()).toBe(SAMPLE_FILE_NAME);
    await accessible(page);
    await shot("import");

    // An example's leads: a reason is a sentence; the record behind it opens; a lead goes to the outreach board only when added.
    await goTo(page, UI.navFind);
    await confirmExample(page, "US");
    await expect(page.getByText(UI.savedHere, { exact: true })).toBeVisible();
    const rows = rowsOf(page, UI.listName);
    const name = (await rows.first().locator("button[data-name]").innerText()).trim();
    const open = await openLead(page, name);
    await open.getByText(UI.showRecord, { exact: true }).click();
    await accessible(page);
    await shot("lead-record", false);
    await open.getByRole("button", { name: UI.addToOutreach, exact: true }).click();
    await expect(open.getByText(UI.onOutreach)).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByRole("checkbox", { name: UI.selectAll }).check();
    await accessible(page);
    await shot("bulk-bar", false);
    await expect(bulkBar(page).getByRole("button", { name: UI.addToOutreach, exact: true })).toBeVisible();

    await goTo(page, UI.navOutreach);
    await expect(rowsOf(page, UI.boardName)).toHaveCount(1);
    await accessible(page);
    await shot("board");

    // A page that is not there.
    await page.goto("/there-is-no-such-page", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: UI.notFoundHeading })).toBeVisible();
    await expect(page.getByRole("link", { name: UI.notFoundHome })).toBeVisible();
    await accessible(page);
    await shot("not-found");

    expect(asked.map((r) => r.path).filter((path) => path !== "/api/search"), "nothing is sent but the example's search").toEqual([]);
    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems.filter((p) => !p.includes("404")), "console errors and page errors").toEqual([]);
  });
}
