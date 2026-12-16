import { expect, test } from "@playwright/test";
import { CASE_STUDY_URL, CONTACT_EMAIL, UI } from "../app/wording";
import { accessible, confirmExample, openLead, ownerSummary, panel } from "./helpers";

// PF-97: the footer on every page, where the access code is to be had, plain names for the record's fields, and a draft that opens with
// what the research found. Computer and phone. AI and data are off in the server: a draft here is a prepared one or the template.

test("the footer says who built it and links the case study, on every page", async ({ page }) => {
  for (const path of ["/", "/start", "/plans", "/privacy", "/settings", "/outreach", "/workspace", "/import"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    const footer = page.getByRole("contentinfo");
    await expect(footer, path).toContainText(`${UI.footerBuiltBy} ·`);
    const link = footer.getByRole("link", { name: UI.footerCaseStudy, exact: true });
    await expect(link, path).toHaveAttribute("href", CASE_STUDY_URL);
    await expect(link, path).toHaveAttribute("target", "_blank");
    await expect(link, path).toHaveAttribute("rel", /noopener/);
  }
  await page.goto("/start?example=US", { waitUntil: "networkidle" });
  await accessible(page);
});

test("the access-code box says where the code is to be had, with the address as a link", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await ownerSummary(page).click();
  await expect(page.getByText(UI.ownerWhere, { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: CONTACT_EMAIL, exact: true })).toHaveAttribute("href", `mailto:${CONTACT_EMAIL}`);
  await accessible(page);
});

test("a lead's panel and a draft name the record's fields in plain words; the paths are only inside Show the record", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
  await openLead(page, "Casey Demo");
  const open = panel(page);
  await expect(open).toBeVisible();
  expect(await open.innerText()).not.toMatch(/\b(person|company)\.[a-zA-Z]+/);
  await open.getByRole("button", { name: UI.draftEmail }).click();
  await expect(open.getByRole("heading", { name: /Email draft for/ })).toBeVisible();
  const facts = open.getByRole("list", { name: UI.draftFacts });
  await expect(facts).toContainText("Company: Test Cartage Co.");
  expect(await open.innerText()).not.toMatch(/\b(person|company)\.[a-zA-Z]+/);
  await open.getByText(UI.showRecord, { exact: true }).click();
  await expect(open).toContainText(/Job title: .* \(person\.jobTitle\)/);
});

test("a draft for a lead with no prepared draft starts from the company's own words, and greets by first name", async ({ page }) => {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
  await openLead(page, "Casey Demo");
  const open = panel(page);
  await open.getByRole("button", { name: UI.draftEmail }).click();
  await expect(open.getByRole("heading", { name: /Email draft for/ })).toBeVisible();
  const body = await open.locator("p[lang=en]").last().innerText();
  expect(body.startsWith("Hello Casey,")).toBe(true);
  expect(body).toContain("Your website says: “We are hiring a business development representative to sell our new tanker service.”");
});
