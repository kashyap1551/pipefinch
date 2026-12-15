import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { UI } from "../app/wording";
import { BOARD_HEADERS } from "../lib/csv/export";
import { parseCsv } from "../lib/csv/parse";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLES } from "../lib/demo/examples";
import { formToIcp, proposalToForm } from "../lib/icp/form";
import { rankLeads } from "../lib/ranking/rank";
import { PREFIX, WORKSPACE_KEY } from "../lib/workspace/store";
import { accessible, apiRequests, bulkBar, confirmExample, goTo, names, rowsOf, watch } from "./helpers";

// The outreach board (PF-26) over a saved list of invented leads. Screenshots go to e2e/screenshots/pf-26/ (not kept in git).

function ranked() {
  const read = formToIcp(proposalToForm(EXAMPLES.find((e) => e.id === "US")!.proposal));
  if (!read.ok) throw new Error("the example should be complete");
  return rankLeads(EXAMPLE_LEADS.US, read.icp).ranked;
}

const leads = ranked().map((r) => r.lead.person.fullName);
const rows = (page: Page) => rowsOf(page, UI.boardName);
const filter = (page: Page, status: string, count: number) => page.getByRole("group", { name: UI.boardFilter }).getByRole("button", { name: `${status} (${count})`, exact: true });
const panel = (page: Page) => page.getByRole("dialog", { name: UI.boardPanel });
const stored = (page: Page) => page.evaluate(() => ({ ...localStorage }) as Record<string, string>);

async function edit(page: Page, name: string, change: { status?: string; date?: string; note?: string }) {
  await page.getByRole("button", { name, exact: true }).click();
  await expect(panel(page).getByRole("heading", { level: 2, name })).toBeVisible();
  if (change.status !== undefined) await panel(page).getByLabel(UI.boardStatus).selectOption({ label: change.status });
  if (change.date !== undefined) await panel(page).getByLabel(UI.boardNext).fill(change.date);
  if (change.note !== undefined) await panel(page).getByLabel(UI.boardNote).fill(change.note);
}

const save = async (page: Page) => {
  await panel(page).getByRole("button", { name: UI.boardSave, exact: true }).click();
  await expect(panel(page)).toHaveCount(0);
};

/** The example's list, saved in this browser, every lead of it added to outreach, and the board opened by the side menu. */
async function board(page: Page) {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
  await expect(page.getByText(UI.savedHere, { exact: true })).toBeVisible();
  // Leads reach the board only by "Add to outreach" (PF-35): here all of them, through the bar for ticked leads.
  await page.getByRole("checkbox", { name: UI.selectAll }).check();
  await bulkBar(page).getByRole("button", { name: UI.addToOutreach, exact: true }).click();
  await expect(page.getByText(UI.addedToOutreach.replace("{count}", String(leads.length)))).toBeVisible();
  await goTo(page, UI.navOutreach);
  await expect(rows(page)).toHaveCount(leads.length);
}

