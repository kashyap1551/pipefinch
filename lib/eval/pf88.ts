import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { OWNER_RUN } from "../ai/allowance";
import type { createBudget } from "../ai/budget";
import { evalAiReport } from "../ai/failure";
import { estimateTokens } from "../ai/guard";
import { AI_STEPS } from "../ai/models";
import { HAIKU_PRICE } from "../ai/prices";
import { stepModel } from "../ai/provider";
import { readMeaningInstructions } from "../research/instructions";
import { buildMeaningPrompt, judgeClaims, serverMeaningDeps, type Claim, type MeaningDeps } from "../research/meaning";

// PF-88: the 20 pairs of fixtures/meaning/pairs.json, judged by the meaning check, run by scripts/pf88-meaning.ts. The bars are written in
// docs/rounds/PF-88.md before any run; scorePairs judges them. Tonight nothing is run for real: the dry run (estimateRun) prints the cost
// and makes no call. A real run is the owner's, with PF88_GO=yes. Everything a real run writes goes to private/pf88/ (git ignores it).

export const LIMIT_USD = 0.05;
/** Claims in one call of the real run: 20 pairs in 4 calls of 5 (the app asks about all the claims of one research in one call). */
export const PER_CALL = 5;
export const PRICE_SOURCE = "https://openrouter.ai/anthropic/claude-haiku-5.5 (list price, read 2026-12-07; lib/ai/prices.ts)";

export const pairSchema = z.strictObject({
  id: z.string().regex(/^[SN]\d\d$/),
  kind: z.enum(["reason", "fact"]),
  type: z.string().optional(),
  company: z.string().optional(),
  sentence: z.string().min(1),
  quote: z.string().min(1),
  supports: z.boolean(),
  why: z.string().min(1),
});
export type Pair = z.infer<typeof pairSchema>;

export const pairsFileSchema = z.strictObject({ about: z.string(), pairs: z.array(pairSchema) });

export const readPairs = (json: string): Pair[] => pairsFileSchema.parse(JSON.parse(json)).pairs;

/** The claims of one call: numbered from 1, in the order given. */
export const toClaims = (pairs: readonly Pair[]): Claim[] => pairs.map((p, i) => ({ id: i + 1, sentence: p.sentence, quote: p.quote }));

export function inCalls<T>(list: readonly T[], size = PER_CALL): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

export type Score = {
  total: number;
  /** The judge agreed with the hand-written answer. */
  right: number;
  /** A pair that does not support, judged as supporting: the harm the check exists to stop. */
  wrongYes: string[];
  /** A pair that supports, judged as not supporting: a true reason lost. */
  wrongNo: string[];
  /** No verdict for the pair (the judge failed): never counted as right. */
  unanswered: string[];
  pass: { right: boolean; noWrongYes: boolean; fewWrongNo: boolean; all: boolean };
};

export const BAR = { right: 18, wrongYes: 0, wrongNo: 2 } as const;

/** answers: the judge's yes or no by pair id; a pair without an entry (or with null) was not answered. */
export function scorePairs(pairs: readonly Pair[], answers: ReadonlyMap<string, boolean | null>): Score {
  const wrongYes: string[] = [];
  const wrongNo: string[] = [];
  const unanswered: string[] = [];
  let right = 0;
  for (const pair of pairs) {
    const said = answers.get(pair.id);
    if (said === undefined || said === null) unanswered.push(pair.id);
    else if (said === pair.supports) right++;
    else if (said) wrongYes.push(pair.id);
    else wrongNo.push(pair.id);
  }
  const pass = {
    right: right >= BAR.right,
    noWrongYes: wrongYes.length <= BAR.wrongYes,
    fewWrongNo: wrongNo.length <= BAR.wrongNo,
  };
  return { total: pairs.length, right, wrongYes, wrongNo, unanswered, pass: { ...pass, all: pass.right && pass.noWrongYes && pass.fewWrongNo } };
}

export type Estimate = {
  pairs: number;
  calls: number;
  model: string;
  tokensIn: number;
  tokensOut: number;
  pricePerMillion: { input: number; output: number };
  priceSource: string;
  costUsd: number;
  /** Every call using all its allowed output tokens: the most the run could cost. */
  worstCaseUsd: number;
  limitUsd: number;
};

/** Tokens the answer to one claim takes: an id, a boolean and a short reason, counted high. */
const OUT_PER_CLAIM = 60;
const OUT_BASE = 30;

/** What a real run would cost, worked out from the texts alone (the same estimate the budget uses, bytes divided by two). No call, no key. */
export function estimateRun(pairs: readonly Pair[], instructions: string): Estimate {
  const calls = inCalls(pairs);
  const tokensIn = calls.reduce((sum, chunk) => sum + estimateTokens(instructions) + estimateTokens(buildMeaningPrompt(toClaims(chunk))), 0);
  const tokensOut = calls.reduce((sum, chunk) => sum + OUT_BASE + OUT_PER_CLAIM * chunk.length, 0);
  const dollars = (inTokens: number, outTokens: number) => (inTokens * HAIKU_PRICE.input + outTokens * HAIKU_PRICE.output) / 1_000_000;
  return {
    pairs: pairs.length,
    calls: calls.length,
    model: `Claude Haiku 5.5 (${AI_STEPS.meaning.openRouterModel} on OpenRouter), effort ${AI_STEPS.meaning.effort}`,
    tokensIn,
    tokensOut,
    pricePerMillion: { ...HAIKU_PRICE },
    priceSource: PRICE_SOURCE,
    costUsd: dollars(tokensIn, tokensOut),
    worstCaseUsd: dollars(tokensIn, calls.length * AI_STEPS.meaning.maxTokens),
    limitUsd: LIMIT_USD,
  };
}

