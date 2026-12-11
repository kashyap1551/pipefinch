import { readFileSync } from "node:fs";
import type { LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { OWNER_RUN } from "../ai/allowance";
import { evalAiReport } from "../ai/failure";
import { modelName } from "../ai/model";
import { AI_STEPS } from "../ai/models";
import { anthropicKeyInUse } from "../ai/provider";
import { readInstructions } from "../icp/instructions";
import { proposeIcp, serverProposeDeps, type ProposeDeps } from "../icp/propose";
import { icpRequestHash } from "../icp/requestHash";
import { TEST_BUSINESSES } from "./businesses";
import { ASKABLE_CASES, EVAL_CASES, HELD_OUT, type EvalCase } from "./cases";
import { explainFailures } from "./explain";
import { keyOf } from "./keys";
import { onlyOf } from "./only";
import { RULES, scoreProposal } from "./score";

// `npm run eval:icp`. With --dry: the saved, invented answers of fixtures/groq, no call at all. Without: a REAL run, which needs
// ICP_EVAL_GO=yes (the owner sets it, for that run only) and AI_ENABLED=true. A run asks about T1 to T5 and the held-out H1 to H3,
// and counts the two groups apart. `--only T1` takes one business alone: with a real run, exactly one request.

const TARGET = 4;
/** Between two real calls: the plan limits tokens per minute (docs/DECISIONS.md, "Groq"). */
const PAUSE_MS = 60_000;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export type EvalOptions = {
  log: (line: string) => void;
  /** Replaces the real model (tests). */
  model?: () => LanguageModel;
  /** Replaces the waiting between real calls (tests). */
  pause?: (ms: number) => Promise<unknown>;
};

function savedModel(example: EvalCase): LanguageModel {
  const saved = JSON.parse(readFileSync(`fixtures/groq/${example.id}.json`, "utf8"));
  return new MockLanguageModelV4({ doGenerate: async () => saved });
}

const yes = (ok: boolean) => (ok ? "yes" : "no");

/** `key`: the AI key in use, to blank it out of a line about a failed call. */
type TableOptions = { log: EvalOptions["log"]; examples: readonly EvalCase[]; showProfiles: boolean; key?: string; between?: () => Promise<unknown> };

/**
 * The counts under the table: T1 to T5 against the target, the held-out ones apart; under them the finer field score, the checks
 * passed out of one for each rule of each business. One business alone gets one count of each. A business without an answer passed none.
 */
function totals(asked: readonly EvalCase[], matched: ReadonlySet<string>, passed: ReadonlyMap<string, number>): string[] {
  const count = (group: readonly EvalCase[]) => group.filter((c) => matched.has(c.id)).length;
  const checks = (group: readonly EvalCase[]) => `${group.reduce((sum, c) => sum + (passed.get(c.id) ?? 0), 0)} of ${group.length * RULES.length} checks passed`;
  if (asked.length === 1) return [`${count(asked)} of 1 match`, `Field score: ${checks(asked)}`];
  return [
    `T1 to T5: ${count(TEST_BUSINESSES)} of ${TEST_BUSINESSES.length} match (target ${TARGET} of ${TEST_BUSINESSES.length})`,
    `Held-out H1 to H3: ${count(HELD_OUT)} of ${HELD_OUT.length} match (reported, not tuned)`,
    `Field score, T1 to T5: ${checks(TEST_BUSINESSES)}`,
    `Field score, held-out H1 to H3: ${checks(HELD_OUT)}`,
    `Field score, all ${asked.length}: ${checks(asked)}`,
  ];
}

async function table(deps: (example: EvalCase) => ProposeDeps, { log, examples, showProfiles, key, between }: TableOptions) {
  log(`| Business | ${RULES.join(" | ")} | match |`);
  log(`| - |${" - |".repeat(RULES.length)} - |`);
  const matched = new Set<string>();
  const passed = new Map<string, number>();
  const reasons: string[] = [];
  const details: string[] = [];
  for (const [index, example] of examples.entries()) {
    if (index > 0) await between?.();
    const failures: string[] = [];
    const report = evalAiReport((line) => failures.push(`${example.id}: ${line}`), key);
    const result = await proposeIcp(example.description, { ...deps(example), report });
    if (!result.ok) {
      log(`| ${example.id} |${" - |".repeat(RULES.length)} no |`);
      details.push(`${example.id}: no answer (${result.error.kind})`, ...failures);
      continue;
    }
    const score = scoreProposal(result.proposal, result.unsupported, keyOf(example.id));
    if (score.matches) matched.add(example.id);
    passed.set(example.id, RULES.filter((rule) => score.rules[rule]).length);
    reasons.push(...explainFailures(example.id, result, keyOf(example.id)));
    log(`| ${example.id} | ${RULES.map((rule) => yes(score.rules[rule])).join(" | ")} | ${yes(score.matches)} |`);
    if (showProfiles) details.push(`${example.id}: ${JSON.stringify(result.proposal)}`);
  }
  totals(examples, matched, passed).forEach(log);
  reasons.forEach(log);
  details.forEach(log);
}

export async function runEval(argv: readonly string[], env: Record<string, string | undefined>, { log, model, pause = wait }: EvalOptions): Promise<number> {
  const only = onlyOf(argv, ASKABLE_CASES, (example) => example.id);
  if (!only.ok) {
    log(`No call was made. ${only.message}`);
    return 1;
  }
  const examples = only.one ? [only.one] : EVAL_CASES;
  const descriptions = examples.map((e) => e.description);
  // PF-73: with AI_PROVIDER=anthropic the profile is asked of the model in lib/ai/models.ts.
  const name = env.AI_PROVIDER?.trim().toLowerCase() === "anthropic" ? AI_STEPS.profile.model : modelName(env);
  log(`Request hash: ${icpRequestHash(descriptions, name)} (model ${name}, ${descriptions.length} ${descriptions.length === 1 ? "description" : "descriptions"})`);

  if (argv.includes("--dry")) {
    log("Saved answers only (invented, fixtures/groq). No call was made. They say nothing about how good the model is.");
    const dry = (example: EvalCase): ProposeDeps => ({
      ...OWNER_RUN,
      switches: { dataEnabled: false, aiEnabled: true, ownKeysEnabled: false },
      model: () => savedModel(example),
      instructions: readInstructions,
    });
    await table(dry, { log, examples, showProfiles: false });
    return 0;
  }

  if (env.ICP_EVAL_GO !== "yes") {
    log("No call was made. A real run needs ICP_EVAL_GO=yes, set by the owner for that run. For saved answers, add --dry.");
    return 1;
  }
  const real = serverProposeDeps(env, OWNER_RUN, "eval:icp");
  if (!real.switches.aiEnabled) {
    log("No call was made. AI is switched off: a real run also needs AI_ENABLED=true.");
    return 1;
  }
  log(only.one ? "One business: one request, not sent again if it fails." : "A real run takes about eight minutes: it waits a minute between two calls.");
  // The evals count what the model and the checks do alone: our own reading of buyers (PF-41) is not part of the count.
  const asked = { ...real, ownBuyers: false, ...(model ? { model } : {}), ...(only.one ? { maxRetries: 0 } : {}) };
  await table(() => asked, { log, examples, showProfiles: true, key: anthropicKeyInUse(env) ?? env.GROQ_API_KEY, between: () => pause(PAUSE_MS) });
  return 0;
}
