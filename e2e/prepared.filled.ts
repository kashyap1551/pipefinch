import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { UI } from "../app/wording";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLE_IDS } from "../lib/demo/examples";
import { preparedSchema } from "../lib/demo/prepared";
import { accessible, apiRequests, closeLead, confirmExample, openLead, panel, watch } from "./helpers";

// The demo with the REAL prepared drafts (PF-18; playwright.filled.config.ts). Every demo lead, in every language that was
// prepared for it: the draft of the file under its label with nothing asked, or the template. Every person here is invented.

const file = preparedSchema.parse(JSON.parse(readFileSync("lib/demo/preparedDrafts.json", "utf8")));
const draftOf = (name: string, language: "en" | "de") => file.find((e) => e.leadId.startsWith(`${name}|`) && e.language === language);
/** One English and one German draft, photographed for the reviewer (e2e/screenshots is not committed). */
const PHOTOGRAPHED = ["Alex Sample en", "Max Muster de"];

for (const theme of ["light", "dark"] as const) {
  for (const id of EXAMPLE_IDS) {
    test(`${theme}: every ${id} lead shows its prepared draft or the template`, async ({ page, baseURL }, info) => {
      test.setTimeout(180_000);
      await page.emulateMedia({ colorScheme: theme });
      const seen = watch(page, baseURL!);
      await seen.start();
      const asked = apiRequests(page);
      await page.goto("/start", { waitUntil: "networkidle" });
      await confirmExample(page, id);

      const scanned = { prepared: 0, template: 0 };
      const shown = { en: 0, de: 0 };
      let templates = 0;
      for (const lead of EXAMPLE_LEADS[id]) {
        const name = lead.person.fullName;
        const open = await openLead(page, name);
        for (const language of id === "DE" ? (["en", "de"] as const) : (["en"] as const)) {
          await open.getByRole("radio", { name: language === "en" ? UI.langEn : UI.langDe }).check();
          await open.getByRole("button", { name: UI.draftEmail }).click();
          const draft = panel(page).getByRole("region", { name: `${UI.draftHeading} ${name}` });
          const entry = draftOf(name, language);
          if (entry) {
            await expect(draft).toContainText(`${UI.draftPrepared} ${UI.draftReadIt}`);
            await expect(draft).toContainText(entry.subject);
            await expect(draft).toContainText(entry.body);
            shown[language]++;
          } else {
            await expect(draft).toContainText(`${UI.draftTemplate} ${UI.draftAiOff}`);
            await expect(draft).not.toContainText(UI.draftPrepared);
            templates++;
          }
          const kind = entry ? "prepared" : "template";
          if (!scanned[kind]++) await accessible(page);
          if (entry && PHOTOGRAPHED.includes(`${name} ${language}`)) {
            await accessible(page);
            await draft.scrollIntoViewIfNeeded();
            await page.screenshot({ path: `e2e/screenshots/pf-18/${name.replace(/ /g, "-")}-${language}-${info.project.name}-${theme}.png` });
          }
        }
        await closeLead(page);
      }

      console.log(`${info.project.name} ${theme} ${id}: shown en ${shown.en}, de ${shown.de}; templates ${templates}`);
      expect(shown.en + shown.de).toBe(file.filter((e) => EXAMPLE_LEADS[id].some((l) => e.leadId.startsWith(`${l.person.fullName}|`))).length);
      expect(asked.filter((a) => a.path === "/api/draft"), "a draft is asked for only where none is prepared").toHaveLength(templates);
      expect(seen.outside, "requests to other hosts").toEqual([]);
      expect(seen.problems, "console errors and page errors").toEqual([]);
    });
  }
}
