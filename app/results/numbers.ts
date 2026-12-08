import type { RankedLead } from "@/lib/ranking/rank";
import { leadKey } from "@/lib/workspace/store";
import { fill } from "../fill";
import type { IconName } from "../icons";
import { UI } from "../wording";

// The answer the Leads page leads with (PF-50): a headline sentence and up to four numbers, all counted from the list itself and
// from the outreach board this browser keeps. Nothing new is tracked or asked for. "Strong" is a high fit. Pure.

const withFit = (ranked: readonly RankedLead[], fit: RankedLead["fit"]) => ranked.filter((r) => r.fit === fit).length;

export function leadHeadline(ranked: readonly RankedLead[]): string {
  const strong = withFit(ranked, "high");
  if (strong === 0) return UI.headlineNone;
  return strong === 1 ? UI.headlineOne : fill(UI.headlineMany, { n: strong });
}

/** What a screen reader is told when a search ends (PF-56). It repeats no sentence of the page. */
export function searchSaid(count: number): string {
  return count === 1 ? UI.searchDoneOne : fill(UI.searchDone, { count });
}

export type LeadNumber = { icon: IconName; value: number; label: string };

export function leadNumbers(ranked: readonly RankedLead[], onBoard: ReadonlySet<string>): LeadNumber[] {
  const strong = withFit(ranked, "high");
  const medium = withFit(ranked, "medium");
  return [
    { icon: "check", value: strong, label: strong === 1 ? UI.numberStrongOne : UI.numberStrong },
    { icon: "half", value: medium, label: medium === 1 ? UI.numberMediumOne : UI.numberMedium },
    { icon: "people", value: ranked.length, label: ranked.length === 1 ? UI.numberLeadsOne : UI.numberLeads },
    { icon: "outreach", value: ranked.filter((r) => onBoard.has(leadKey(r.lead))).length, label: UI.onOutreach },
  ];
}
