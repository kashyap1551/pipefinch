import { expect, test, type Locator, type Page } from "@playwright/test";
import { UI } from "../app/wording";
import { fill } from "../app/fill";
import { DEMO_ANSWERS } from "../lib/demo/researchAnswers";
import { RESEARCH_MESSAGES } from "../lib/research/messages";
import { accessible, apiRequests, closeLead, confirmExample, openLead, watch } from "./helpers";

// PF-73: company research in a lead's panel. On the invented companies it is a saved example, made in the browser. Run at 1280 by
// 800 and at 390 by 844.

const freight = DEMO_ANSWERS["samplefreight.example.com"];
const button = (panel: Locator) => panel.getByRole("button", { name: UI.researchButton });
const section = (panel: Locator) => panel.locator("[data-research]");

async function openExample(page: Page) {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
}

test("a lead's research shows the score, the reasons in the company's words and the brief, and sends nothing", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  await openExample(page);
  const asked = apiRequests(page);
  const panel = await openLead(page, "Alex Sample");
  await button(panel).click();

  const research = section(panel);
  const score = research.getByRole("heading", { name: fill(UI.researchScore, { score: 10 }) });
  await expect(score).toBeVisible();
  await expect(research.getByText(UI.researchSaved)).toBeInViewport();
  await expect(research.getByText(UI.signalHiringSales).first()).toBeVisible();
  await expect(research.getByText(freight.signals.signals[0].quote).first()).toBeVisible();
  for (const question of freight.brief.questions) await expect(research.getByText(question)).toBeVisible();
  await expect(button(panel)).toHaveCount(0);

  // The quote behind a sentence of the brief opens where it was pressed.
  await research.getByText(UI.briefSource).first().click();
  await expect(research.getByText(`“${freight.brief.whatTheyDo[0].quote}”`)).toBeVisible();

  await accessible(page);
  expect(asked, "nothing is sent for an invented company").toEqual([]);
  expect(seen.outside).toEqual([]);
  expect(seen.problems).toEqual([]);
});

test("the research is still there when the panel is closed and opened again", async ({ page }) => {
  await openExample(page);
  let panel = await openLead(page, "Alex Sample");
  await button(panel).click();
  await expect(section(panel).getByRole("heading", { name: UI.briefHeading })).toBeVisible();
  await closeLead(page);
  panel = await openLead(page, "Alex Sample");
  await expect(section(panel).getByRole("heading", { name: UI.briefHeading })).toBeVisible();
});

test("a note about wrong research is saved in the browser", async ({ page }) => {
  await openExample(page);
  let panel = await openLead(page, "Alex Sample");
  await button(panel).click();
  await section(panel).getByRole("button", { name: UI.reportResearch }).click();
  const save = section(panel).getByRole("button", { name: UI.researchSaveNote });
  await expect(save).toBeDisabled();
  await expect(section(panel).getByLabel(UI.researchWrongNote)).toBeFocused();
  await expect(section(panel).getByLabel(UI.researchWrongNote)).toBeInViewport();
  await section(panel).getByLabel(UI.researchWrongNote).fill("The terminal in Toledo has closed.");
  await save.click();
  await expect(section(panel).getByText(UI.researchNoteSaved)).toBeInViewport();

  await page.reload({ waitUntil: "networkidle" });
  panel = await openLead(page, "Alex Sample");
  await button(panel).click();
  await section(panel).getByRole("button", { name: UI.reportResearch }).click();
  await expect(section(panel).getByLabel(UI.researchWrongNote)).toHaveValue("The terminal in Toledo has closed.");
});

test("an imported lead with a website: on a server with AI off, the button says so", async ({ page }) => {
  await openExample(page);
  const asked = apiRequests(page);
  // The test server has data and AI off. The answer of the route is what a visitor of such a server sees.
  const response = await page.request.post("/api/research", {
    data: { lead: { person: { fullName: "Jane Sample", firstName: "Jane", lastName: "Sample", jobTitle: "Head of Operations", role: "operations", levels: ["director"] }, company: { name: "Sample Freight", domain: "samplefreight.example.com", sizeRange: null, industry: null, hqCountry: null }, source: "csv" }, sellerDescription: "We sell invented route-planning software." },
  });
  expect(response.status()).toBe(503);
  expect((await response.json()).error.message).toBe(RESEARCH_MESSAGES.ai_off);
  expect(asked).toEqual([]);
});
