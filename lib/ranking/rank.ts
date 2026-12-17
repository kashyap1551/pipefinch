import { exclusionFor } from "../icp/exclusions";
import type { OwnReason } from "../icp/ownCompany";
import { ANY_INDUSTRY, type Icp } from "../icp/types";
import { familyOf, knownIndustry } from "../leads/industryFamilies";
import { leadField, type Lead, type LeadFieldPath, type LeadFieldValue } from "../leads/types";
import { COUNTRIES, JOB_LEVELS, JOB_ROLES, SIZE_BANDS, type JobLevel } from "../leads/vocab";
import { newInRole } from "./newInRole";
import { readingFor, type TitleReadings } from "./titleAi";
import { namesOtherFunction, type TitleReading } from "./titleRules";

// The ranking rule, in code. The same rule in plain words: docs/RANKING.md. Pure, and no AI.
// A reason holds nothing but the name of a criterion, an outcome, and a field of the lead record with its value: there is no free text.
// Where the record states no role or no level, one may be read from the job title (titleRules.ts); the reason then says so.
// Where a point is met in a looser way (a level above the one asked, an industry of the same family) or a lead started a new job
// lately, a RankNote says how, with the field it rests on. A note is never a point: it changes no count.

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
  /** PF-84: with `inferred`, the reading of the title was made by the AI (the word list read nothing), and checked by our code. */
  byAi?: true;
  /** Industry is met because the profile accepts any industry, whatever the record says (or does not say). */
  anyIndustry?: true;
  /** Role is met because a buyer without a role asks for this level: the field shown is where the level comes from. */
  anyRole?: true;
};

export const NOTE_KINDS = ["levelAbove", "muchMoreSenior", "sameFamily", "newInRole"] as const;

/** How a point was met, or a sign that the lead is new in the role. Names the field it rests on, and shows that field's value. */
export type RankNote = {
  kind: (typeof NOTE_KINDS)[number];
  /** The point the note belongs to; none for "newInRole". */
  criterion?: Criterion;
  fieldPath: LeadFieldPath;
  value: LeadFieldValue;
  /** levelAbove: the level asked that the lead is above. sameFamily: the industry of the profile in the same family. */
  with?: string;
  /** sameFamily: the family's name. */
  family?: string;
  /** newInRole for an invented demo lead: the fixed day it was measured against (ISO date). */
  asOf?: string;
};

export type RankedLead = { lead: Lead; fit: Fit; metCount: number; reasons: Reason[]; notes?: RankNote[] };

export type ExcludedLead = {
  lead: Lead;
  /** The field of the record that matched an exclusion of the profile, its value, and what it matched. */
  field: LeadFieldPath;
  value: LeadFieldValue;
  matched: string;
  /** PF-83: "own" for the user's own company, "list" for their leave-out list. Absent for every other exclusion of the profile. */
  why?: OwnReason;
};

export type Ranking = { ranked: RankedLead[]; excluded: ExcludedLead[] };

export type RankOptions = {
  /** The day "new in role" is measured from. Default: today. An invented demo lead is always measured from DEMO_DAY. */
  now?: Date;
  /** PF-84: what the AI read from job titles the word list could not read (a search makes it; lib/search/service.ts). */
  titles?: TitleReadings;
};

const FIELD: Record<Criterion, LeadFieldPath> = {
  industry: "company.industry",
  size: "company.sizeRange",
  hqCountry: "company.hqCountry",
  role: "person.role",
  level: "person.levels",
};

const listed = (value: LeadFieldValue) => (Array.isArray(value) ? value : value === null ? [] : [value]);

/** A value we do not know (missing, or not on our lists) proves nothing: it is neither met nor not met. */
function judge(lead: Lead, criterion: Criterion, known: readonly string[], wanted: readonly string[], fromTitle: readonly string[] = [], byAi = false): Reason {
  const fieldPath = FIELD[criterion];
  const { value } = leadField(lead, fieldPath);
  const stated = listed(value);
  // Only a gap is filled: whatever the record states stands, even a value we do not know.
  const inferred = stated.length === 0 && fromTitle.length > 0;
  const read = (inferred ? fromTitle : stated).filter((v) => known.includes(v));
  const outcome: Outcome = read.length === 0 ? "no evidence" : read.some((v) => wanted.includes(v)) ? "met" : "not met";
  if (!inferred) return { criterion, outcome, fieldPath, value };
  return { criterion, outcome, fieldPath: "person.jobTitle", value: lead.person.jobTitle, inferred: true, ...(byAi ? { byAi: true as const } : {}) };
}

/**
 * The industry point. "&" and "and" are the same. An industry in the same family as one the profile names is met too, and a note
 * says which. With "any industry" there is nothing to compare: it is met. Excluded industries never get this far (rankLeads).
 */
