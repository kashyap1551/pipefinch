import type { Criterion, Outcome, Reason } from "../ranking/rank";
import type { Signal, SignalType } from "./signals";

// The fit score, 1 to 10. CODE ONLY, NO AI: points for what matches the confirmed profile (the reasons of the ranking,
// lib/ranking/rank.ts) and for reasons to call that passed the quote check. Each point is shown with its reason, so the number can
// be added up by hand. The same reasons and signals always give the same score. The table: docs/RESEARCH.md.

export const PROFILE_POINTS: Record<Criterion, number> = { industry: 2, size: 1, hqCountry: 1, role: 2, level: 1 };

/** In the order they are counted. A kind that is not here earns nothing. */
export const SIGNAL_POINTS: readonly (readonly [SignalType, number])[] = [
  ["hiring_sales", 2],
  ["new_product", 1],
  ["expansion", 1],
  ["funding", 1],
  ["new_leader", 1],
  ["partnership", 1],
];
export const MAX_SIGNAL_POINTS = 3;
const LOWEST = 1;

export type ScorePoint =
  | { from: "profile"; criterion: Criterion; points: number; max: number; outcome: Outcome | "any level" }
  | { from: "signal"; type: SignalType; points: number; quote: string };

export type FitScore = { score: number; points: ScorePoint[] };

export function fitScore(reasons: readonly Reason[], signals: readonly Signal[]): FitScore {
  const profile: ScorePoint[] = (Object.keys(PROFILE_POINTS) as Criterion[]).map((criterion) => {
    const max = PROFILE_POINTS[criterion];
    const reason = reasons.find((r) => r.criterion === criterion);
    // The ranking asks nothing about the level when a buyer takes any: that is a match.
    const outcome = reason?.outcome ?? (criterion === "level" ? "any level" : "no evidence");
    return { from: "profile", criterion, max, outcome, points: outcome === "met" || outcome === "any level" ? max : 0 };
  });
  let left = MAX_SIGNAL_POINTS;
  const found: ScorePoint[] = SIGNAL_POINTS.flatMap(([type, worth]) => {
    const signal = signals.find((s) => s.type === type);
    const points = signal ? Math.min(worth, left) : 0;
    if (!signal || points === 0) return [];
    left -= points;
    return [{ from: "signal" as const, type, points, quote: signal.quote }];
  });
  const points = [...profile, ...found];
  return { score: Math.max(LOWEST, points.reduce((sum, p) => sum + p.points, 0)), points };
}
