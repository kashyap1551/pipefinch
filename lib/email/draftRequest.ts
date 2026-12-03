import type { Lead } from "../leads/types";

/**
 * The record as the page sends it for a draft: only what a draft may use stays. The email address, profile links, the company's web
 * address and the dates never leave the browser for this. Safe to load in the browser.
 */
export function leadForDraft({ person, company, source }: Lead): Lead {
  const { fullName, firstName, lastName, jobTitle, role, levels } = person;
  const { name, sizeRange, industry, hqCountry, hqCity } = company;
  return { person: { fullName, firstName, lastName, jobTitle, role, levels }, company: { name, domain: null, sizeRange, industry, hqCountry, ...(hqCity ? { hqCity } : {}) }, source };
}
