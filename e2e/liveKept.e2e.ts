import { expect, test } from "@playwright/test";
import { UI } from "../app/wording";
import { ALL_EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { rankLeads } from "../lib/ranking/rank";
import { WORKSPACE_KEY } from "../lib/workspace/store";
import { E2E_ACCESS_CODE } from "../playwright.config";
import { accessible, closeLead, confirmExample, goTo, names, openLead, ownerSummary, rowsOf, watch } from "./helpers";

// PF-41, part B: a real search costs credits, so its list must survive a reload. The providers are STUBBED: the browser's call to
// /api/search is answered by this test, in the shape of a live answer. Every person here is invented.

const stubLiveSearch = async (page: import("@playwright/test").Page) => {
  await page.route("**/api/search", async (route) => {
    const body = route.request().postDataJSON() as { icp: Parameters<typeof rankLeads>[1] };
    const leads = ALL_EXAMPLE_LEADS.slice(0, 5).map((lead) => ({ ...lead, source: "pdl" as const }));
    return route.fulfill({ json: { ok: true, mode: "live", total: 120, realLeadsLeft: 70, ...rankLeads(leads, body.icp) } });
  });
};

const keptLive = (page: import("@playwright/test").Page) =>
  page.evaluate((key) => {
    const kept = JSON.parse(localStorage.getItem(key) ?? "null") as { lists?: Record<string, { source: string; total: number }> } | null;
    return Object.values(kept?.lists ?? {}).filter((list) => list.source === "live").map((list) => list.total);
  }, WORKSPACE_KEY);

test("a real search is saved in the browser the moment its answer arrives, before the move to the Leads page, and survives a reload", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  await stubLiveSearch(page);
  // Note, in the page itself, the order of two things: the list written to the browser's storage, and the move to the Leads page.
  await page.addInitScript((key) => {
    const order: string[] = ((window as unknown as { __order: string[] }).__order = []);
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name: string, value: string) {
      if (name === key && value.includes('"source":"live"')) order.push("saved");
      return write.call(this, name, value);
    };
    for (const method of ["pushState", "replaceState"] as const) {
      const move = history[method];
      history[method] = function (...args: Parameters<History["pushState"]>) {
        if (String(args[2]).includes("/results")) order.push("moved");
        return move.apply(this, args);
      };
    }
  }, WORKSPACE_KEY);

  await page.goto("/start?example=DE", { waitUntil: "networkidle" });
  await ownerSummary(page).click();
  await page.getByLabel(UI.ownerLabel, { exact: true }).fill(E2E_ACCESS_CODE);
  await page.getByLabel(UI.ownerSize).selectOption("5");
  await page.getByRole("button", { name: UI.confirm }).click();

  await page.waitForURL("**/results");
  await expect(rowsOf(page, UI.liveListName)).toHaveCount(5);
  // "This is wrong" calls this list by its kind (PF-48).
  const lead = await openLead(page, (await names(rowsOf(page, UI.liveListName)).first().innerText()).trim());
  await lead.getByRole("button", { name: UI.reportLead, exact: true }).click();
  await lead.getByRole("radio", { name: UI.wrongCompany }).check();
  expect(decodeURIComponent((await lead.getByRole("link", { name: UI.wrongOpen }).getAttribute("href"))!)).toContain(`${UI.wrongBodyList}: ${UI.wrongBodySearch}`);
  await closeLead(page);
  // The list was written first, then the page moved (the Leads page saves it again, unchanged, after that).
  const order = await page.evaluate(() => (window as unknown as { __order: string[] }).__order);
  expect(order.indexOf("saved"), `order: ${order.join(", ")}`).toBeGreaterThanOrEqual(0);
  expect(order.indexOf("saved")).toBeLessThan(order.indexOf("moved"));
  expect(await keptLive(page)).toEqual([5]);

  // A reload forgets the page's memory (the code and the open list). The Leads page offers the kept list.
  await page.unroute(/\/results(\?|$)/);
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByText(UI.lastSearchKept)).toBeVisible();
  await accessible(page);
  await page.getByRole("button", { name: UI.lastSearchOpen }).click();
  // The link goes away with the offer: the keyboard goes to the page's heading (PF-58).
  await expect(page.getByRole("heading", { level: 1, name: UI.leadsHeading, exact: true })).toBeFocused();
  await expect(rowsOf(page, UI.savedListName)).toHaveCount(5);
  await expect(page.getByText(UI.lastSearchKept)).toHaveCount(0);

  // And it is among the saved lists too.
  await goTo(page, UI.navSaved);
  await expect(page.getByRole("table", { name: UI.savedProfiles }).locator("tbody > tr")).toHaveCount(1);
  expect(seen.outside, "requests to other hosts").toEqual([]);
});

test("a reload right after the answer, on the page before the Leads page, still shows the list in Saved lists", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  await stubLiveSearch(page);
  // The Leads page never arrives (every request for it is refused, the page's own move included), so the page cannot show the list.
  await page.route(/\/results(\?|$)/, (route) => route.abort());

  await page.goto("/start?example=DE", { waitUntil: "networkidle" });
  await ownerSummary(page).click();
  await page.getByLabel(UI.ownerLabel, { exact: true }).fill(E2E_ACCESS_CODE);
  // The move is tried after the answer is in, and fails: the whole page is then asked for, and refused. Prefetching earlier does not count.
  const gaveUp = page.waitForEvent("requestfailed", { predicate: (r) => r.resourceType() === "document" && /\/results(\?|$)/.test(r.url()), timeout: 10_000 });
  await page.getByRole("button", { name: UI.confirm }).click();
  await gaveUp;
  await page.waitForURL("chrome-error://chromewebdata/"); // the browser's own page for a page that could not be reached

  // Then the page is opened again from nothing, as a reload does, on the saved lists.
  await page.unroute(/\/results(\?|$)/);
  await page.goto("/workspace", { waitUntil: "networkidle" });
  await expect(page.getByRole("table", { name: UI.savedProfiles }).locator("tbody > tr")).toHaveCount(1);
  await page.goto("/results", { waitUntil: "networkidle" });
  await expect(page.getByText(UI.lastSearchKept)).toBeVisible();
  expect(seen.outside, "requests to other hosts").toEqual([]);
});

test("a demo search is never offered after a reload, and a fresh browser sees no offer", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  await page.goto("/results", { waitUntil: "networkidle" });
  await expect(page.getByText(UI.lastSearchKept)).toHaveCount(0);

  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "DE");
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByText(UI.lastSearchKept)).toHaveCount(0);
  // The example list stands as before.
  await expect(rowsOf(page, UI.listName)).toHaveCount(8);
  expect(seen.outside, "requests to other hosts").toEqual([]);
});
