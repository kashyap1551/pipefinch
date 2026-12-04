import { readFileSync } from "node:fs";
import type { LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { OWNER_RUN } from "../ai/allowance";
import { evalAiReport } from "../ai/failure";
import { modelName } from "../ai/model";
import { EXAMPLES, type Example } from "../demo/examples";
import { readInstructions } from "../icp/instructions";
import { proposeIcp, serverProposeDeps, type ProposeDeps } from "../icp/propose";
import { icpRequestHash } from "../icp/requestHash";
import { explainFailures } from "./explain";
import { ANSWER_KEYS } from "./keys";
import { onlyOf } from "./only";
import { RULES, scoreProposal } from "./score";

// `npm run eval:icp`. With --dry: the saved, invented answers of fixtures/groq, no call at all. Without: a REAL run, which needs
// ICP_EVAL_GO=yes (the owner sets it, for that run only) and AI_ENABLED=true. `--only T1` takes one business alone: with a real
// run, exactly one request.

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

function savedModel(example: Example): LanguageModel {
  const saved = JSON.parse(readFileSync(`fixtures/groq/${example.id}.json`, "utf8"));
  return new MockLanguageModelV4({ doGenerate: async () => saved });
}

const yes = (ok: boolean) => (ok ? "yes" : "no");

/** `key`: the AI key in use, to blank it out of a line about a failed call. */
type TableOptions = { log: EvalOptions["log"]; examples: readonly Example[]; showProfiles: boolean; key?: string; between?: () => Promise<unknown> };

async function table(deps: (example: Example) => ProposeDeps, { log, examples, showProfiles, key, between }: TableOptions) {
  log(`| Business | ${RULES.join(" | ")} | match |`);
  log(`| - |${" - |".repeat(RULES.length)} - |`);
  let matches = 0;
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
    const score = scoreProposal(result.proposal, result.unsupported, ANSWER_KEYS[example.id]);
    if (score.matches) matches++;
    reasons.push(...explainFailures(example.id, result, ANSWER_KEYS[example.id]));
    log(`| ${example.id} | ${RULES.map((rule) => yes(score.rules[rule])).join(" | ")} | ${yes(score.matches)} |`);
    if (showProfiles) details.push(`${example.id}: ${JSON.stringify(result.proposal)}`);
  }
  const target = examples.length === EXAMPLES.length ? ` (target: ${TARGET} of ${EXAMPLES.length})` : "";
  log(`${matches} of ${examples.length} match${target}`);
  reasons.forEach(log);
  details.forEach(log);
}

export async function runEval(argv: readonly string[], env: Record<string, string | undefined>, { log, model, pause = wait }: EvalOptions): Promise<number> {
  const only = onlyOf(argv, EXAMPLES, (example) => example.id);
  if (!only.ok) {
    log(`No call was made. ${only.message}`);
    return 1;
  }
  const examples = only.one ? [only.one] : EXAMPLES;
  const descriptions = examples.map((e) => e.description);
  log(`Request hash: ${icpRequestHash(descriptions, modelName(env))} (model ${modelName(env)}, ${descriptions.length} ${descriptions.length === 1 ? "description" : "descriptions"})`);

  if (argv.includes("--dry")) {
    log("Saved answers only (invented, fixtures/groq). No call was made. They say nothing about how good the model is.");
    const dry = (example: Example): ProposeDeps => ({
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
  const real = serverProposeDeps(env, OWNER_RUN);
  if (!real.switches.aiEnabled) {
    log("No call was made. AI is switched off: a real run also needs AI_ENABLED=true.");
    return 1;
  }
  log(only.one ? "One business: one request, not sent again if it fails." : "A real run takes a little over four minutes: it waits a minute between two calls.");
  const asked = { ...real, ...(model ? { model } : {}), ...(only.one ? { maxRetries: 0 } : {}) };
  await table(() => asked, { log, examples, showProfiles: true, key: env.GROQ_API_KEY, between: () => pause(PAUSE_MS) });
  return 0;
}
