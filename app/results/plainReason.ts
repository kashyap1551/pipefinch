import { departmentName } from "@/lib/icp/pickers";
import { industryName } from "@/lib/leads/display";
import type { Lead } from "@/lib/leads/types";
import type { JobLevel, JobRole } from "@/lib/leads/vocab";
import { shownValue } from "@/lib/ranking/display";
import { monthYear } from "@/lib/ranking/newInRole";
import type { Criterion, RankNote, Reason } from "@/lib/ranking/rank";
import { levelName } from "../profile/buyerNames";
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
