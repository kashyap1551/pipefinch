import type { Lead } from "../leads/types";

/** The record as the page sends it for a research: the email address, profile links and dates stay in the browser. */
export function leadForResearch({ person, company, source }: Lead): Lead {
  const { fullName, firstName, lastName, jobTitle, role, levels } = person;
  const { name, domain, sizeRange, industry, hqCountry, hqCity } = company;
  return { person: { fullName, firstName, lastName, jobTitle, role, levels }, company: { name, domain, sizeRange, industry, hqCountry, ...(hqCity ? { hqCity } : {}) }, source };
}
