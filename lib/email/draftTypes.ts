import type { Icp } from "../icp/types";
import { leadField, type Lead, type LeadFieldPath } from "../leads/types";

// What a first email is made from and what it is made of. Pure; safe to load in the browser.

export const LANGUAGES = ["en", "de"] as const;
export type Language = (typeof LANGUAGES)[number];

/**
 * The facts about a lead that an email may rest on, and the ONLY fields of the record that reach the AI: no email address, no
 * profile link, no web address, no dates. The one exception, since PF-36: `person.startedInRole`, the month and year a person
 * started in their role, only for a lead that is new in role (lib/email/months.ts).
 */
export const DRAFT_FIELDS = [
  "person.fullName",
  "person.firstName",
  "person.lastName",
  "person.jobTitle",
  "person.role",
  "person.levels",
  "person.startedInRole",
  "company.name",
  "company.sizeRange",
  "company.industry",
  "company.hqCountry",
  "company.hqCity",
] as const satisfies readonly (LeadFieldPath | "person.startedInRole")[];

export type DraftField = (typeof DRAFT_FIELDS)[number];

export type FactUsed = { fieldPath: DraftField; value: string };
export type Draft = { subject: string; body: string; factsUsed: FactUsed[] };

export type DraftInput = { lead: Lead; icp: Icp; sellerDescription: string; language: Language };

/** A record's value as a fact is written: the value itself, a list joined. null when the record does not say, or the field is not a fact. */
export function factValue(lead: Lead, fieldPath: string): string | null {
  if (!(DRAFT_FIELDS as readonly string[]).includes(fieldPath)) return null;
  // Not a field of the record: only a draft request carries it (leadForDraft).
  if (fieldPath === "person.startedInRole") return lead.person.startedInRole ?? null;
  const { value } = leadField(lead, fieldPath as LeadFieldPath);
  const text = Array.isArray(value) ? value.join(", ") : value;
  return text || null;
}
