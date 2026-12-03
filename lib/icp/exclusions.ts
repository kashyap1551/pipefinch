import { normalizeDomain } from "../leads/normalize";
import type { Lead, LeadFieldPath } from "../leads/types";
import type { Icp } from "./types";

/** Why a lead is excluded, naming the field of the record; null when nothing excludes it. */
export function exclusionFor(lead: Lead, icp: Icp): { field: LeadFieldPath; matched: string } | null {
  const domain = lead.company.domain;
  if (domain && icp.exclusions.companyDomains.some((d) => normalizeDomain(d) === domain)) return { field: "company.domain", matched: domain };

  const industry = lead.company.industry;
  if (industry && (icp.exclusions.industries as string[]).includes(industry)) return { field: "company.industry", matched: industry };

  const title = lead.person.jobTitle?.toLocaleLowerCase("de");
  const keyword = title && icp.exclusions.titleKeywords.find((k) => title.includes(k.toLocaleLowerCase("de")));
  return keyword ? { field: "person.jobTitle", matched: keyword } : null;
}
