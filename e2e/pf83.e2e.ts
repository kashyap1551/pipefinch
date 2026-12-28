import { expect, test } from "@playwright/test";
import { UI } from "../app/wording";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { NOT_ENOUGH } from "../lib/icp/proposal";
import { SITE_NOTES } from "../lib/icp/messages";
import { accessible, confirmExample, goTo, openMore, serverAiOn } from "./helpers";

// PF-83: your own company, and the companies to leave out. On a computer and on a phone (the two projects). The test server has
// data and AI off and the demo leads are invented: nothing leaves the machine, and the AI's answers are made here, in the browser.

const US = EXAMPLE_LEADS.US;
const countAt = (domains: string[]) => US.filter((l) => domains.includes(l.company.domain ?? "")).length;
/** The invented Sample Freight, typed the way a person would: capitals, no "Inc.", and an address with www and a path. */
const OWN = { name: "SAMPLE FREIGHT", website: "https://www.samplefreight.example.com/about" };
/** Typed as a name, a name with a legal word, and an address. */
const LEAVE_OUT = "Test Cartage\nexamplelogistics.example.net";

test("Find leads has the two fields and the leave-out list, labelled, with no sideways scroll or axe finding", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await openMore(page);
  for (const label of [UI.companyNameLabel, UI.companyWebsiteLabel, UI.leaveOutLabel]) await expect(page.getByLabel(label)).toBeVisible();
  await expect(page.getByText(UI.companyNote)).toBeVisible();
  await expect(page.getByText(UI.leaveOutNote)).toBeVisible();
  // Nothing is required: the description's own button still works without them.
  await accessible(page);
  await page.getByLabel(UI.companyNameLabel).fill(OWN.name);
  await page.getByLabel(UI.leaveOutLabel).fill(LEAVE_OUT);
  await accessible(page);
});

test("a lead of your own company, or of a company on your list, is left out with its reason and a count", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await openMore(page);
  await page.getByLabel(UI.companyNameLabel).fill(OWN.name);
  await page.getByLabel(UI.companyWebsiteLabel).fill(OWN.website);
  await page.getByLabel(UI.leaveOutLabel).fill(LEAVE_OUT);
  await confirmExample(page, "US");

  const own = countAt(["samplefreight.example.com"]);
  const list = countAt(["examplelogistics.example.net", "testcartage.example.org"]);
  expect(own).toBeGreaterThan(0);
  expect(list).toBeGreaterThan(0);

  await expect(page.getByRole("heading", { name: UI.excludedByYours })).toBeVisible();
  await expect(page.getByTestId("left-out-own")).toHaveText(UI.leftOutCount.replace("{n}", String(own)).replace("{reason}", UI.reasonOwn));
  await expect(page.getByTestId("left-out-list")).toHaveText(UI.leftOutCount.replace("{n}", String(list)).replace("{reason}", UI.reasonList));
  // Each left-out lead says its own reason, and none of them is in the ranked table.
  const excluded = page.getByRole("list", { name: UI.excludedByYours });
  await expect(excluded.getByText(`${UI.reasonOwn}:`)).toHaveCount(own);
  await expect(excluded.getByText(`${UI.reasonList}:`)).toHaveCount(list);
  const ranked = (await page.locator("button[data-name]").allInnerTexts()).map((text) => text.trim());
  const gone = US.filter((l) => ["samplefreight.example.com", "examplelogistics.example.net", "testcartage.example.org"].includes(l.company.domain ?? "")).map((l) => l.person.fullName);
  for (const name of gone) expect(ranked).not.toContain(name);
  expect(ranked).toContain("Avery Test");
  await accessible(page);
});

test("a list that leaves nobody out says nothing about it", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
  await expect(page.getByTestId("left-out-own")).toHaveCount(0);
  await expect(page.getByTestId("left-out-list")).toHaveCount(0);
});

test("a website that is not a web address is refused before anything is searched", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await page.getByLabel(UI.exampleLabel).selectOption("US");
  await openMore(page);
  await page.getByLabel(UI.companyWebsiteLabel).fill("my company");
  await page.getByRole("button", { name: UI.confirm }).click();
  await expect(page.getByRole("alert").filter({ hasText: UI.websiteBad })).toBeVisible();
  await expect(page).toHaveURL(/\/start/);
  await page.getByLabel(UI.companyWebsiteLabel).fill("");
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
});

