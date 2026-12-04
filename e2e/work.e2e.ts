import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { UI } from "../app/wording";
import { ACCESS_HEADER } from "../lib/access/header";
import { EXPORT_HEADERS } from "../lib/csv/export";
import { IMPORT_MESSAGES } from "../lib/csv/messages";
import { demoEmail } from "../lib/demo/emails";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLES, type ExampleId } from "../lib/demo/examples";
import { leadForDraft } from "../lib/email/draftRequest";
import { templateDraft } from "../lib/email/template";
import { formToIcp, proposalToForm } from "../lib/icp/form";
import { PROVIDER_MESSAGES } from "../lib/providers/messages";
import { rankLeads } from "../lib/ranking/rank";
import { APP_MESSAGES } from "../lib/search/messages";
import { E2E_ACCESS_CODE } from "../playwright.config";
import { accessible, apiRequests, bulkBar, closeLead, confirmExample, goTo, names, openLead, panel, rowsOf, tick, watch } from "./helpers";

// The working screens, with data and AI switched off in the server. Every person here is invented.

function ranking(id: ExampleId) {
  const read = formToIcp(proposalToForm(EXAMPLES.find((e) => e.id === id)!.proposal));
  if (!read.ok) throw new Error("the example should be complete");
  return rankLeads(EXAMPLE_LEADS[id], read.icp);
}

async function download(page: Page) {
  const [file] = await Promise.all([page.waitForEvent("download"), bulkBar(page).getByRole("button", { name: UI.download }).click()]);
  return { name: file.suggestedFilename(), text: readFileSync(await file.path(), "utf8") };
}

