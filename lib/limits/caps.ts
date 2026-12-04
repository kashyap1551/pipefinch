// Daily caps for OUR keys, so a demo cannot burn through the free credits. PDL is counted in records, Hunter in lookups, the AI
// (both its jobs together) in calls.
// Pure: state goes in, new state comes out. Where the state is kept is a UsageStore (lib/limits/memoryStore.ts).

export type CappedProvider = "pdl" | "hunter" | "ai";
export type Caps = Record<CappedProvider, number>;
export type Usage = { day: string; used: Record<CappedProvider, number> };

export interface UsageStore {
  load(day: string): Promise<Usage>;
  /** Reads, changes and saves a day's usage as ONE step, so that two requests at once cannot both take the last units. */
  update<T>(day: string, change: (usage: Usage) => { usage: Usage; result: T }): Promise<T>;
}

export const DEFAULT_CAPS: Caps = { pdl: 20, hunter: 5, ai: 20 };

const CAP_VARIABLES: Record<CappedProvider, string> = { pdl: "PDL_DAILY_RECORD_CAP", hunter: "HUNTER_DAILY_LOOKUP_CAP", ai: "AI_DAILY_CALL_CAP" };

function readCap(raw: string | undefined, fallback: number): number {
  const value = raw?.trim();
  if (!value) return fallback;
  return /^\d+$/.test(value) ? Number(value) : 0; // a setting we cannot read spends nothing
}

export function readCaps(env: Record<string, string | undefined>): Caps {
  return {
    pdl: readCap(env[CAP_VARIABLES.pdl], DEFAULT_CAPS.pdl),
    hunter: readCap(env[CAP_VARIABLES.hunter], DEFAULT_CAPS.hunter),
    ai: readCap(env[CAP_VARIABLES.ai], DEFAULT_CAPS.ai),
  };
}

export function usageDay(now: Date): string {
  return now.toISOString().slice(0, 10); // UTC
}

export function emptyUsage(day: string): Usage {
  return { day, used: { pdl: 0, hunter: 0, ai: 0 } };
}

const today = (usage: Usage, now: Date): Usage => (usage.day === usageDay(now) ? usage : emptyUsage(usageDay(now)));

export function remaining(usage: Usage, provider: CappedProvider, caps: Caps, now: Date): number {
  return Math.max(0, caps[provider] - today(usage, now).used[provider]);
}

export type Reservation = { ok: true; usage: Usage } | { ok: false; usage: Usage; remaining: number };

/** Takes units BEFORE a call is made: all of them or none. */
export function reserve(usage: Usage, provider: CappedProvider, units: number, caps: Caps, now: Date): Reservation {
  if (!Number.isInteger(units) || units < 1) throw new Error("units must be a whole number of at least 1");
  const current = today(usage, now);
  const left = remaining(current, provider, caps, now);
  if (units > left) return { ok: false, usage: current, remaining: left };
  return { ok: true, usage: { day: current.day, used: { ...current.used, [provider]: current.used[provider] + units } } };
}

/** After the call: replace what was reserved by what was really spent. */
export function settle(usage: Usage, provider: CappedProvider, call: { day: string; reserved: number; spent: number }): Usage {
  if (usage.day !== call.day) return usage;
  const used = Math.max(0, usage.used[provider] - call.reserved + call.spent);
  return { day: usage.day, used: { ...usage.used, [provider]: used } };
}
