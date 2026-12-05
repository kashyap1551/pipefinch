import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { UI } from "../app/wording";
import { preparedSchema } from "../lib/demo/prepared";
import { leadForDraft } from "../lib/email/draftRequest";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { templateDraft } from "../lib/email/template";
import { accessible, apiRequests, closeLead, confirmExample, goTo, openLead, panel, watch } from "./helpers";

// A demo lead with a draft prepared in advance (PF-17). This server's build shows the two HAND-WRITTEN drafts of
// fixtures/demo/preparedDrafts.json (playwright.config.ts): no AI wrote them. Every person here is invented.

const invented = preparedSchema.parse(JSON.parse(readFileSync("fixtures/demo/preparedDrafts.json", "utf8")));
const english = invented.find((e) => e.language === "en")!;
const german = invented.find((e) => e.language === "de")!;
const nameIn = (leadId: string) => leadId.split("|")[0];

for (const theme of ["light", "dark"] as const) {
  test.describe(theme, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
    });

    test("a demo lead with a prepared draft shows it under its label, and nothing is asked", async ({ page, baseURL }) => {
      const seen = watch(page, baseURL!);
      await seen.start();
      const asked = apiRequests(page);
      await page.goto("/start", { waitUntil: "networkidle" });
      await confirmExample(page, "UK");

      const name = nameIn(english.leadId);
      const open = await openLead(page, name);
      await open.getByRole("button", { name: UI.draftEmail }).click();
      const draft = open.getByRole("region", { name: `${UI.draftHeading} ${name}` });
      await expect(draft).toContainText(`${UI.draftPrepared} ${UI.draftReadIt}`);
      await expect(draft).toContainText(english.subject);
      await expect(draft).toContainText("Would a 15-minute call next week be useful?");
      await expect(draft.getByText(UI.consentNote)).toBeVisible();
      await expect(draft.getByRole("list", { name: UI.draftFacts }).getByRole("listitem")).toHaveCount(english.factsUsed.length);
      await expect(draft).not.toContainText(UI.draftTemplate);
      await accessible(page);
      expect(
        asked.map((a) => a.path),
        "only the search: no draft was asked for",
      ).toEqual(["/api/search"]);

      // The other language has none: the template, asked for as before.
      await open.getByRole("radio", { name: UI.langDe }).check();
      await open.getByRole("button", { name: UI.draftEmail }).click();
      await expect(draft).toContainText(`${UI.draftTemplate} ${UI.draftAiOff}`);
      await expect(draft).not.toContainText(UI.draftPrepared);
      expect(asked.map((a) => a.path)).toEqual(["/api/search", "/api/draft"]);
      await closeLead(page);

      // The saved draft keeps its label.
      await goTo(page, UI.navSaved);
      const saved = page.getByRole("region", { name: `${UI.savedDraftFor} ${name} (${UI.langEn})` });
      await expect(saved).toContainText(UI.draftPrepared);
      await expect(saved).toContainText(english.subject);
      await accessible(page);

      expect(seen.outside, "requests to other hosts").toEqual([]);
      expect(seen.problems, "console errors and page errors").toEqual([]);
    });

    test("German too; a demo lead without one gets the template", async ({ page, baseURL }) => {
      const seen = watch(page, baseURL!);
      await seen.start();
      const asked = apiRequests(page);
      await page.goto("/start", { waitUntil: "networkidle" });
      await confirmExample(page, "DE");

      const name = nameIn(german.leadId);
      await openLead(page, name);
      await panel(page).getByRole("radio", { name: UI.langDe }).check();
      await panel(page).getByRole("button", { name: UI.draftEmail }).click();
      const draft = panel(page).getByRole("region", { name: `${UI.draftHeading} ${name}` });
      await expect(draft).toContainText(UI.draftPrepared);
      await expect(draft).toContainText(german.subject);
      await accessible(page);
      expect(asked.map((a) => a.path)).toEqual(["/api/search"]);
      await closeLead(page);

      const other = EXAMPLE_LEADS.DE.find((l) => !invented.some((e) => e.leadId.startsWith(`${l.person.fullName}|`)))!;
      const open = await openLead(page, other.person.fullName);
      await open.getByRole("button", { name: UI.draftEmail }).click();
      const plain = open.getByRole("region", { name: `${UI.draftHeading} ${other.person.fullName}` });
      await expect(plain).toContainText(`${UI.draftTemplate} ${UI.draftAiOff}`);
      await expect(plain).toContainText(templateDraft(leadForDraft(other), "en").subject);
      expect(asked.map((a) => a.path)).toEqual(["/api/search", "/api/draft"]);

      expect(seen.outside, "requests to other hosts").toEqual([]);
      expect(seen.problems, "console errors and page errors").toEqual([]);
    });
  });
}
