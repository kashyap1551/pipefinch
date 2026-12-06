import { plainName } from "@/lib/leads/display";
import type { Lead } from "@/lib/leads/types";
import { shownValue } from "@/lib/ranking/display";
import { monthYear } from "@/lib/ranking/newInRole";
import type { Criterion, RankNote, Reason } from "@/lib/ranking/rank";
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

/** The record's value as read aloud: our lists' underscores become spaces. A job title stays as written. */
function said({ fieldPath, value }: Reason): string {
  const shown = shownValue(fieldPath, value);
  return fieldPath === "person.role" || fieldPath === "person.levels" ? plainName(shown) : shown;
}

/** "dairy" as the first word of a sentence. */
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * A note in plain words: how a point was met in a looser way, or that the lead started a new job lately. `lead` gives the words for a
 * level that the record states without a job title.
 */
export function plainNote(note: RankNote, lead: Lead): string {
  const stated = note.value === null ? "" : Array.isArray(note.value) ? note.value.map(plainName).join(", ") : note.value;
  if (note.kind === "levelAbove") return fill(UI.reasonLevelAbove, { title: capital(lead.person.jobTitle ?? stated), level: plainName(note.with ?? "") });
  if (note.kind === "muchMoreSenior") return UI.reasonMuchMoreSenior;
  if (note.kind === "sameFamily") return fill(UI.reasonSameFamily, { industry: capital(stated), with: note.with ?? "" });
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
  if (reason.outcome === "no evidence") return empty ? fill(UI.reasonNotSaid, { point }) : fill(UI.reasonCannotJudge, { point, value: said(reason) });
  const sentence = fill(reason.outcome === "met" ? UI.reasonMatches : UI.reasonNoMatch, { point, value: said(reason) });
  return reason.inferred ? `${sentence} (${UI.fromJobTitle})` : sentence;
}
