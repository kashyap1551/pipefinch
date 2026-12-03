import { readFileSync } from "node:fs";
import type { LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { OWNER_RUN } from "../ai/allowance";
import { modelName } from "../ai/model";
import { EXAMPLES, type Example } from "../demo/examples";
import { readInstructions } from "../icp/instructions";
import { proposeIcp, serverProposeDeps, type ProposeDeps } from "../icp/propose";
import { icpRequestHash } from "../icp/requestHash";
import { ANSWER_KEYS } from "./keys";
import { RULES, scoreProposal } from "./score";

// `npm run eval:icp`. With --dry: the saved, invented answers of fixtures/groq, no call at all. Without: a REAL run, which needs
// ICP_EVAL_GO=yes (the owner sets it, for that run only) and AI_ENABLED=true.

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

type TableOptions = { log: EvalOptions["log"]; showProfiles: boolean; between?: () => Promise<unknown> };

async function table(deps: (example: Example) => ProposeDeps, { log, showProfiles, between }: TableOptions) {
  log(`| Business | ${RULES.join(" | ")} | match |`);
  log(`| - |${" - |".repeat(RULES.length)} - |`);
  let matches = 0;
  const details: string[] = [];
  for (const [index, example] of EXAMPLES.entries()) {
    if (index > 0) await between?.();
    const result = await proposeIcp(example.description, deps(example));
    if (!result.ok) {
      log(`| ${example.id} |${" - |".repeat(RULES.length)} no |`);
      details.push(`${example.id}: no answer (${result.error.kind})`);
      continue;
    }
    const score = scoreProposal(result.proposal, result.unsupported, ANSWER_KEYS[example.id]);
    if (score.matches) matches++;
    log(`| ${example.id} | ${RULES.map((rule) => yes(score.rules[rule])).join(" | ")} | ${yes(score.matches)} |`);
    if (showProfiles) details.push(`${example.id}: ${JSON.stringify(result.proposal)}`);
  }
  log(`${matches} of ${EXAMPLES.length} match (target: ${TARGET} of ${EXAMPLES.length})`);
  details.forEach(log);
}

export async function runEval(argv: readonly string[], env: Record<string, string | undefined>, { log, model, pause = wait }: EvalOptions): Promise<number> {
  const descriptions = EXAMPLES.map((e) => e.description);
  log(`Request hash: ${icpRequestHash(descriptions, modelName(env))} (model ${modelName(env)}, ${descriptions.length} descriptions)`);

  if (argv.includes("--dry")) {
    log("Saved answers only (invented, fixtures/groq). No call was made. They say nothing about how good the model is.");
    const dry = (example: Example): ProposeDeps => ({
      ...OWNER_RUN,
      switches: { dataEnabled: false, aiEnabled: true, ownKeysEnabled: false },
      model: () => savedModel(example),
      instructions: readInstructions,
    });
    await table(dry, { log, showProfiles: false });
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
  log("A real run takes a little over four minutes: it waits a minute between two calls.");
  await table(() => (model ? { ...real, model } : real), { log, showProfiles: true, between: () => pause(PAUSE_MS) });
  return 0;
}
