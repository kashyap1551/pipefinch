import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { UI } from "../app/wording";
import { ACCESS_HEADER } from "../lib/access/header";
import { ALL_EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { savedDraftForE2e } from "./liveDraft";
import { TEST_BUSINESSES } from "../lib/eval/businesses";
import { checkProposal } from "../lib/icp/proposal";
import { rankLeads } from "../lib/ranking/rank";
import { APP_MESSAGES } from "../lib/search/messages";
import { E2E_ACCESS_CODE } from "../playwright.config";
import { accessible, apiRequests, openLead, rowsOf, serverAiOn, watch, ownerSummary } from "./helpers";

// PF-40, part B8 (PF-41: 5 leads a search): the path of a person who has the access code, with the providers STUBBED: the browser's own calls to /api/* are
// answered by this test (the test server has data and AI switched off), in the shapes the real routes answer with. No provider is
// reached. The server's own work (the code check, the 5 records, the reserve) is tested in tests/liveRoutes.test.ts and tests/liveForCode.test.ts.
// Every person here is invented.

const LEFT = 61;

test("a code holder: enter the code, suggest a profile, search, see 10 leads and the leads-left line, find an email, draft an email, meet the used-up message", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);

  // 1. The profile suggestion: a saved invented answer of the test business T1, checked by our code as the server would.
  const business = TEST_BUSINESSES.find((e) => e.id === "T1")!;
  const saved = JSON.parse(readFileSync("fixtures/groq/T1.json", "utf8")) as { content: { text: string }[] };
  const checked = checkProposal(JSON.parse(saved.content[0].text), business.description);
  await page.route("**/api/profile", (route) => route.fulfill({ json: { ok: true, ...checked } }));
  await serverAiOn(page);

  // 2. The search: ten invented leads that look like a live answer (source "pdl"), ranked as the server ranks them. The second search is refused.
  let searches = 0;
  let live: ReturnType<typeof rankLeads> | undefined;
  await page.route("**/api/search", async (route) => {
    searches++;
    const body = route.request().postDataJSON() as { icp: Parameters<typeof rankLeads>[1]; size: number };
    if (searches > 1) return route.fulfill({ status: 402, json: { ok: false, error: { kind: "out_of_credits", message: APP_MESSAGES.search_used_up } } });
    const leads = ALL_EXAMPLE_LEADS.slice(0, 5).map((lead) => ({ ...lead, source: "pdl" as const }));
    live = rankLeads(leads, body.icp);
    return route.fulfill({ json: { ok: true, mode: "live", total: 120, realLeadsLeft: LEFT, ...live } });
  });
  await page.route("**/api/email", (route) =>
    route.fulfill({ json: { ok: true, email: { address: "jane.sample@example.com", status: "verified", source: "hunter" }, score: 95, provenance: null, verifiedOn: null } }),
  );
  await page.route("**/api/draft", (route) => route.fulfill({ json: { ok: true, source: "ai", draft: savedDraftForE2e() } }));

  await page.goto("/start", { waitUntil: "networkidle" });

  // Enter the code, in page memory only.
  await ownerSummary(page).click();
  await page.getByLabel(UI.ownerLabel).fill(E2E_ACCESS_CODE);

  // Suggest a profile.
  await page.getByLabel(UI.descriptionLabel).fill(business.description);
  await page.getByRole("button", { name: UI.suggest }).click();
  await expect(page.getByText(UI.sourceAi)).toBeVisible();

  // Search: ask for 5, the most a real search may ask for (PF-41).
  await expect(page.getByLabel(UI.ownerSize).locator("option")).toHaveText(["1", "5"]);
  await page.getByLabel(UI.ownerSize).selectOption("5");
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");

  // The leads asked for, the leads-left line, the free-version line with its link to the plans, and no label that says the leads are invented.
  expect(live!.ranked.length).toBe(5);
  await expect(rowsOf(page, UI.liveListName)).toHaveCount(5);
  await expect(page.getByText(UI.leadsLeft.replace("{n}", String(LEFT)))).toBeVisible();
  await expect(page.getByText(`${UI.freeVersionBefore}${UI.freeVersionLink}${UI.freeVersionAfter}`)).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: UI.freeVersionLink, exact: true })).toHaveAttribute("href", "/plans");
  await expect(page.getByText(UI.notice)).toHaveCount(0);
  await accessible(page);

  // Find an email and draft an email for one lead.
  const lead = live!.ranked[0].lead;
  const open = await openLead(page, lead.person.fullName);
  await open.getByRole("button", { name: UI.findEmail }).click();
  await expect(open.getByText("jane.sample@example.com")).toBeVisible();
  await open.getByRole("button", { name: UI.draftEmail }).click();
  const draft = open.getByRole("region", { name: `${UI.draftHeading} ${lead.person.fullName}` });
  await expect(draft).toContainText(UI.draftAi);
  await accessible(page);

  // The used-up message: the next search is refused in words, and nothing else changes.
  await page.goto("/start", { waitUntil: "networkidle" });
  await ownerSummary(page).click();
  await page.getByLabel(UI.ownerLabel).fill(E2E_ACCESS_CODE);
  await page.getByLabel(UI.descriptionLabel).fill(business.description);
  await page.getByRole("button", { name: UI.suggest }).click();
  await expect(page.getByText(UI.sourceAi)).toBeVisible();
  await page.getByLabel(UI.ownerSize).selectOption("5");
  await page.getByRole("button", { name: UI.confirm }).click();
  await expect(page.getByText(APP_MESSAGES.search_used_up)).toBeVisible();
  await expect(page).toHaveURL(/\/start$/);

  // Every live request carried the code; the search asked for 5.
  for (const path of ["/api/profile", "/api/search", "/api/email", "/api/draft"]) {
    const calls = asked.filter((a) => a.path === path);
    expect(calls.length, path).toBeGreaterThan(0);
    for (const call of calls) expect(call.headers[ACCESS_HEADER], path).toBe(E2E_ACCESS_CODE);
  }
  for (const call of asked.filter((a) => a.path === "/api/search")) expect(JSON.parse(call.body).size).toBe(5);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  // Two lines are expected: the one that faking the flag "AI on" causes (React's hydration notice, #418; as in e2e/industries.e2e.ts), and the
  // browser's own note about the refused search (it answers 402 on purpose).
  expect(seen.problems.filter((p) => !p.includes("#418") && !p.includes("402 (Payment Required)")), "console errors and page errors").toEqual([]);
});
