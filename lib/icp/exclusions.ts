import { sameIndustry } from "../leads/industryFamilies";
import { normalizeDomain } from "../leads/normalize";
import type { Lead, LeadFieldPath } from "../leads/types";
import { ownExclusionFor, type OwnReason } from "./ownCompany";
import type { Icp } from "./types";

/**
 * Why a lead is excluded, naming the field of the record; null when nothing excludes it. `why` is set only for the user's own
 * company and their leave-out list (PF-83), which come first.
 */
export function exclusionFor(lead: Lead, icp: Icp): { field: LeadFieldPath; matched: string; why?: OwnReason } | null {
  const own = ownExclusionFor(lead, icp);
  if (own) return own;

  const domain = lead.company.domain;
  if (domain && icp.exclusions.companyDomains.some((d) => normalizeDomain(d) === domain)) return { field: "company.domain", matched: domain };

  const industry = lead.company.industry;
  // "&" and "and" are the same: a record that says "wine & spirits" is excluded by "wine and spirits".
  if (industry && icp.exclusions.industries.some((excluded) => sameIndustry(excluded, industry))) return { field: "company.industry", matched: industry };

  const title = lead.person.jobTitle?.toLocaleLowerCase("de");
  const keyword = title && icp.exclusions.titleKeywords.find((k) => title.includes(k.toLocaleLowerCase("de")));
  return keyword ? { field: "person.jobTitle", matched: keyword } : null;
}