test("a saved list's leads appear; a status, a date and a note are set; the order follows the date; nothing is sent", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();

  await page.goto("/outreach", { waitUntil: "networkidle" });
  await expect(page.getByText(UI.boardEmpty)).toBeVisible();
  await expect(page.getByText(UI.outreachNote)).toBeVisible();
  await expect(page).toHaveTitle(UI.outreachTitle);
  await accessible(page);

  await board(page);
  await expect(names(rows(page))).toHaveText(leads);
  await expect(filter(page, UI.statusToContact, leads.length)).toBeVisible();
  await expect(filter(page, UI.statusEmailed, 0)).toBeVisible();

  // From here on, using the board asks for nothing at all: not our server, not another host, not even a file of the site.
  // (Next itself prefetches the footer's page when the footer comes into view, which on a phone is when the list gets short. Such a request
  // is made by the router, carries nothing of ours, and is not counted below. PF-83 made the Find leads page taller, so it now happens here.)
  await page.waitForLoadState("networkidle");
  const asked = apiRequests(page);
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.headers()["next-router-prefetch"] === "1" && r.method() === "GET" && new URL(r.url()).pathname === "/plans") return;
    if (!r.url().startsWith("blob:")) requests.push(`${r.method()} ${r.url()}`);
  });

  await edit(page, leads[2], { status: UI.statusEmailed, date: "2026-12-20", note: "Asked for a call in January." });
  await accessible(page);
  await save(page);
  await expect(names(rows(page)).first()).toHaveText(leads[2]);
  await expect(rows(page).first()).toContainText(UI.statusEmailed);
  await expect(rows(page).first()).toContainText("2026-12-20");
  await expect(rows(page).first()).toContainText("Asked for a call in January.");
  // The keyboard is back on the lead, wherever its row has moved.
  await expect(page.getByRole("button", { name: leads[2], exact: true })).toBeFocused();

  // A sooner date goes above it.
  await edit(page, leads[4], { date: "2026-12-08" });
  await save(page);
  await expect(names(rows(page))).toHaveText([leads[4], leads[2], ...leads.filter((_, i) => i !== 2 && i !== 4)]);

  // "Cancel" keeps what was there.
  await edit(page, leads[0], { status: UI.statusReplied });
  await panel(page).getByRole("button", { name: UI.cancel }).click();
  await expect(panel(page)).toHaveCount(0);
  await expect(filter(page, UI.statusReplied, 0)).toBeVisible();

  // The counts at the top are the filter.
  await filter(page, UI.statusEmailed, 1).click();
  await expect(filter(page, UI.statusEmailed, 1)).toHaveAttribute("aria-pressed", "true");
  await expect(names(rows(page))).toHaveText([leads[2]]);
  await accessible(page);
  // A lead that leaves the filter leaves the table; the keyboard goes to the filter.
  await edit(page, leads[2], { status: UI.statusNotNow });
  await save(page);
  await expect(rows(page)).toHaveCount(0);
  await expect(page.getByText(UI.noRows)).toBeVisible();
  await expect(filter(page, UI.statusEmailed, 0)).toBeFocused();
  await filter(page, UI.filterAll, leads.length).click();
  await expect(rows(page)).toHaveCount(leads.length);

  // Export: the leads shown, with status, date and note.
  await page.getByRole("banner").getByText(UI.exportTop, { exact: true }).click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("banner").getByRole("button", { name: UI.hubspot }).click()]);
  expect(download.suggestedFilename()).toBe("pipefinch-outreach-hubspot.csv");
  const [head, ...lines] = parseCsv(await readFile(await download.path(), "utf8")).records.map((r) => r.cells);
  expect(head.slice(-3)).toEqual(BOARD_HEADERS);
  expect(lines).toHaveLength(leads.length);
  expect(lines[0].slice(-3)).toEqual([UI.statusToContact, "2026-12-08", ""]);
  expect(lines[1].slice(-3)).toEqual([UI.statusNotNow, "2026-12-20", "Asked for a call in January."]);

  expect(asked, "the board asks our server for nothing").toEqual([]);
  expect(requests, "using the board makes no request at all").toEqual([]);

  // A full load: still there.
  await page.reload({ waitUntil: "networkidle" });
  await expect(names(rows(page)).first()).toHaveText(leads[4]);
  await expect(filter(page, UI.statusNotNow, 1)).toBeVisible();
  expect(Object.keys(await stored(page)).filter((k) => k.startsWith(PREFIX))).toEqual([WORKSPACE_KEY]);

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("'Delete everything' clears the board, and so does deleting the list", async ({ page }) => {
  await board(page);
  await edit(page, leads[1], { status: UI.statusReplied, note: "Invented note." });
  await save(page);

  await goTo(page, UI.navSaved);
  await page.getByRole("button", { name: new RegExp(`^${UI.deleteProfile}: `) }).click();
  await page.getByRole("button", { name: UI.deleteProfileYes }).click();
  await goTo(page, UI.navOutreach);
  await expect(page.getByText(UI.boardEmpty)).toBeVisible();
  expect(JSON.stringify(await stored(page))).not.toContain("Invented note.");

  await board(page);
  await expect(filter(page, UI.statusReplied, 0)).toBeVisible();
  await edit(page, leads[1], { note: "Another invented note." });
  await save(page);
  await goTo(page, UI.navSettings);
  await page.getByRole("button", { name: UI.eraseEverything, exact: true }).click();
  await page.getByRole("button", { name: UI.eraseYes }).click();
  await expect(page.getByText(UI.erased)).toBeVisible();
  expect(await stored(page)).toEqual({});
  await goTo(page, UI.navOutreach);
  await expect(page.getByText(UI.boardEmpty)).toBeVisible();
});

