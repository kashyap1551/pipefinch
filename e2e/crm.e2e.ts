import { expect, test, type Page, type Route } from "@playwright/test";
import { UI } from "../app/wording";
import { buildPayload, WEBHOOK_KEY } from "../lib/crm/webhook";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLES } from "../lib/demo/examples";
import { leadForDraft } from "../lib/email/draftRequest";
import { templateDraft } from "../lib/email/template";
import { formToIcp, proposalToForm } from "../lib/icp/form";
import { rankLeads } from "../lib/ranking/rank";
import { E2E_ACCESS_CODE } from "../playwright.config";
import { accessible, bulkBar, closeLead, goTo, openLead, panel, rowsOf, tick, watch, ownerSummary } from "./helpers";

// "Send to my CRM". The webhook is a MOCKED ROUTE: the address is invented and nothing leaves the machine.

const HOOK = "https://hooks.example.com/webhook/invented-path";
const HOST = "hooks.example.com";

const fill = (sentence: string, values: Record<string, string | number>) => Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), sentence);

function ranking() {
  const read = formToIcp(proposalToForm(EXAMPLES.find((e) => e.id === "DE")!.proposal));
  if (!read.ok) throw new Error("the example should be complete");
  return rankLeads(EXAMPLE_LEADS.DE, read.icp);
}

/** Answers for the invented address, and keeps what arrived. */
async function hook(page: Page, status: () => number) {
  const arrived: { body: string; headers: Record<string, string> }[] = [];
  await page.route("https://hooks.example.com/**", async (route: Route) => {
    const request = route.request();
    const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST" };
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    arrived.push({ body: request.postData() ?? "", headers: await request.allHeaders() });
    return route.fulfill({ status: status(), headers: cors, body: "ok" });
  });
  return arrived;
}

async function pickTwo(page: Page) {
  await page.goto("/start?example=DE", { waitUntil: "networkidle" });
  await ownerSummary(page).click();
  await page.getByLabel(UI.ownerLabel, { exact: true }).fill(E2E_ACCESS_CODE);
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
  const { ranked } = ranking();
  await expect(rowsOf(page, UI.listName).first()).toBeVisible();
  // With nothing ticked there is no way to send anything.
  const sendButton = page.getByRole("button", { name: UI.crmSend, exact: true });
  await expect(sendButton).toHaveCount(0);
  const name = ranked[0].lead.person.fullName;
  await openLead(page, name);
  await panel(page).getByRole("button", { name: UI.draftEmail }).click();
  await expect(panel(page).getByRole("region", { name: `${UI.draftHeading} ${name}` })).toBeVisible();
  await closeLead(page);
  for (const index of [0, 1]) await tick(page, ranked[index].lead.person.fullName).check();
  await expect(bulkBar(page).getByText(UI.crmWhat)).toBeVisible();
  await expect(bulkBar(page).getByRole("link", { name: UI.whatSent })).toHaveAttribute("href", "/privacy");
  return { ranked, sendButton };
}

test("address once → a question with the count and host → sent as documented; failures are said", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  let status = 200;
  const arrived = await hook(page, () => status);
  const { ranked, sendButton } = await pickTwo(page);

  await sendButton.click();
  const address = page.getByLabel(UI.crmAddressLabel);
  await address.fill("http://hooks.example.com/webhook/invented-path");
  await page.getByRole("button", { name: UI.crmContinue }).click();
  await expect(page.getByRole("alert").filter({ hasText: UI.crmNotHttps })).toBeVisible();
  await address.fill("not an address");
  await page.getByRole("button", { name: UI.crmContinue }).click();
  await expect(page.getByRole("alert").filter({ hasText: UI.crmBadAddress })).toBeVisible();
  await accessible(page);

  await address.fill(HOOK);
  await page.getByRole("button", { name: UI.crmContinue }).click();
  const question = page.getByRole("group", { name: UI.crmSend });
  await expect(question).toContainText(fill(UI.crmAsk, { host: HOST, count: 2, drafts: 1 }));
  await expect(question).not.toContainText("invented-path");
  await accessible(page);
  expect(arrived, "nothing is sent before the answer").toHaveLength(0);

  await question.getByRole("button", { name: UI.crmYes }).click();
  await expect(page.getByText(fill(UI.crmSent, { host: HOST, count: 2 }))).toBeVisible();
  // The question is gone: the keyboard is back where it started (PF-56).
  await expect(page.getByRole("button", { name: UI.crmSend })).toBeFocused();
  expect(arrived).toHaveLength(1);
  const draft = templateDraft(leadForDraft(ranked[0].lead), "en");
  expect(JSON.parse(arrived[0].body)).toEqual(buildPayload([{ item: ranked[0], draft }, { item: ranked[1] }]));
  const everything = JSON.stringify(arrived[0]);
  expect(everything).not.toContain(E2E_ACCESS_CODE);
  expect(arrived[0].headers["x-pipefinch-access-code"]).toBeUndefined();
  expect(arrived[0].headers.cookie).toBeUndefined();

  // The address is asked for once: the next time the question comes straight away. An error answer is said.
  status = 500;
  await sendButton.click();
  await expect(question).toContainText(HOST);
  await question.getByRole("button", { name: UI.crmYes }).click();
  await expect(page.getByText(fill(UI.crmRefused, { host: HOST, status: 500 }))).toBeVisible();

  // No answer at all.
  await page.unroute("https://hooks.example.com/**");
  await page.route("https://hooks.example.com/**", (route) => route.abort());
  await sendButton.click();
  await question.getByRole("button", { name: UI.crmYes }).click();
  await expect(page.getByText(fill(UI.crmFailed, { host: HOST }))).toBeVisible();

  // Only the one successful send is in the log; the address is in Settings, and "delete everything" forgets it.
  await goTo(page, UI.navSaved);
  const log = rowsOf(page, UI.logHeading);
  await expect(log).toHaveCount(1);
  await expect(log.first()).toContainText(UI.webhook);
  const kept = await page.evaluate((key) => ({ address: localStorage.getItem(key), all: JSON.stringify({ ...localStorage }) }), WEBHOOK_KEY);
  expect(kept.address).toBe(HOOK);
  expect(kept.all).not.toContain(E2E_ACCESS_CODE);
  await goTo(page, UI.navSettings);
  await expect(page.getByLabel(UI.crmAddressLabel)).toHaveValue(HOOK);
  await page.getByRole("button", { name: UI.eraseEverything, exact: true }).click();
  await page.getByRole("button", { name: UI.eraseYes }).click();
  await expect(page.getByText(UI.erased)).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), WEBHOOK_KEY)).toBeNull();
  await expect(page.getByLabel(UI.crmAddressLabel)).toHaveValue("");

  expect(seen.outside, "requests to other hosts").toEqual([]);
  // The expected lines: the browser's own notes on the 500 answer and on the aborted request.
  expect(seen.problems.filter((p) => !/500|ERR_FAILED/.test(p))).toEqual([]);
});

