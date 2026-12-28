import { departmentName } from "@/lib/icp/pickers";
import type { Icp } from "@/lib/icp/types";
import { countryName, industryName, sizeName } from "@/lib/leads/display";
import type { Lead } from "@/lib/leads/types";
import type { JobLevel, JobRole } from "@/lib/leads/vocab";
import { shownValue } from "@/lib/ranking/display";
import { monthYear } from "@/lib/ranking/newInRole";
import type { Criterion, RankNote, Reason } from "@/lib/ranking/rank";
import { buyerName, levelName } from "../profile/buyerNames";
import { fill } from "../fill";
import { UI } from "../wording";

// A reason in plain words, for reading. It says no more than the reason itself: the criterion, the outcome and the record's value.
// The name of the field it rests on is shown under it (app/LeadCard.tsx), so that it can be checked.

export const CRITERION_NAME: Record<Criterion, string> = {
  industry: UI.criterionIndustry,
  size: UI.criterionSize,
  hqCountry: UI.criterionHqCountry,
  role: UI.criterionRole,
  level: UI.criterionLevel,
};

/**
 * The record's value as people write it (PF-68): an industry with a capital and no slash, a role and the levels in the words of the
 * profile. A job title stays as written. The fields as the record holds them are under "Show the record" (app/LeadCard.tsx).
 */
function said({ fieldPath, value }: Reason): string {
  const shown = shownValue(fieldPath, value);
  if (value === null || value.length === 0) return shown;
  if (fieldPath === "company.industry") return industryName(shown);
  if (fieldPath === "person.role") return departmentName(shown as JobRole);
  if (fieldPath === "person.levels") return (Array.isArray(value) ? value : [value]).map((level) => levelName(level as JobLevel)).join(", ");
  return shown;
}

/** "dairy" as the first word of a sentence. */
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * A note in plain words: how a point was met in a looser way, or that the lead started a new job lately. `lead` gives the words for a
 * level that the record states without a job title.
 */
export function plainNote(note: RankNote, lead: Lead): string {
  const stated = note.value === null ? "" : Array.isArray(note.value) ? note.value.join(", ") : note.value;
  if (note.kind === "levelAbove") {
    const levels = Array.isArray(note.value) ? note.value.map((level) => levelName(level as JobLevel)).join(", ") : stated;
    return fill(UI.reasonLevelAbove, { title: capital(lead.person.jobTitle ?? levels), level: levelName((note.with ?? "") as JobLevel) });
  }
  if (note.kind === "muchMoreSenior") return UI.reasonMuchMoreSenior;
  if (note.kind === "sameFamily") return fill(UI.reasonSameFamily, { industry: industryName(stated), with: industryName(note.with ?? "") });
  const sentence = fill(UI.reasonNewInRole, { month: monthYear(stated) });
  return note.asOf ? `${sentence} ${UI.reasonAsOf}` : sentence;
}

/** The note that belongs to this criterion's point, if the point was met or judged in a looser way. */
export const noteFor = (notes: readonly RankNote[] | undefined, criterion: Criterion) => notes?.find((n) => n.criterion === criterion);

export function plainReason(reason: Reason): string {
  const point = CRITERION_NAME[reason.criterion];
  const empty = reason.value === null || reason.value.length === 0;
  if (reason.anyIndustry) return empty ? UI.reasonAnyIndustry : `${UI.reasonAnyIndustry}: ${said(reason)}`;
  if (reason.anyRole) return `${UI.reasonAnyRole}: ${said(reason)}`;
  if (reason.outcome === "no evidence") return empty ? fill(UI.reasonNotSaid, { point }) : fill(UI.reasonCannotJudge, { point, value: shownValue(reason.fieldPath, reason.value) });
  const sentence = fill(reason.outcome === "met" ? UI.reasonMatches : UI.reasonNoMatch, { point, value: said(reason) });
  if (!reason.inferred) return sentence;
  if (reason.byAi) return `${sentence} (${reason.criterion === "level" ? UI.levelByAi : UI.roleByAi})`;
  return `${sentence} (${UI.fromJobTitle})`;
}

const POINT: Record<Criterion, string> = {
  industry: UI.pointIndustry,
  size: UI.pointSize,
  hqCountry: UI.pointHqCountry,
  role: UI.pointRole,
  level: UI.pointLevel,
};

