import type { DraftInput } from "../email/draftTypes";
import { formToIcp, proposalToForm } from "../icp/form";
import type { Lead } from "../leads/types";
import { TEST_BUSINESSES } from "./businesses";

// INVENTED CASES for the email eval: two invented people, each with one of the test businesses as the seller.

function seller(id: "T1" | "T2"): Pick<DraftInput, "icp" | "sellerDescription"> {
  const example = TEST_BUSINESSES.find((e) => e.id === id)!;
  const read = formToIcp(proposalToForm(example.proposal));
  if (!read.ok) throw new Error(`the example ${id} is incomplete`);
  return { icp: read.icp, sellerDescription: example.description };
}

export const WAREHOUSE_LEAD: Lead = {
  person: { fullName: "Jane Sample", firstName: "Jane", lastName: "Sample", jobTitle: "Head of Operations", role: "operations", levels: ["director"] },
  company: { name: "Kestrel Sample Logistics", domain: "kestrel.example.com", sizeRange: "201-500", industry: "logistics and supply chain", hqCountry: "germany", hqCity: "hamburg" },
  source: "demo",
};

export const BAKERY_LEAD: Lead = {
  person: { fullName: "Max Muster", firstName: "Max", lastName: "Muster", jobTitle: "Geschäftsführer", role: "operations", levels: ["owner", "cxo"] },
  company: { name: "Bäckerei Beispiel", domain: "baeckerei.example.net", sizeRange: "11-50", industry: "food & beverages", hqCountry: "germany", hqCity: "leipzig" },
  source: "demo",
};

export type EmailCase = DraftInput & { id: string };

export const warehouseCase = (language: DraftInput["language"]): EmailCase => ({ id: `warehouse-${language}`, lead: WAREHOUSE_LEAD, language, ...seller("T2") });
export const bakeryCase = (language: DraftInput["language"]): EmailCase => ({ id: `bakery-${language}`, lead: BAKERY_LEAD, language, ...seller("T1") });

/** The saved answers of fixtures/groq, the case each answers, and whether our checks must let it through. */
export const SAVED_EMAILS: { file: string; input: EmailCase; accepted: boolean }[] = [
  { file: "email-good-en", input: warehouseCase("en"), accepted: true },
  { file: "email-good-de", input: bakeryCase("de"), accepted: true },
  { file: "email-made-up-fact", input: warehouseCase("en"), accepted: false },
  { file: "email-banned-phrase", input: bakeryCase("de"), accepted: false },
];

/** What a real run asks: both people, both languages. */
export const REAL_CASES: EmailCase[] = [warehouseCase("en"), warehouseCase("de"), bakeryCase("de"), bakeryCase("en")];