function judgeIndustry(lead: Lead, icp: Icp): { reason: Reason; note?: RankNote } {
  const fieldPath = FIELD.industry;
  const { value } = leadField(lead, fieldPath);
  if (icp.industriesNote === ANY_INDUSTRY) return { reason: { criterion: "industry", outcome: "met", fieldPath, value, anyIndustry: true } };
  const read = listed(value).flatMap((text) => knownIndustry(text) ?? []);
  const reason = (outcome: Outcome): Reason => ({ criterion: "industry", outcome, fieldPath, value });
  if (read.length === 0) return { reason: reason("no evidence") };
  if (read.some((industry) => icp.industries.includes(industry))) return { reason: reason("met") };
  for (const industry of read) {
    const family = familyOf(industry);
    const kin = family && icp.industries.find((wanted) => family.members.includes(wanted));
    if (family && kin) return { reason: reason("met"), note: { kind: "sameFamily", criterion: "industry", fieldPath, value, with: kin, family: family.name } };
  }
  return { reason: reason("not met") };
}

/** The order of the levels, lowest first. Training and unpaid are the lowest; cxo, owner and partner are the top. */
export const LEVEL_ORDER: Record<JobLevel, number> = { training: 0, unpaid: 0, entry: 1, senior: 2, manager: 3, director: 4, vp: 5, cxo: 6, owner: 6, partner: 6 };

/** How many steps above the highest level asked still count as met. */
export const STEPS_ABOVE = 2;

const isLevel = (level: string): level is JobLevel => (JOB_LEVELS as readonly string[]).includes(level);

/**
 * The level point. A level asked is met as before. A known level at or above the lowest level asked is met too, up to two steps above
 * the highest one asked; further above, it is not met but is not the wrong person either (a note says so). Below the lowest: not met.
 */
function judgeLevel(lead: Lead, asked: readonly string[], { levels: fromTitle, byAi }: TitleReading): { reason: Reason; note?: RankNote } {
  const reason = judge(lead, "level", JOB_LEVELS, asked, fromTitle, Boolean(byAi?.level));
  if (reason.outcome !== "not met") return { reason };
  const { criterion, fieldPath, value } = reason;
  const stated = listed(leadField(lead, FIELD.level).value);
  const read = (reason.inferred ? fromTitle : stated).filter(isLevel);
  const askedLevels = asked.filter(isLevel);
  if (read.length === 0 || askedLevels.length === 0) return { reason };
  const ranks = askedLevels.map((level) => LEVEL_ORDER[level]);
  const lowest = Math.min(...ranks);
  const highest = Math.max(...ranks);
  const within = read.filter((level) => LEVEL_ORDER[level] >= lowest && LEVEL_ORDER[level] <= highest + STEPS_ABOVE).sort((a, b) => LEVEL_ORDER[a] - LEVEL_ORDER[b]);
  if (within.length > 0) {
    const level = within[0];
    // The level asked that this one is above: the nearest one below it. A level of the same rank (owner for cxo) is no step above.
    const below = askedLevels.filter((a) => LEVEL_ORDER[a] < LEVEL_ORDER[level]).sort((a, b) => LEVEL_ORDER[b] - LEVEL_ORDER[a])[0];
    const met: Reason = { ...reason, outcome: "met" };
    return below ? { reason: met, note: { kind: "levelAbove", criterion, fieldPath, value, with: below } } : { reason: met };
  }
  if (read.some((level) => LEVEL_ORDER[level] > highest + STEPS_ABOVE)) return { reason, note: { kind: "muchMoreSenior", criterion, fieldPath, value } };
  return { reason };
}

const namedRoles = (buyers: Icp["buyers"]) => buyers.flatMap((b) => (b.role ? [b.role] : []));
const openBuyers = (buyers: Icp["buyers"]) => buyers.filter((b) => b.role === null);

/**
 * The levels asked of this lead: those of the buyers with its role together with those of buyers without a role; if no buyer has its
 * role, those of the buyers without a role that ask for its level; else those of all buyers. null means any level will do.
 */
function levelsAsked(lead: Lead, icp: Icp, title: TitleReading, openHit: boolean): string[] | null {
  const role = lead.person.role ?? title.role;
  const sameRole = icp.buyers.filter((b) => b.role !== null && b.role === role);
  const open = openBuyers(icp.buyers);
  const buyers = sameRole.length ? [...sameRole, ...open] : openHit ? open : icp.buyers;
  if (buyers.some((b) => b.levels.length === 0)) return null;
  return buyers.flatMap((b) => b.levels);
}

/**
 * The role point. A named role is judged on the record's role. Otherwise a buyer without a role takes anyone at one of its levels;
 * where such a buyer exists and the level is unknown, nothing shows that the person is not one: no evidence.
 */
