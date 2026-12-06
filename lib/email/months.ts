import type { Lead } from "../leads/types";
import { DEMO_DAY } from "../ranking/rank";
import { newInRole, startMonth } from "../ranking/newInRole";
import type { Language } from "./draftTypes";

// The one fact about a date a first email may rest on (PF-36): the month and year a person started in their role, given only where
// the ranking calls the lead "New in role" (the same rule and the same clock, lib/ranking/newInRole.ts; an invented demo lead is
// measured against the fixed day of the demo). The model is given it in English ("October 2026"); a German draft writes the month
// in German. Pure; safe to load in the browser.

export const MONTH_NAMES: Readonly<Record<Language, readonly string[]>> = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  de: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
};

/** What `person.startedInRole` may hold: an English month name, a space, a year. */
export const STARTED_IN_ROLE = new RegExp(`^(?:${MONTH_NAMES.en.join("|")}) \\d{4}$`);

/** The fact, "October 2026", or null: the lead is not new in role, or the record states no month. */
export function startedInRole(lead: Lead, now: Date = new Date()): string | null {
  const demo = lead.source === "demo";
  if (!newInRole(lead.jobStartDate, demo ? new Date(`${DEMO_DAY}T12:00:00Z`) : now)) return null;
  const start = startMonth(lead.jobStartDate);
  return start ? `${MONTH_NAMES.en[start.month - 1]} ${start.year}` : null;
}

/** The fact in the language of the draft: "October 2026" is "Oktober 2026" in German. */
export function startedInRoleIn(fact: string, language: Language): string {
  const [month, year] = fact.split(" ");
  const index = MONTH_NAMES.en.indexOf(month);
  return index < 0 ? fact : `${MONTH_NAMES[language][index]} ${year}`;
}
