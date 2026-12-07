// What is left of each free monthly allowance, as far as THIS server instance knows. In memory only: a restart or a second instance
// starts with "unknown", and then the provider's own limit is the stop (People Data Labs answers 402, Hunter 429). Nothing here is
// a money guard: every account is a free plan with no payment card (docs/DECISIONS.md, 2026-12-07).

/** One search returns at most this many real records, and the server refuses to ask for more (PF-41: the owner's decision of 2026-12-07). */
export const LIVE_SEARCH_MAX = 5;
/** A search is refused when People Data Labs is known to have fewer than this many credits left. */
export const PDL_RESERVE = 10;
/** An email lookup is refused when Hunter is known to have fewer than this many left. */
export const HUNTER_RESERVE = 2;
/** Hunter's free account call is made at most this often per instance. */
export const HUNTER_ACCOUNT_EVERY_MS = 10 * 60 * 1000;

export type MonthlyState = {
  /** From the headers of the last search's own answer. Never from an extra request. */
  pdl: { left: number; at: Date } | null;
  /** From Hunter's free account call; `left` is null when that call did not answer. */
  hunter: { left: number | null; at: Date } | null;
};

export const newMonthlyState = (): MonthlyState => ({ pdl: null, hunter: null });

/** The one state the routes of a running server use. */
export const sharedMonthly = newMonthlyState();

/** Known, and under the reserve. Unknown is not "used up": the provider's own limit decides. */
export const pdlUsedUp = (state: MonthlyState): boolean => state.pdl !== null && state.pdl.left < PDL_RESERVE;
export const hunterUsedUp = (left: number | null): boolean => left !== null && left < HUNTER_RESERVE;

/** The cached Hunter value, while it is younger than the interval; otherwise undefined: ask again. */
export function freshHunter(state: MonthlyState, now: Date): { left: number | null } | undefined {
  const known = state.hunter;
  return known && now.getTime() - known.at.getTime() < HUNTER_ACCOUNT_EVERY_MS ? { left: known.left } : undefined;
}
