import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { OWNER_RUN } from "../ai/allowance";
import type { createBudget } from "../ai/budget";
import { evalAiReport } from "../ai/failure";
import { stepModel } from "../ai/provider";
import { JOB_LEVELS, JOB_ROLES } from "../leads/vocab";
import { readTitleInstructions, readTitlesWithAi, serverTitleDeps, type TitleDeps } from "../ranking/titleService";
import { titleKey } from "../ranking/titleRules";
import { scoreRun, type Given, type Score, type SetTitle } from "./titleSet";

// PF-84, Phase B: one real call with the 50 titles of docs/quality/TITLE-SET.md, run by scripts/pf84-titles.ts. The bars are written in
// docs/rounds/PF-84.md before the run; scoreRun (lib/eval/titleSet.ts) judges them. Everything written goes to private/pf84/ (git ignores it).

export const LIMIT_USD = 0.2;

type Env = Record<string, string | undefined>;
type Budget = ReturnType<typeof createBudget>;

/** Which model: the step's own (the cheapest, Claude Haiku 5.5), or, only if it failed, the dearer one the research step uses (Claude Sonnet 5.5). */
export type Choice = "haiku" | "sonnet";
const STEP_OF: Record<Choice, "titles" | "research"> = { haiku: "titles", sonnet: "research" };

/**
 * How many answers the code threw away: a role or a level that is not on our lists (and is not "cannot tell"), a title nobody asked
 * about, and a second answer for a title already answered.
 */
export function thrownAway(raw: unknown, asked: readonly string[]): number {
  const list = typeof raw === "object" && raw !== null && Array.isArray((raw as { titles?: unknown }).titles) ? (raw as { titles: unknown[] }).titles : [];
  const keys = new Set(asked.map(titleKey));
  const given = new Set<string>();
  const roles: readonly string[] = JOB_ROLES;
  const levels: readonly string[] = JOB_LEVELS;
  let count = 0;
  for (const entry of list) {
    const { title, role, level } = (typeof entry === "object" && entry !== null ? entry : {}) as Record<string, unknown>;
    const key = typeof title === "string" ? titleKey(title) : "";
    if (!keys.has(key) || given.has(key)) {
      count++;
      continue;
    }
    given.add(key);
    if (role !== "cannot tell" && !(typeof role === "string" && roles.includes(role))) count++;
    if (level !== "cannot tell" && !(typeof level === "string" && levels.includes(level))) count++;
  }
  return count;
}

export type TitleRun = {
  choice: Choice;
  ran: boolean;
  why?: string;
  costUsd: number;
  score?: Score;
  /** What the AI gave for each title after our checks, by number in the set. */
  given: Record<number, Given>;
  thrownAway: number;
};

export type Run = {
  env: Env;
  budget: Budget;
  log: (line: string) => void;
  set: readonly SetTitle[];
  choice: Choice;
  folder: string;
  /** For the tests only: the real run leaves it as it is (the real model through OpenRouter, behind the budget). */
  override?: Partial<TitleDeps>;
};

const isBudgetStop = (error: unknown): boolean => error instanceof Error && (error.name === "BudgetStopError" || isBudgetStop(error.cause));

export async function runTitleSet({ env, budget, log, set, choice, folder, override }: Run): Promise<TitleRun> {
  const route: Env = { ...env, AI_ENABLED: "true", AI_PROVIDER: "openrouter" };
  mkdirSync(folder, { recursive: true });
  let stopped = false;
  let raw: unknown;
  const deps: TitleDeps = {
    ...serverTitleDeps(route, OWNER_RUN, "pf84:titles"),
    callRoute: undefined,
    instructions: readTitleInstructions,
    model: () => budget.watch(stepModel(STEP_OF[choice], route)),
    report: (error, context) => {
      if (isBudgetStop(error)) stopped = true;
      evalAiReport(log, route.OPENROUTER_API_KEY)(error, context);
    },
    seen: (answer) => {
      raw = answer;
    },
    ...override,
  };

  const asked = set.map((t) => t.title);
  const result = await readTitlesWithAi(asked, deps);
  const run: TitleRun = { choice, ran: result.ok, costUsd: budget.spentUsd(), given: {}, thrownAway: 0 };
  if (!result.ok) {
    run.why = stopped ? "stopped before the budget" : result.why;
    log(`NOT RUN (${run.why}).`);
  } else {
    const given = new Map<number, Given>(set.map((t) => [t.n, result.readings.get(titleKey(t.title)) ?? { role: null, level: null }]));
    run.given = Object.fromEntries(given);
    run.thrownAway = thrownAway(raw, asked);
    run.score = scoreRun(set, given);
  }
  writeFileSync(join(folder, `result-${choice}.json`), JSON.stringify(run, null, 2));
  return run;
}

/** The saved answers of an earlier run, scored again on the set as it stands now (the owner or the reviewer may have corrected an expected answer). No call, no cost. */
export function rescore(set: readonly SetTitle[], run: TitleRun): TitleRun {
  const given = new Map<number, Given>(set.map((t) => [t.n, run.given[t.n] ?? { role: null, level: null }]));
  return { ...run, score: scoreRun(set, given) };
}

export function describeRun(run: TitleRun): string[] {
  const out = [`Model: ${run.choice === "haiku" ? "Claude Haiku 5.5" : "Claude Sonnet 5.5"} (OpenRouter). Cost: $${run.costUsd.toFixed(4)} of $${LIMIT_USD.toFixed(2)}.`];
  if (!run.score) return [...out, `NOT RUN: ${run.why ?? "no answer"}.`];
  const { total, right, wrongRoles, misses, pass } = run.score;
  out.push(`Bar 1, at least 45 of ${total} right: ${right} right — ${pass.right ? "PASS" : "FAIL"}.`);
  out.push(`Bar 2, no wrong role: ${wrongRoles} wrong — ${pass.noWrongRole ? "PASS" : "FAIL"}.`);
  out.push(`Both bars: ${pass.both ? "PASS" : "FAIL"}. Answers our code threw away: ${run.thrownAway}.`);
  for (const m of misses) out.push(`  miss #${m.n} "${m.title}": expected ${m.expected.role} / ${m.expected.level}, AI gave ${m.given.role} / ${m.given.level}${m.wrongRole ? " (WRONG ROLE)" : ""}`);
  return out;
}