export function describeEstimate(e: Estimate): string[] {
  return [
    `DRY RUN: no call was made, no key was read.`,
    `Pairs: ${e.pairs} (10 support, 10 do not), in ${e.calls} calls of up to ${PER_CALL}.`,
    `Model: ${e.model}.`,
    `Tokens (estimated): about ${e.tokensIn} in, about ${e.tokensOut} out.`,
    `Price per million tokens: $${e.pricePerMillion.input.toFixed(2)} in, $${e.pricePerMillion.output.toFixed(2)} out. Source: ${e.priceSource}.`,
    `Estimated cost: $${e.costUsd.toFixed(4)}. Worst case (every call uses all its ${AI_STEPS.meaning.maxTokens} output tokens): $${e.worstCaseUsd.toFixed(4)}.`,
    `Cap of the real run: $${e.limitUsd.toFixed(2)}. The run stops before a call that could pass it.`,
    `The real run is PF88_GO=yes npm run pf88 (the owner's).`,
  ];
}

type Env = Record<string, string | undefined>;
type Budget = ReturnType<typeof createBudget>;

const isBudgetStop = (error: unknown): boolean => error instanceof Error && (error.name === "BudgetStopError" || isBudgetStop(error.cause));

export type PairRun = {
  ran: boolean;
  why?: string;
  costUsd: number;
  /** The judge's answer by pair id; null where there was none. */
  answers: Record<string, boolean | null>;
  score?: Score;
  /** The judge's own reasons, by pair id (for the owner to read; never shown to a visitor). */
  reasons: Record<string, string>;
};

export type Run = {
  env: Env;
  budget: Budget;
  log: (line: string) => void;
  pairs: readonly Pair[];
  folder: string;
  /** For the tests only: the real run leaves it as it is (the real model through OpenRouter, behind the budget). */
  override?: Partial<MeaningDeps>;
};

export async function runPairs({ env, budget, log, pairs, folder, override }: Run): Promise<PairRun> {
  const route: Env = { ...env, AI_ENABLED: "true", AI_PROVIDER: "openrouter" };
  mkdirSync(folder, { recursive: true });
  let stopped = false;
  const deps: MeaningDeps = {
    ...serverMeaningDeps(route, OWNER_RUN, "/api/research"),
    callRoute: undefined,
    model: () => budget.watch(stepModel("meaning", route)),
    instructions: readMeaningInstructions,
    report: (error, context) => {
      if (isBudgetStop(error)) stopped = true;
      evalAiReport(log, route.OPENROUTER_API_KEY)(error, context);
    },
    notRun: () => {},
    ...override,
  };

  const answers = new Map<string, boolean | null>(pairs.map((p) => [p.id, null]));
  const reasons: Record<string, string> = {};
  let why: string | undefined;
  for (const chunk of inCalls(pairs)) {
    const judged = await judgeClaims(toClaims(chunk), deps);
    if (!judged.ok) {
      why ??= stopped ? "stopped before the budget" : judged.why;
      log(`A call did not hold (${stopped ? "stopped before the budget" : judged.why}); its ${chunk.length} pairs count as not answered.`);
      if (stopped) break;
      continue;
    }
    chunk.forEach((pair, i) => {
      const verdict = judged.verdicts.get(i + 1);
      answers.set(pair.id, verdict ? verdict.supports : null);
      if (verdict) reasons[pair.id] = verdict.why;
    });
  }
  const answered = [...answers.values()].some((a) => a !== null);
  const run: PairRun = {
    ran: answered,
    ...(why ? { why } : {}),
    costUsd: budget.spentUsd(),
    answers: Object.fromEntries(answers),
    reasons,
    ...(answered ? { score: scorePairs(pairs, answers) } : {}),
  };
  writeFileSync(join(folder, "result.json"), JSON.stringify(run, null, 2));
  return run;
}

export function describeRun(run: PairRun): string[] {
  const out = [`Model: Claude Haiku 5.5 (OpenRouter). Cost: $${run.costUsd.toFixed(4)} of $${LIMIT_USD.toFixed(2)}.`];
  if (!run.score) return [...out, `NOT RUN: ${run.why ?? "no answer"}.`];
  const { total, right, wrongYes, wrongNo, unanswered, pass } = run.score;
  out.push(`Bar 1, at least ${BAR.right} of ${total} right: ${right} right — ${pass.right ? "PASS" : "FAIL"}.`);
  out.push(`Bar 2, no pair that does not support judged "supports": ${wrongYes.length} (${wrongYes.join(", ") || "none"}) — ${pass.noWrongYes ? "PASS" : "FAIL"}.`);
  out.push(`Bar 3, at most ${BAR.wrongNo} true pairs rejected: ${wrongNo.length} (${wrongNo.join(", ") || "none"}) — ${pass.fewWrongNo ? "PASS" : "FAIL"}.`);
  out.push(`All bars: ${pass.all ? "PASS" : "FAIL"}.${unanswered.length ? ` Not answered: ${unanswered.join(", ")}.` : ""}`);
  return out;
}