test("the address can be set, checked and removed in Settings, and nothing is sent by that", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const arrived = await hook(page, () => 200);
  await page.goto("/settings", { waitUntil: "networkidle" });
  const address = page.getByLabel(UI.crmAddressLabel);
  await expect(page.getByText(UI.settingsCrmNote)).toBeVisible();
  await address.fill("http://hooks.example.com/webhook/invented-path");
  await page.getByRole("button", { name: UI.settingsSave }).click();
  await expect(page.getByRole("alert").filter({ hasText: UI.crmNotHttps })).toBeVisible();
  await accessible(page);
  await address.fill(HOOK);
  await page.getByRole("button", { name: UI.settingsSave }).click();
  await expect(page.getByText(UI.settingsSaved)).toBeVisible();
  await page.reload({ waitUntil: "networkidle" });
  await expect(address).toHaveValue(HOOK);
  await page.getByRole("button", { name: UI.settingsForget }).click();
  await expect(page.getByText(UI.settingsForgotten)).toBeVisible();
  await expect(address).toHaveValue("");
  expect(await page.evaluate((key) => localStorage.getItem(key), WEBHOOK_KEY)).toBeNull();
  expect(arrived).toHaveLength(0);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

// The server of these tests runs on this computer, so an http address on this computer is accepted. n8n is a MOCKED ROUTE here.
test("on a page of this computer, an http://localhost address is explained, accepted and sent to", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const arrived: string[] = [];
  await page.route("http://localhost:5678/**", async (route: Route) => {
    const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    arrived.push(route.request().postData() ?? "");
    return route.fulfill({ status: 200, headers: cors, body: "ok" });
  });
  await page.goto("/settings", { waitUntil: "networkidle" });
  await expect(page.getByText(UI.crmLocalNote)).toBeVisible();
  await accessible(page);

  const { sendButton } = await pickTwo(page);
  await sendButton.click();
  await expect(page.getByText(UI.crmLocalNote)).toBeVisible();
  await page.getByLabel(UI.crmAddressLabel).fill("http://localhost:5678/webhook-test/invented-path");
  await page.getByRole("button", { name: UI.crmContinue }).click();
  const question = page.getByRole("group", { name: UI.crmSend });
  await expect(question).toContainText(fill(UI.crmAsk, { host: "localhost:5678", count: 2, drafts: 1 }));
  await question.getByRole("button", { name: UI.crmYes }).click();
  await expect(page.getByText(fill(UI.crmSent, { host: "localhost:5678", count: 2 }))).toBeVisible();
  expect(arrived).toHaveLength(1);
  expect(JSON.parse(arrived[0]).source).toBe("pipefinch");

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("'Cancel' sends nothing", async ({ page }) => {
  const arrived = await hook(page, () => 200);
  const { sendButton } = await pickTwo(page);
  await sendButton.click();
  await page.getByLabel(UI.crmAddressLabel).fill(HOOK);
  await page.getByRole("button", { name: UI.crmContinue }).click();
  await page.getByRole("group", { name: UI.crmSend }).getByRole("button", { name: UI.cancel }).click();
  await expect(page.getByRole("group", { name: UI.crmSend })).toHaveCount(0);
  expect(arrived).toHaveLength(0);
});