test("example → profile → leads → panel → email → draft (template) → tick → export CSV", async ({ page, context, baseURL }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);

  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "DE");

  const { ranked } = ranking("DE");
  const rows = rowsOf(page, UI.listName);
  await expect(rows).toHaveCount(ranked.length);
  // Nothing is ticked: no bar. No panel is open: nothing can be done with a person.
  await expect(bulkBar(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: UI.findEmail })).toHaveCount(0);
  await expect(page.getByRole("button", { name: UI.draftEmail })).toHaveCount(0);

  const { lead } = ranked[0];
  const name = lead.person.fullName;
  const open = await openLead(page, name);

  // A demo lead's address is invented and does not load: words, no link. (A real lead's link: below, and e2e/polish.e2e.ts.)
  await expect(open.getByText(UI.linkedinInvented, { exact: true })).toBeVisible();
  await expect(open.getByRole("link", { name: UI.linkedin })).toHaveCount(0);

  // By each button that sends data, one line that says what, with the way to the whole of it.
  await expect(open.getByText(UI.lookupNotice)).toBeVisible();
  await expect(open.getByText(UI.draftNotice)).toBeVisible();
  await expect(open.getByRole("link", { name: UI.whatSent }).first()).toHaveAttribute("href", "/privacy");

  const email = demoEmail(lead)!;
  await open.getByRole("button", { name: UI.findEmail }).click();
  await expect(open.getByText(UI.emailInvented)).toBeVisible();
  await expect(open.getByText(email.found ? email.email.address : PROVIDER_MESSAGES.hunter.no_match)).toBeVisible();

  await open.getByRole("radio", { name: UI.langDe }).check();
  await open.getByRole("button", { name: UI.draftEmail }).click();
  const draft = open.getByRole("region", { name: `${UI.draftHeading} ${name}` });
  const template = templateDraft(leadForDraft(lead), "de");
  await expect(draft).toContainText(`${UI.draftTemplate} ${UI.draftAiOff}`);
  await expect(draft).toContainText(template.subject);
  await expect(draft.getByText(UI.consentNote)).toBeVisible();
  await expect(draft.getByRole("list", { name: UI.draftFacts }).getByRole("listitem")).toHaveCount(template.factsUsed.length);
  await accessible(page);

  await draft.getByRole("button", { name: UI.copy }).click();
  await expect(draft.getByText(UI.copied)).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${template.subject}\n\n${template.body}`);
  await closeLead(page);

  // The panel opened again holds what was done.
  await openLead(page, name);
  await expect(panel(page).getByRole("region", { name: `${UI.draftHeading} ${name}` })).toContainText(template.subject);
  await closeLead(page);

  const second = ranked[1].lead.person.fullName;
  await tick(page, name).check();
  await tick(page, second).check();
  await expect(bulkBar(page)).toContainText(`2 ${UI.pickedCount}`);
  await bulkBar(page).getByLabel(UI.exportTarget).selectOption("pipedrive");
  const file = await download(page);
  expect(file.name).toBe("pipefinch-pipedrive.csv");
  const lines = file.text.trimEnd().split("\r\n");
  expect(lines).toHaveLength(3);
  expect(lines[0]).toBe(`﻿${EXPORT_HEADERS.pipedrive.join(",")}`);
  expect(lines[1]).toContain(name);
  expect(lines[2]).toContain(second);
  if (email.found) expect(lines[1]).toContain(email.email.address);

  expect(
    asked.map((a) => a.path),
    "a demo lead's email is never looked up",
  ).toEqual(["/api/search", "/api/draft"]);
  for (const absent of ["linkedin", "@example", lead.company.domain!]) expect(asked[1].body).not.toContain(absent);
  expect(asked[1].headers[ACCESS_HEADER]).toBeUndefined();
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

const FILE = [
  "Full Name,Job Title,Company,Website,Industry,Company Country,Company Size,Favourite Colour",
  "Ada Sample,Operations Director,Café Beispiel Hof,hof.example.com,food production,United Kingdom,80,blue",
  "Ben Muster,Marketing Manager,Bäckerei Muster Tor,tor.example.net,food & beverages,Austria,20,red",
  ",Chef,Leer Beispiel,leer.example.org,restaurants,Germany,5,green",
].join("\r\n");

test("import → skipped rows → ranked against the confirmed profile", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);

  await page.goto("/import", { waitUntil: "networkidle" });
  await expect(page.getByText(UI.importNote)).toBeVisible();
  await accessible(page);
  await page.getByLabel(UI.importFile).setInputFiles({ name: "invented.csv", mimeType: "text/csv", buffer: Buffer.from(FILE, "utf8") });

  await expect(page.getByText(`${UI.importRead}: 2. ${UI.importSkipped}: 1.`)).toBeVisible();
  await expect(page.getByText(`${UI.importIgnored}: Favourite Colour`)).toBeVisible();
  const skipped = page.getByRole("table", { name: UI.importSkippedHeading }).getByRole("row");
  await expect(skipped).toHaveCount(2);
  await expect(skipped.nth(1)).toContainText("4");
  await expect(skipped.nth(1)).toContainText(IMPORT_MESSAGES.no_name);
  await expect(page.getByText(UI.importNeedsProfile)).toBeVisible();
  await accessible(page);
  expect(asked, "reading a file sends nothing").toEqual([]);

  // To the profile and back by the page's own links: the file is still there.
  await page.getByRole("link", { name: UI.profileLink }).click();
  await confirmExample(page, "UK");
  await expect(rowsOf(page, UI.listName)).toHaveCount(EXAMPLE_LEADS.UK.length);
  await goTo(page, UI.navImport);

  const rows = rowsOf(page, UI.importListName);
  await expect(rows).toHaveCount(2);
  await expect(names(rows).first()).toHaveText("Ada Sample");
  await expect(rows.first().getByText(UI.bandHigh, { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: UI.importProfile })).toBeVisible();

  const open = await openLead(page, "Ada Sample");
  await open.getByRole("button", { name: UI.findEmail }).click();
  await expect(open.getByText(APP_MESSAGES.email_data_off)).toBeVisible();
  await expect(open.getByText(UI.emailInvented)).toHaveCount(0);
  await accessible(page);
  await closeLead(page);

  await tick(page, "Ada Sample").check();
  const file = await download(page);
  expect(file.name).toBe("pipefinch-hubspot.csv");
  // This record has only a full name: it is split for the two name columns and the row is marked. The email stays empty.
  expect(file.text.split("\r\n")[1].startsWith("Ada,Sample,,Operations Director,,Café Beispiel Hof,hof.example.com,")).toBe(true);
  expect(file.text).toContain("food production,Ada Sample,");
  expect(file.text.split("\r\n")[1].endsWith(",from full name")).toBe(true);
  expect(file.text).not.toContain("Ben Muster");

  // The leads page shows the imported list too.
  await goTo(page, UI.navLeads);
  await expect(rowsOf(page, UI.importListName)).toHaveCount(2);

  expect(asked.map((a) => a.path)).toEqual(["/api/search", "/api/email"]);
  expect(JSON.parse(asked[1].body)).toEqual({ picked: true, lead: { firstName: "Ada", lastName: "Sample", domain: "hof.example.com" } });
  expect(seen.outside, "requests to other hosts").toEqual([]);
  // The one expected line: the browser notes that "lookup is switched off" came with status 503.
  expect(seen.problems.filter((p) => !p.includes("503"))).toEqual([]);
});

test("owner mode: the code stays in the page, goes with the requests, and a wrong one is refused", async ({ page, context, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);

  await page.goto("/start", { waitUntil: "networkidle" });
  await page.getByText(UI.ownerHeading, { exact: true }).click();
  const field = page.getByLabel(UI.ownerLabel, { exact: true });
  await expect(field).toHaveAttribute("type", "password");
  await field.fill("not-the-invented-code-000000");
  await accessible(page);
  await page.getByLabel(UI.exampleLabel).selectOption("SE");
  await page.getByRole("button", { name: UI.confirm }).click();
  await expect(page.getByRole("alert").filter({ hasText: APP_MESSAGES.wrong_access_code })).toBeVisible();

  await field.fill(E2E_ACCESS_CODE);
  await expect(page.getByLabel(UI.ownerSize)).toHaveValue("5");
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
  const rows = rowsOf(page, UI.listName); // data is off in this server, so these are demo leads, as many as asked for
  await expect(rows).toHaveCount(5);
  const { lead } = ranking("SE").ranked[0];
  const open = await openLead(page, lead.person.fullName);
  await open.getByRole("button", { name: UI.draftEmail }).click();
  await expect(open.getByRole("region", { name: `${UI.draftHeading} ${lead.person.fullName}` })).toContainText(`${UI.draftTemplate} ${UI.draftAiOff}`);
  await accessible(page);

  expect(asked.at(-1)!.headers[ACCESS_HEADER]).toBe(E2E_ACCESS_CODE);
  expect(asked.at(-1)!.body).not.toContain(E2E_ACCESS_CODE);
  const kept = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie, location.href]));
  expect(kept).not.toContain(E2E_ACCESS_CODE);
  expect(await context.cookies()).toEqual([]);

  await page.reload({ waitUntil: "networkidle" });
  await page.getByText(UI.ownerHeading, { exact: true }).click();
  await expect(page.getByLabel(UI.ownerLabel, { exact: true })).toHaveValue("");

  expect(seen.outside, "requests to other hosts").toEqual([]);
  // The one expected line: the browser notes that the wrong code came back with status 401.
  expect(seen.problems.filter((p) => !p.includes("401"))).toEqual([]);
});