function judgeRole(lead: Lead, icp: Icp, title: TitleReading): { reason: Reason; openHit: boolean } {
  const judged = judge(lead, "role", JOB_ROLES, namedRoles(icp.buyers), title.role ? [title.role] : [], Boolean(title.byAi?.role));
  // PF-100b: a provider may file a corporate development or an administrative title under "operations". When the title names other work
  // and none of the roles asked, the record's role does not make a buyer: the point is not met, and the reason shows the title.
  const otherWork = judged.outcome === "met" && !judged.inferred && namesOtherFunction(lead.person.jobTitle, namedRoles(icp.buyers));
  const named: Reason = otherWork ? { criterion: "role", outcome: "not met", fieldPath: "person.jobTitle", value: lead.person.jobTitle, inferred: true } : judged;
  const open = openBuyers(icp.buyers);
  if (open.length === 0) return { reason: named, openHit: false };
  const level = judgeLevel(lead, open.flatMap((b) => b.levels), title).reason;
  const openHit = level.outcome === "met";
  if (named.outcome === "met") return { reason: named, openHit };
  if (openHit) return { reason: { ...level, criterion: "role", anyRole: true }, openHit };
  if (level.outcome === "no evidence") return { reason: { ...named, outcome: "no evidence" }, openHit };
  return { reason: { ...named, outcome: "not met" }, openHit };
}

/** The day an invented demo lead is measured against, so that the demo reads the same whenever it is opened: 6 December 2026. */
export const DEMO_DAY = "2026-12-06";

/** The reasons, one for each criterion that is asked, and the notes on how some were met. */
export function judgeLead(lead: Lead, icp: Icp, now: Date = new Date(), titles?: TitleReadings): { reasons: Reason[]; notes: RankNote[] } {
  // The word list first; the AI's reading (PF-84) only fills a part the list reads nothing for. The rule below is the same either way.
  const title = readingFor(lead, titles);
  const role = judgeRole(lead, icp, title);
  const levels = levelsAsked(lead, icp, title, role.openHit);
  const industry = judgeIndustry(lead, icp);
  const level = levels ? judgeLevel(lead, levels, title) : null;
  const demo = lead.source === "demo";
  const fresh = newInRole(lead.jobStartDate, demo ? new Date(`${DEMO_DAY}T12:00:00Z`) : now);
  const notes: RankNote[] = [
    ...(industry.note ? [industry.note] : []),
    ...(level?.note ? [level.note] : []),
    ...(fresh && lead.jobStartDate ? [{ kind: "newInRole" as const, fieldPath: "jobStartDate" as const, value: lead.jobStartDate, ...(demo ? { asOf: DEMO_DAY } : {}) }] : []),
  ];
  return {
    reasons: [industry.reason, judge(lead, "size", SIZE_BANDS, icp.sizeBands), judge(lead, "hqCountry", COUNTRIES, icp.hqCountries), role.reason, ...(level ? [level.reason] : [])],
    notes,
  };
}

export const reasonsFor = (lead: Lead, icp: Icp, now?: Date, titles?: TitleReadings): Reason[] => judgeLead(lead, icp, now, titles).reasons;

export function fitFor(reasons: Reason[], notes: readonly RankNote[] = []): Fit {
  const missed = reasons.filter((r) => r.outcome !== "met");
  if (missed.length === 0) return "high";
  const roleMet = reasons.some((r) => r.criterion === "role" && r.outcome === "met");
  // A level the record (or its title) states and nobody asked for is the wrong person. An unknown level may still be the right one,
  // and so may someone far above the levels asked.
  const muchMoreSenior = notes.some((n) => n.kind === "muchMoreSenior");
  const wrongLevel = missed.some((r) => r.criterion === "level" && r.outcome === "not met") && !muchMoreSenior;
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

const isNew = (r: RankedLead) => (r.notes?.some((n) => n.kind === "newInRole") ? 0 : 1);

/** Fit, then new in role first, then how many criteria are met, then the newest check of the record (undated last), then name. */
function compareRanked(a: RankedLead, b: RankedLead): number {
  return (
    FITS.indexOf(a.fit) - FITS.indexOf(b.fit) ||
    isNew(a) - isNew(b) ||
    b.metCount - a.metCount ||
    compareText(b.lead.lastVerified ?? "", a.lead.lastVerified ?? "") ||
    compareIdentity(a.lead, b.lead)
  );
}

export function rankLeads(leads: readonly Lead[], icp: Icp, { now = new Date(), titles }: RankOptions = {}): Ranking {
  const ranked: RankedLead[] = [];
  const excluded: ExcludedLead[] = [];
  for (const lead of leads) {
    const hit = exclusionFor(lead, icp);
    if (hit) {
      excluded.push({ lead, field: hit.field, value: leadField(lead, hit.field).value, matched: hit.matched, ...(hit.why ? { why: hit.why } : {}) });
      continue;
    }
    const { reasons, notes } = judgeLead(lead, icp, now, titles);
    ranked.push({ lead, reasons, fit: fitFor(reasons, notes), metCount: reasons.filter((r) => r.outcome === "met").length, ...(notes.length ? { notes } : {}) });
  }
  return { ranked: ranked.sort(compareRanked), excluded: excluded.sort((a, b) => compareIdentity(a.lead, b.lead)) };
}
