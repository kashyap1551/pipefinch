// "New in role": the record's job start date is a year and a month in the current month or the three full months before it.
// A year alone, a date we cannot read, no date, or a date still to come gives nothing. Pure; the clock is a parameter.

/** How many full months before the current one still count as new. */
export const NEW_MONTHS = 3;

const MONTH = /^(\d{4})-(\d{2})(?:-\d{2})?$/;

/** The record's start date as a count of months, or null when it states no month. */
function monthNumber(date: string | undefined): number | null {
  const found = date ? MONTH.exec(date) : null;
  if (!found) return null;
  const month = Number(found[2]);
  return month >= 1 && month <= 12 ? Number(found[1]) * 12 + (month - 1) : null;
}

/** The year and the month (1 to 12) the record's start date states, or null when it states no month (PF-36: the email names them). */
export function startMonth(jobStartDate: string | undefined): { year: number; month: number } | null {
  const found = jobStartDate ? MONTH.exec(jobStartDate) : null;
  if (!found) return null;
  const month = Number(found[2]);
  return month >= 1 && month <= 12 ? { year: Number(found[1]), month } : null;
}

export function newInRole(jobStartDate: string | undefined, now: Date): boolean {
  const started = monthNumber(jobStartDate);
  if (started === null) return false;
  const age = now.getUTCFullYear() * 12 + now.getUTCMonth() - started;
  return age >= 0 && age <= NEW_MONTHS;
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11" as "Nov 2026". */
export function monthYear(jobStartDate: string): string {
  const found = MONTH.exec(jobStartDate);
  return found ? `${MONTH_NAMES[Number(found[2]) - 1] ?? found[2]} ${found[1]}` : jobStartDate;
}