const SHORT: Record<Criterion, string> = {
  industry: UI.pointIndustry,
  size: UI.shortSize,
  hqCountry: UI.pointHqCountry,
  role: UI.shortRole,
  level: UI.shortLevel,
};

/**
 * One short line for a row of the list (PF-106): what the lead misses, what its record does not say, and whether it is new in its
 * job (which orders leads of the same fit). The same reasons as in the lead's panel, in fewer words.
 */
export function rowReason(reasons: readonly Reason[], notes: readonly RankNote[] = []): string {
  const named = (outcome: Reason["outcome"]) => reasons.filter((r) => r.outcome === outcome).map((r) => SHORT[r.criterion]).join(", ");
  const missed = named("not met");
  const unknown = named("no evidence");
  return [
    missed && fill(UI.rowMisses, { points: missed }),
    unknown && fill(UI.rowUnknown, { points: unknown }),
    !missed && !unknown && UI.rowAll,
    notes.some((n) => n.kind === "newInRole") && UI.rowNew,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** For each point the lead misses: what the confirmed profile asked for (PF-106). Without it "does not match" says nothing. */
export function askedFor(reasons: readonly Reason[], icp: Icp): string[] {
  const unique = (items: string[]) => [...new Set(items)].join(", ");
  const asked: Record<Criterion, string> = {
    industry: unique(icp.industries.map(industryName)),
    size: unique(icp.sizeBands.map(sizeName)),
    hqCountry: unique(icp.hqCountries.map(countryName)),
    role: unique(icp.buyers.flatMap((b) => (b.role === null ? [] : [buyerName(b.role)]))),
    level: unique(icp.buyers.flatMap((b) => b.levels.map(levelName))),
  };
  return reasons.filter((r) => r.outcome !== "met" && asked[r.criterion]).map((r) => fill(UI.askedFor, { point: POINT[r.criterion], values: asked[r.criterion] }));
}

/** The point most leads of a list miss, and how many; null when none is missed (PF-106). */
export function mostMissed(ranked: readonly { reasons: readonly Reason[] }[]): { point: string; count: number } | null {
  const counts = new Map<Criterion, number>();
  for (const { reasons } of ranked) for (const r of reasons) if (r.outcome === "not met") counts.set(r.criterion, (counts.get(r.criterion) ?? 0) + 1);
  const [top] = [...counts].sort((a, b) => b[1] - a[1]);
  return top ? { point: POINT[top[0]], count: top[1] } : null;
}

/** "a", "a and b", "a, b and c". */
const listed = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

/**
 * The short answer over a lead's reasons (PF-68): what matches, what does not, what the record does not say. Each reason is still
 * written out one by one under it. A point met only because any industry (or any role at a level) is accepted is not called a match.
 */
export function whySummary(reasons: readonly Reason[]): string[] {
  const named = (keep: (reason: Reason) => boolean) => listed(reasons.filter(keep).map((reason) => POINT[reason.criterion]));
  const empty = (reason: Reason) => reason.value === null || reason.value.length === 0;
  const matches = (reason: Reason) => reason.outcome === "met" && !reason.anyIndustry && !reason.anyRole;
  const groups: [(reason: Reason) => boolean, string][] = [
    [matches, UI.whyMatches],
    [(reason) => reason.outcome === "not met", UI.whyNoMatch],
    [(reason) => reason.outcome === "no evidence" && empty(reason), UI.whyNotSaid],
    [(reason) => reason.outcome === "no evidence" && !empty(reason), UI.whyCannotJudge],
  ];
  const sentences = groups.flatMap(([keep, text]) => (reasons.some(keep) ? [fill(text, { points: named(keep) })] : []));
  const accepted = [reasons.some((reason) => reason.anyIndustry) ? `${UI.reasonAnyIndustry}.` : "", reasons.some((reason) => reason.anyRole) ? `${UI.reasonAnyRole}.` : ""].filter(Boolean);
  // "Matches …" comes first; the accepted-anything lines come straight after it, before what does not match.
  return [...sentences.slice(0, reasons.some(matches) ? 1 : 0), ...accepted, ...sentences.slice(reasons.some(matches) ? 1 : 0)];
}
