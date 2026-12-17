import type { Icp } from "../icp/types";
import type { Lead } from "../leads/types";
import type { DraftReason, Language } from "./draftTypes";
import { startedInRole } from "./months";

/**
 * The record as the page sends it for a draft: only what a draft may use stays. The email address, profile links, the company's web
 * address and the dates never leave the browser for this. The one date that does is the month and year of a start in role, and only
 * for a lead that is new in role (PF-36; `now` is the clock of that rule). Safe to load in the browser.
 */
export function leadForDraft(lead: Lead, now: Date = new Date()): Lead {
  const { person, company, source } = lead;
  const { fullName, firstName, lastName, jobTitle, role, levels } = person;
  const started = startedInRole(lead, now);
  const { name, sizeRange, industry, hqCountry, hqCity } = company;
  return { person: { fullName, firstName, lastName, jobTitle, role, levels, ...(started ? { startedInRole: started } : {}) }, company: { name, domain: null, sizeRange, industry, hqCountry, ...(hqCity ? { hqCity } : {}) }, source };
}

/**
 * What the page posts to /api/draft: the lead as `leadForDraft` makes it, the profile, the description and the language. Nothing else:
 * the user's sign-off name (lib/email/signature.ts) is added to the draft in the browser after the answer, and the route would refuse
 * a request that carried it (its body format is strict).
 */
export const draftRequestBody = (lead: Lead, icp: Icp, sellerDescription: string, language: Language, now: Date = new Date(), reason?: DraftReason | null) => ({
  lead: leadForDraft(lead, now),
  icp,
  sellerDescription,
  language,
  // PF-97: a reason the research found for this lead, in the company's own words; absent where there is none.
  ...(reason ? { reason } : {}),
});
