import { exclusionFor } from "../icp/exclusions";
import type { Icp } from "../icp/types";
import { leadField, type Lead, type LeadFieldPath, type LeadFieldValue } from "../leads/types";
import { COUNTRIES, INDUSTRIES, JOB_LEVELS, JOB_ROLES, SIZE_BANDS } from "../leads/vocab";

// The ranking rule, in code. The same rule in plain words: docs/RANKING.md. Pure, and no AI.
// A reason holds nothing but the name of a criterion, an outcome, and a field of the lead record with its value: there is no free text.

export const CRITERIA = ["industry", "size", "hqCountry", "role", "level"] as const;
export const OUTCOMES = ["met", "not met", "no evidence"] as const;
export const FITS = ["high", "medium", "low"] as const;

export type Criterion = (typeof CRITERIA)[number];
export type Outcome = (typeof OUTCOMES)[number];
export type Fit = (typeof FITS)[number];

export type Reason = { criterion: Criterion; outcome: Outcome; fieldPath: LeadFieldPath; value: LeadFieldValue };

export type RankedLead = { lead: Lead; fit: Fit; metCount: number; reasons: Reason[] };

export type ExcludedLead = {
  lead: Lead;
  /** The field of the record that matched an exclusion of the profile, its value, and what it matched. */
  field: LeadFieldPath;
  value: LeadFieldValue;
  matched: string;
};

export type Ranking = { ranked: RankedLead[]; excluded: ExcludedLead[] };

const FIELD: Record<Criterion, LeadFieldPath> = {
  industry: "company.industry",
  size: "company.sizeRange",
  hqCountry: "company.hqCountry",
  role: "person.role",
  level: "person.levels",
};

/** A value we do not know (missing, or not on our lists) proves nothing: it is neither met nor not met. */
function judge(lead: Lead, criterion: Criterion, known: readonly string[], wanted: readonly string[]): Reason {
  const fieldPath = FIELD[criterion];
  const { value } = leadField(lead, fieldPath);
  const read = (Array.isArray(value) ? value : value === null ? [] : [value]).filter((v) => known.includes(v));
  const outcome: Outcome = read.length === 0 ? "no evidence" : read.some((v) => wanted.includes(v)) ? "met" : "not met";
  return { criterion, outcome, fieldPath, value };
}

/** The levels asked of this lead: those of the buyers with its role, or of all buyers if none has it. null means any level will do. */
function levelsAsked(lead: Lead, icp: Icp): string[] | null {
  const sameRole = icp.buyers.filter((b) => b.role === lead.person.role);
  const buyers = sameRole.length ? sameRole : icp.buyers;
  if (buyers.some((b) => b.levels.length === 0)) return null;
  return buyers.flatMap((b) => b.levels);
}

export function reasonsFor(lead: Lead, icp: Icp): Reason[] {
  const levels = levelsAsked(lead, icp);
  return [
    judge(lead, "industry", INDUSTRIES, icp.industries),
    judge(lead, "size", SIZE_BANDS, icp.sizeBands),
    judge(lead, "hqCountry", COUNTRIES, icp.hqCountries),
    judge(lead, "role", JOB_ROLES, icp.buyers.map((b) => b.role)),
    ...(levels ? [judge(lead, "level", JOB_LEVELS, levels)] : []),
  ];
}

export function fitFor(reasons: Reason[]): Fit {
  const missed = reasons.filter((r) => r.outcome !== "met");
  if (missed.length === 0) return "high";
  const roleMet = reasons.some((r) => r.criterion === "role" && r.outcome === "met");
  return roleMet && missed.length === 1 ? "medium" : "low";
}

const compareText = (a: string, b: string) => a.localeCompare(b, "de");

/** By name; the further keys only make sure two different records never swap places from one run to the next. */
function compareIdentity(a: Lead, b: Lead): number {
  return (
    compareText(a.person.fullName, b.person.fullName) ||
    compareText(a.company.name, b.company.name) ||
    compareText(JSON.stringify(a), JSON.stringify(b))
  );
}

/** Fit, then how many criteria are met, then the newest check of the record (undated last), then name. */
function compareRanked(a: RankedLead, b: RankedLead): number {
  return (
    FITS.indexOf(a.fit) - FITS.indexOf(b.fit) ||
    b.metCount - a.metCount ||
    compareText(b.lead.lastVerified ?? "", a.lead.lastVerified ?? "") ||
    compareIdentity(a.lead, b.lead)
  );
}

export function rankLeads(leads: readonly Lead[], icp: Icp): Ranking {
  const ranked: RankedLead[] = [];
  const excluded: ExcludedLead[] = [];
  for (const lead of leads) {
    const hit = exclusionFor(lead, icp);
    if (hit) {
      excluded.push({ lead, field: hit.field, value: leadField(lead, hit.field).value, matched: hit.matched });
      continue;
    }
    const reasons = reasonsFor(lead, icp);
    ranked.push({ lead, reasons, fit: fitFor(reasons), metCount: reasons.filter((r) => r.outcome === "met").length });
  }
  return { ranked: ranked.sort(compareRanked), excluded: excluded.sort((a, b) => compareIdentity(a.lead, b.lead)) };
}
