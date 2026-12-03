import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { z } from "zod";
import { OWNER_RUN } from "../ai/allowance";
import { modelName } from "../ai/model";
import { GENERATION_SETTINGS } from "../ai/settings";
import { buildDraftPrompt, draftEmail, draftSchema, serverDraftDeps, type DraftDeps } from "../email/draft";
import { DRAFT_MESSAGES } from "../email/draftMessages";
import { readEmailInstructions } from "../email/instructions";
import { REAL_CASES, SAVED_EMAILS } from "./emailCases";

// `npm run eval:email`. With --dry: the saved, invented answers of fixtures/groq run through our checks, no call at all. Without: a
// REAL run, which needs EMAIL_EVAL_GO=yes (the owner sets it, for that run only) and AI_ENABLED=true. The checks can only say that
// a draft breaks no rule our code knows. Whether it is a GOOD email, a person has to read.

/** Between two real calls: the plan limits tokens per minute (docs/DECISIONS.md, "Groq"). */
const PAUSE_MS = 60_000;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export type EmailEvalOptions = {
  log: (line: string) => void;
  /** Replaces the model (tests). */
  model?: () => LanguageModel;
  /** Replaces the waiting between real calls (tests). */
  pause?: (ms: number) => Promise<unknown>;
};

/** A short fingerprint of everything that decides what a real run asks. */
export function emailRequestHash(model: string): string {
  const request = { model, instructions: readEmailInstructions(), schema: z.toJSONSchema(draftSchema), settings: GENERATION_SETTINGS, prompts: REAL_CASES.map(buildDraftPrompt) };
  return createHash("sha256").update(JSON.stringify(request), "utf8").digest("hex").slice(0, 10);
}

const savedModel = (file: string) => (): LanguageModel => {
  const saved = JSON.parse(readFileSync(`fixtures/groq/${file}.json`, "utf8"));
  return new MockLanguageModelV4({ doGenerate: async () => saved });
};

/** What our checks said against a rejected draft, without the sentence that always leads it. */
const why = (message: string) => message.replace(DRAFT_MESSAGES.rejected, "").trim();

async function dry({ log, model }: EmailEvalOptions): Promise<number> {
  log("Saved answers only (invented, fixtures/groq). No call was made. They say nothing about how good the model is.");
  log("| Saved answer | Language | Expected | Result | As expected | Reason |");
  log("| - | - | - | - | - | - |");
  let right = 0;
  for (const { file, input, accepted } of SAVED_EMAILS) {
    const deps: DraftDeps = { ...OWNER_RUN, switches: { dataEnabled: false, aiEnabled: true, ownKeysEnabled: false }, model: model ?? savedModel(file), instructions: readEmailInstructions };
    const result = await draftEmail(input, deps);
    const asExpected = result.ok === accepted && (result.ok || result.error.kind === "rejected");
    if (asExpected) right++;
    log(`| ${file} | ${input.language} | ${accepted ? "accept" : "reject"} | ${result.ok ? "accepted" : "rejected"} | ${asExpected ? "yes" : "no"} | ${result.ok ? "" : why(result.error.message)} |`);
  }
  log(`${right} of ${SAVED_EMAILS.length} as expected`);
  return right === SAVED_EMAILS.length ? 0 : 1;
}

export async function runEmailEval(argv: readonly string[], env: Record<string, string | undefined>, options: EmailEvalOptions): Promise<number> {
  const { log, model, pause = wait } = options;
  log(`Request hash: ${emailRequestHash(modelName(env))} (model ${modelName(env)}, ${REAL_CASES.length} drafts)`);
  if (argv.includes("--dry")) return dry(options);

  if (env.EMAIL_EVAL_GO !== "yes") {
    log("No call was made. A real run needs EMAIL_EVAL_GO=yes, set by the owner for that run. For saved answers, add --dry.");
    return 1;
  }
  const real = serverDraftDeps(env, OWNER_RUN);
  if (!real.switches.aiEnabled) {
    log("No call was made. AI is switched off: a real run also needs AI_ENABLED=true.");
    return 1;
  }
  log("A real run takes a little over three minutes: it waits a minute between two calls.");
  log("| Case | Language | Result | Reason |");
  log("| - | - | - | - |");
  let accepted = 0;
  const drafts: string[] = [];
  for (const [index, input] of REAL_CASES.entries()) {
    if (index > 0) await pause(PAUSE_MS);
    const result = await draftEmail(input, model ? { ...real, model } : real);
    if (result.ok) {
      accepted++;
      drafts.push(`${input.id}:\n${result.draft.subject}\n\n${result.draft.body}`);
    }
    log(`| ${input.id} | ${input.language} | ${result.ok ? "accepted" : result.error.kind === "rejected" ? "rejected" : `no answer (${result.error.kind})`} | ${result.ok ? "" : why(result.error.message)} |`);
  }
  log(`${accepted} of ${REAL_CASES.length} accepted by our checks. Read the drafts: the checks do not judge how good they are.`);
  drafts.forEach(log);
  return 0;
}
