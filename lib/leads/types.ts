import { z } from "zod";
import { SIZE_BANDS } from "./vocab";

// The provider-neutral lead record. `null` means "the source did not say": it is never filled with a guess.

export const LEAD_SOURCES = ["pdl", "hunter", "csv", "demo"] as const;
export const EMAIL_STATUSES = ["verified", "guessed", "unknown"] as const;

const sourceSchema = z.enum(LEAD_SOURCES);
const text = z.string().min(1);
// A year, a month or a day: providers do not always know more.
const partialDate = z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/);

export const emailSchema = z.strictObject({
  address: z.email(),
  status: z.enum(EMAIL_STATUSES),
  source: sourceSchema,
});

export const personSchema = z.strictObject({
  fullName: text,
  firstName: text.nullable(),
  lastName: text.nullable(),
  jobTitle: text.nullable(),
  role: text.nullable(),
  levels: z.array(text),
  linkedinUrl: z.url().optional(),
  /**
   * PF-36: set only on the copy of a lead a draft request carries (lib/email/draftRequest.ts), and only when the ranking calls the lead
   * "New in role": the month and year the job started, "October 2026". A provider or a file never gives it.
   */
  startedInRole: z.string().regex(/^(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/).optional(),
});

export const companySchema = z.strictObject({
  name: text,
  domain: text.nullable(),
  sizeRange: z.enum(SIZE_BANDS).nullable(),
  industry: text.nullable(),
  /** The company's headquarters country. NOT where the person lives. */
  hqCountry: text.nullable(),
  hqCity: text.optional(),
  linkedinUrl: z.url().optional(),
});

export const leadSchema = z.strictObject({
  person: personSchema,
  company: companySchema,
  jobStartDate: partialDate.optional(),
  lastVerified: partialDate.optional(),
  email: emailSchema.optional(),
  source: sourceSchema,
});

export type LeadSource = (typeof LEAD_SOURCES)[number];
export type EmailStatus = (typeof EMAIL_STATUSES)[number];
export type LeadEmail = z.infer<typeof emailSchema>;
export type Lead = z.infer<typeof leadSchema>;

// Every field a reason may rest on. A reason names one of these, so the user can check it against the record.
export const LEAD_FIELD_PATHS = [
  "person.fullName",
  "person.firstName",
  "person.lastName",
  "person.jobTitle",
  "person.role",
  "person.levels",
  "person.linkedinUrl",
  "company.name",
  "company.domain",
  "company.sizeRange",
  "company.industry",
  "company.hqCountry",
  "company.hqCity",
  "company.linkedinUrl",
  "jobStartDate",
  "lastVerified",
  "email.address",
  "email.status",
  "email.source",
  "source",
] as const;

export type LeadFieldPath = (typeof LEAD_FIELD_PATHS)[number];
export type LeadFieldValue = string | string[] | null;

export function leadField(lead: Lead, path: LeadFieldPath): { path: LeadFieldPath; value: LeadFieldValue } {
  let value: unknown = lead;
  for (const key of path.split(".")) value = (value as Record<string, unknown> | undefined)?.[key];
  return { path, value: (value as LeadFieldValue | undefined) ?? null };
}

/** True when the record really says something at this path, so a reason may rest on it. */
export function hasLeadField(lead: Lead, path: LeadFieldPath): boolean {
  const { value } = leadField(lead, path);
  return value !== null && value.length > 0;
}
