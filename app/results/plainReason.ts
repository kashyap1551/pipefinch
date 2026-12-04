import { plainName } from "@/lib/leads/display";
import { shownValue } from "@/lib/ranking/display";
import type { Criterion, Reason } from "@/lib/ranking/rank";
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

export function plainReason(reason: Reason): string {
  const point = CRITERION_NAME[reason.criterion];
  const empty = reason.value === null || reason.value.length === 0;
  if (reason.anyIndustry) return empty ? UI.reasonAnyIndustry : `${UI.reasonAnyIndustry}: ${said(reason)}`;
  if (reason.anyRole) return `${UI.reasonAnyRole}: ${said(reason)}`;
  if (reason.outcome === "no evidence") return empty ? fill(UI.reasonNotSaid, { point }) : fill(UI.reasonCannotJudge, { point, value: said(reason) });
  const sentence = fill(reason.outcome === "met" ? UI.reasonMatches : UI.reasonNoMatch, { point, value: said(reason) });
  return reason.inferred ? `${sentence} (${UI.fromJobTitle})` : sentence;
}