test("the words are kept with the saved list, in this browser, and the fields still hold them on the way back", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await openMore(page);
  await page.getByLabel(UI.companyNameLabel).fill(OWN.name);
  await page.getByLabel(UI.leaveOutLabel).fill(LEAVE_OUT);
  await confirmExample(page, "US");
  const kept = await page.evaluate(() => localStorage.getItem("pipefinch.workspace.v1"));
  expect(kept).toContain(OWN.name);
  expect(kept).toContain("Test Cartage");
  expect(kept).toContain('"why":"own"');
  expect(kept).toContain('"why":"list"');
  // Back on Find leads by the menu, with the same page still open, the fields hold what was typed.
  await goTo(page, UI.findHeading);
  await expect(page.getByLabel(UI.companyNameLabel)).toHaveValue(OWN.name);
  await expect(page.getByLabel(UI.leaveOutLabel)).toHaveValue(LEAVE_OUT);
});

test.describe("with AI on, a website is sent and its quotes are shown", () => {
  const description = "We sell invented route planning software to mid-sized hauliers in the United States.";
  const page1 = "https://www.example.com/about";
  const proposal = {
    industries: { values: ["logistics and supply chain"], evidence: "We route trucks for logistics firms.", from: page1 },
    sizeBands: { values: ["201-500"], evidence: "mid-sized" },
    hqCountries: { values: ["united states"], evidence: "in the United States" },
    buyers: { values: [{ role: "operations", levels: ["director"] }], evidence: NOT_ENOUGH },
    exclusions: { values: [], evidence: NOT_ENOUGH },
    notes: "",
  };

  test("the website is in the request, the pages read are named, and a quote from a page says so", async ({ page }) => {
    await serverAiOn(page);
    const bodies: string[] = [];
    await page.route("**/api/profile", (route) => {
      bodies.push(route.request().postData() ?? "");
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, proposal, unsupported: [], site: { state: "read", pages: [{ url: "https://www.example.com/", kind: "home" }, { url: page1, kind: "about" }] } }) });
    });
    await page.goto("/start", { waitUntil: "networkidle" });
    await page.getByLabel(UI.descriptionLabel).fill(description);
    await openMore(page);
    await page.getByLabel(UI.companyWebsiteLabel).fill("https://www.example.com");
    await expect(page.getByText(UI.companySiteNote)).toBeVisible();
    await page.getByRole("button", { name: UI.suggest }).click();
    const note = page.getByTestId("site-note");
    await expect(note).toContainText(SITE_NOTES.read.replace("{n}", "2"));
    await expect(note).toContainText(page1);
    await expect(page.getByText(`${UI.fromWebsite}:`)).toBeVisible();
    expect(JSON.parse(bodies[0])).toEqual({ description, website: "https://www.example.com" });
    await accessible(page);
  });

  test("no website field, no website in the request", async ({ page }) => {
    await serverAiOn(page);
    const bodies: string[] = [];
    await page.route("**/api/profile", (route) => {
      bodies.push(route.request().postData() ?? "");
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, proposal: { ...proposal, industries: { ...proposal.industries, from: undefined } }, unsupported: [] }) });
    });
    await page.goto("/start", { waitUntil: "networkidle" });
    await page.getByLabel(UI.descriptionLabel).fill(description);
    await page.getByRole("button", { name: UI.suggest }).click();
    await expect(page.getByRole("heading", { name: UI.proposalHeading })).toBeVisible();
    expect(JSON.parse(bodies[0])).toEqual({ description });
    await expect(page.getByTestId("site-note")).toHaveCount(0);
    await expect(page.getByText(`${UI.fromWebsite}:`)).toHaveCount(0);
  });

  test("a website that could not be read is said so, and the description's profile is still there to confirm", async ({ page }) => {
    await serverAiOn(page);
    await page.route("**/api/profile", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, proposal: { ...proposal, industries: { ...proposal.industries, from: undefined } }, unsupported: [], site: { state: "unread", why: "unreadable" } }) }),
    );
    await page.goto("/start", { waitUntil: "networkidle" });
    await page.getByLabel(UI.descriptionLabel).fill(description);
    await openMore(page);
    await page.getByLabel(UI.companyWebsiteLabel).fill("nothere.example.com");
    await page.getByRole("button", { name: UI.suggest }).click();
    await expect(page.getByTestId("site-note")).toHaveText(SITE_NOTES.unreadable);
    await expect(page.getByRole("button", { name: UI.confirm })).toBeVisible();
    await accessible(page);
  });
});
