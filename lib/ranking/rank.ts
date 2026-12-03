import { exclusionFor } from "../icp/exclusions";
import { ANY_INDUSTRY, type Icp } from "../icp/types";
import { leadField, type Lead, type LeadFieldPath, type LeadFieldValue } from "../leads/types";
import { COUNTRIES, INDUSTRIES, JOB_LEVELS, JOB_ROLES, SIZE_BANDS } from "../leads/vocab";
import { readTitle, type TitleReading } from "./titleRules";

// The ranking rule, in code. The same rule in plain words: docs/RANKING.md. Pure, and no AI.
// A reason holds nothing but the name of a criterion, an outcome, and a field of the lead record with its value: there is no free text.
// Where the record states no role or no level, one may be read from the job title (titleRules.ts); the reason then says so.

export const CRITERIA = ["industry", "size", "hqCountry", "role", "level"] as const;
export const OUTCOMES = ["met", "not met", "no evidence"] as const;
export const FITS = ["high", "medium", "low"] as const;

export type Criterion = (typeof CRITERIA)[number];
export type Outcome = (typeof OUTCOMES)[number];
export type Fit = (typeof FITS)[number];

export type Reason = {
  criterion: Criterion;
  outcome: Outcome;
  fieldPath: LeadFieldPath;
  value: LeadFieldValue;
  /** The outcome was read from the job title, because the record states no role (or level) of its own. */
  inferred?: true;
  /** Industry is met because the profile accepts any industry, whatever the record says (or does not say). */
  anyIndustry?: true;
};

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

const listed = (value: LeadFieldValue) => (Array.isArray(value) ? value : value === null ? [] : [value]);

/** A value we do not know (missing, or not on our lists) proves nothing: it is neither met nor not met. */
function judge(lead: Lead, criterion: Criterion, known: readonly string[], wanted: readonly string[], fromTitle: readonly string[] = []): Reason {
  const fieldPath = FIELD[criterion];
  const { value } = leadField(lead, fieldPath);
  const stated = listed(value);
  // Only a gap is filled: whatever the record states stands, even a value we do not know.
  const inferred = stated.length === 0 && fromTitle.length > 0;
  const read = (inferred ? fromTitle : stated).filter((v) => known.includes(v));
  const outcome: Outcome = read.length === 0 ? "no evidence" : read.some((v) => wanted.includes(v)) ? "met" : "not met";
  if (!inferred) return { criterion, outcome, fieldPath, value };
  return { criterion, outcome, fieldPath: "person.jobTitle", value: lead.person.jobTitle, inferred: true };
}

/** With "any industry" there is nothing to compare: it is met. Excluded industries never get this far (rankLeads). */
function judgeIndustry(lead: Lead, icp: Icp): Reason {
  if (icp.industriesNote !== ANY_INDUSTRY) return judge(lead, "industry", INDUSTRIES, icp.industries);
  const fieldPath = FIELD.industry;
  return { criterion: "industry", outcome: "met", fieldPath, value: leadField(lead, fieldPath).value, anyIndustry: true };
}

/** The levels asked of this lead: those of the buyers with its role, or of all buyers if none has it. null means any level will do. */
function levelsAsked(lead: Lead, icp: Icp, title: TitleReading): string[] | null {
  const role = lead.person.role ?? title.role;
  const sameRole = icp.buyers.filter((b) => b.role === role);
  const buyers = sameRole.length ? sameRole : icp.buyers;
  if (buyers.some((b) => b.levels.length === 0)) return null;
  return buyers.flatMap((b) => b.levels);
}

export function reasonsFor(lead: Lead, icp: Icp): Reason[] {
  const title = readTitle(lead.person.jobTitle);
  const levels = levelsAsked(lead, icp, title);
  return [
    judgeIndustry(lead, icp),
    judge(lead, "size", SIZE_BANDS, icp.sizeBands),
    judge(lead, "hqCountry", COUNTRIES, icp.hqCountries),
    judge(lead, "role", JOB_ROLES, icp.buyers.map((b) => b.role), title.role ? [title.role] : []),
    ...(levels ? [judge(lead, "level", JOB_LEVELS, levels, title.levels)] : []),
  ];
}

export function fitFor(reasons: Reason[]): Fit {
  const missed = reasons.filter((r) => r.outcome !== "met");
  if (missed.length === 0) return "high";
  const roleMet = reasons.some((r) => r.criterion === "role" && r.outcome === "met");
  // A level the record (or its title) states and nobody asked for is the wrong person. An unknown level may still be the right one.
  const wrongLevel = missed.some((r) => r.criterion === "level" && r.outcome === "not met");
  return roleMet && missed.length === 1 && !wrongLevel ? "medium" : "low";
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