test("by keyboard: open a lead, change its status, save, and be back on it", async ({ page }) => {
  await board(page);
  const lead = page.getByRole("button", { name: leads[0], exact: true });
  await lead.focus();
  await page.keyboard.press("Enter");
  await expect(panel(page)).toBeVisible();
  const status = panel(page).getByLabel(UI.boardStatus);
  await status.focus();
  await status.press("ArrowDown");
  await panel(page).getByLabel(UI.boardNote).focus();
  await page.keyboard.type("Typed by keyboard.");
  await panel(page).getByRole("button", { name: UI.boardSave, exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(panel(page)).toHaveCount(0);
  await expect(lead).toBeFocused();
  await expect(rows(page).first()).toContainText("Typed by keyboard.");
  // Escape closes without saving.
  await page.keyboard.press("Enter");
  await panel(page).getByLabel(UI.boardNote).fill("Not kept.");
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect(rows(page).first()).toContainText("Typed by keyboard.");
});

// A browser says that a panel has closed a moment after it did. Reopened before that, it must not be shut by the late word.
test("a panel opened again at once stays open", async ({ page }) => {
  await board(page);
  await page.getByRole("button", { name: leads[0], exact: true }).click();
  await expect(panel(page)).toBeVisible();
  // "Cancel", the page's own redraw, and the lead again: all before the browser's next frame.
  const closedBetween = await page.evaluate(
    async ([cancel, name]) => {
      const button = (text: string, root: ParentNode) => [...root.querySelectorAll("button")].find((b) => b.textContent === text)!;
      const dialog = document.querySelector<HTMLDialogElement>("dialog[open]")!;
      button(cancel, dialog).click();
      for (let turn = 0; turn < 10 && dialog.open; turn++) await null;
      const closed = !dialog.open;
      button(name, document.querySelector("main table")!).click();
      for (let frame = 0; frame < 3; frame++) await new Promise((done) => requestAnimationFrame(done));
      return closed;
    },
    [UI.cancel, leads[0]],
  );
  expect(closedBetween, "the panel had closed before the lead was pressed again").toBe(true);
  await expect(panel(page).getByRole("heading", { level: 2, name: leads[0] })).toBeVisible();
});

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: the board and a lead's panel pass the accessibility scan, and are photographed`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const shot = (name: string, whole = true) => page.screenshot({ path: `e2e/screenshots/pf-26/${name}-${info.project.name}-${theme}.png`, fullPage: whole });
    await board(page);
    await edit(page, leads[2], { status: UI.statusEmailed, date: "2026-12-12", note: "Asked for a short call next week." });
    await save(page);
    await edit(page, leads[0], { status: UI.statusReplied, date: "2026-12-09" });
    await save(page);
    await accessible(page);
    await shot("board");
    await page.getByRole("button", { name: leads[0], exact: true }).click();
    await expect(panel(page)).toBeVisible();
    await accessible(page);
    await shot("board-panel", false);
  });
}
