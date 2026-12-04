import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { OWNER_RUN } from "../ai/allowance";
import { sentSchema } from "../ai/answerFormat";
import { evalAiReport } from "../ai/failure";
import { modelName } from "../ai/model";
import { GENERATION_SETTINGS } from "../ai/settings";
import { buildDraftPrompt, draftEmail, draftSchema, serverDraftDeps, type DraftDeps } from "../email/draft";
import { checkDraft } from "../email/draftCheck";
import { DRAFT_MESSAGES } from "../email/draftMessages";
import type { Draft, DraftInput } from "../email/draftTypes";
import { readEmailInstructions } from "../email/instructions";
import { REAL_CASES, SAVED_EMAILS, type EmailCase } from "./emailCases";
import { onlyOf } from "./only";

// `npm run eval:email`. With --dry: the saved, invented answers of fixtures/groq run through our checks, no call at all. Without: a
// REAL run, which needs EMAIL_EVAL_GO=yes (the owner sets it, for that run only) and AI_ENABLED=true. The checks can only say that
// a draft breaks no rule our code knows. Whether it is a GOOD email, a person has to read: so every draft is printed, the refused
// ones too, under every reason against it. That is for the invented leads of lib/eval/emailCases.ts only.
// `--only <saved answer>` takes that answer's case alone: with a real run, exactly one request.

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
export function emailRequestHash(model: string, cases: readonly EmailCase[] = REAL_CASES): string {
  const request = { model, instructions: readEmailInstructions(), schema: sentSchema(draftSchema), settings: GENERATION_SETTINGS, prompts: cases.map(buildDraftPrompt) };
  return createHash("sha256").update(JSON.stringify(request), "utf8").digest("hex").slice(0, 10);
}

const savedModel = (file: string) => (): LanguageModel => {
  const saved = JSON.parse(readFileSync(`fixtures/groq/${file}.json`, "utf8"));
  return new MockLanguageModelV4({ doGenerate: async () => saved });
};

/** What our checks said against a rejected draft, without the sentence that always leads it. */
const why = (message: string) => message.replace(DRAFT_MESSAGES.rejected, "").trim();

/** One draft as printed under the table. */
function shown(name: string, draft: Draft, input: DraftInput): string {
  const reasons = checkDraft(draft, input);
  const head = reasons.length ? `rejected ---\nReason: ${reasons.join(" ")}` : "accepted ---";
  return `\n--- ${name}: ${head}\nSubject: ${draft.subject}\n\n${draft.body}`;
}

async function dry({ log, model }: EmailEvalOptions, answers: typeof SAVED_EMAILS): Promise<number> {
  log("Saved answers only (invented, fixtures/groq). No call was made. They say nothing about how good the model is.");
  log("| Saved answer | Language | Expected | Result | As expected | Reason |");
  log("| - | - | - | - | - | - |");
  let right = 0;
  const drafts: string[] = [];
  for (const { file, input, accepted } of answers) {
    const seen = (draft: Draft) => void drafts.push(shown(file, draft, input));
    const deps: DraftDeps = { ...OWNER_RUN, switches: { dataEnabled: false, aiEnabled: true, ownKeysEnabled: false }, model: model ?? savedModel(file), instructions: readEmailInstructions, seen };
    const result = await draftEmail(input, deps);
    const asExpected = result.ok === accepted && (result.ok || result.error.kind === "rejected");
    if (asExpected) right++;
    log(`| ${file} | ${input.language} | ${accepted ? "accept" : "reject"} | ${result.ok ? "accepted" : "rejected"} | ${asExpected ? "yes" : "no"} | ${result.ok ? "" : why(result.error.message)} |`);
  }
  log(`${right} of ${answers.length} as expected`);
  drafts.forEach(log);
  return right === answers.length ? 0 : 1;
}

export async function runEmailEval(argv: readonly string[], env: Record<string, string | undefined>, options: EmailEvalOptions): Promise<number> {
  const { log, model, pause = wait } = options;
  const only = onlyOf(argv, SAVED_EMAILS, (saved) => saved.file);
  if (!only.ok) {
    log(`No call was made. ${only.message}`);
    return 1;
  }
  const cases = only.one ? [only.one.input] : REAL_CASES;
  log(`Request hash: ${emailRequestHash(modelName(env), cases)} (model ${modelName(env)}, ${cases.length} ${cases.length === 1 ? "draft" : "drafts"})`);
  if (argv.includes("--dry")) return dry(options, only.one ? [only.one] : SAVED_EMAILS);

  if (env.EMAIL_EVAL_GO !== "yes") {
    log("No call was made. A real run needs EMAIL_EVAL_GO=yes, set by the owner for that run. For saved answers, add --dry.");
    return 1;
  }
  const real = serverDraftDeps(env, OWNER_RUN);
  if (!real.switches.aiEnabled) {
    log("No call was made. AI is switched off: a real run also needs AI_ENABLED=true.");
    return 1;
  }
  log(only.one ? "One case: one request, not sent again if it fails." : "A real run takes a little over three minutes: it waits a minute between two calls.");
  log("| Case | Language | Result | Reason |");
  log("| - | - | - | - |");
  let accepted = 0;
  const drafts: string[] = [];
  const failures: string[] = [];
  for (const [index, input] of cases.entries()) {
    if (index > 0) await pause(PAUSE_MS);
    const report = evalAiReport((line) => failures.push(`${input.id}: ${line}`), env.GROQ_API_KEY);
    const seen = (draft: Draft) => void drafts.push(shown(input.id, draft, input));
    const result = await draftEmail(input, { ...real, ...(model ? { model } : {}), report, seen, ...(only.one ? { maxRetries: 0 } : {}) });
    if (result.ok) accepted++;
    log(`| ${input.id} | ${input.language} | ${result.ok ? "accepted" : result.error.kind === "rejected" ? "rejected" : `no answer (${result.error.kind})`} | ${result.ok ? "" : why(result.error.message)} |`);
  }
  log(`${accepted} of ${cases.length} accepted by our checks. Read the drafts: the checks do not judge how good they are.`);
  failures.forEach(log);
  drafts.forEach(log);
  return 0;
}
