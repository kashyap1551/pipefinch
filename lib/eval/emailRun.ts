import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { OWNER_RUN } from "../ai/allowance";
import { sentSchema } from "../ai/answerFormat";
import { draftApiKey, draftModelName, draftProvider, type DraftProvider } from "../ai/draftProvider";
import { evalAiReport, isSpendStop, type AiReport } from "../ai/failure";
import { InvalidSettingError } from "../ai/model";
import { generationSettings, OPENROUTER_PROVIDER_PREFERENCES } from "../ai/settings";
import { buildDraftPrompt, draftEmail, draftSchema, serverDraftDeps, type DraftDeps } from "../email/draft";
import { checkDraft } from "../email/draftCheck";
import { DRAFT_MESSAGES } from "../email/draftMessages";
import type { Draft, DraftInput } from "../email/draftTypes";
import { readEmailInstructions } from "../email/instructions";
import { dollars, estimateLines, PRICE_PER_MILLION, RUN_CAP_USD, usd, worstCallUsd } from "./cost";
import { REAL_CASES, SAVED_EMAILS } from "./emailCases";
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
  /** Replaces the run's cost cap in US dollars (tests). */
  capUsd?: number;
};

/**
 * A short fingerprint of everything that decides what a real run asks. PF-38: with OpenRouter the provider and its routing options are
 * part of it; with Groq (the default) the fingerprint is what it always was.
 */
export function emailRequestHash(model: string, cases: readonly DraftInput[] = REAL_CASES, provider: DraftProvider = "groq"): string {
  const request = {
    model,
    instructions: readEmailInstructions(),
    schema: sentSchema(draftSchema),
    settings: generationSettings(provider),
    prompts: cases.map(buildDraftPrompt),
    ...(provider === "openrouter" ? { provider, routing: OPENROUTER_PROVIDER_PREFERENCES } : {}),
  };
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
  const { log, model, pause = wait, capUsd = RUN_CAP_USD } = options;
  let provider: DraftProvider;
  try {
    provider = draftProvider(env);
  } catch (error) {
    if (!(error instanceof InvalidSettingError)) throw error;
    log(`No call was made. ${error.message}.`);
    return 1;
  }
  const only = onlyOf(argv, SAVED_EMAILS, (saved) => saved.file);
  if (!only.ok) {
    log(`No call was made. ${only.message}`);
    return 1;
  }
  const cases = only.one ? [only.one.input] : REAL_CASES;
  const name = draftModelName(env);
  log(`Request hash: ${emailRequestHash(name, cases, provider)} (provider ${provider}, model ${name}, ${cases.length} ${cases.length === 1 ? "draft" : "drafts"})`);
  const paid = provider === "openrouter";
  if (paid) estimateLines(cases, capUsd).forEach(log);
  if (argv.includes("--dry")) return dry(options, only.one ? [only.one] : SAVED_EMAILS);

  if (env.EMAIL_EVAL_GO !== "yes") {
    log("No call was made. A real run needs EMAIL_EVAL_GO=yes, set by the owner for that run. For saved answers, add --dry.");
    return 1;
  }
  const real = serverDraftDeps(env, OWNER_RUN, "eval:email");
  if (!real.switches.aiEnabled) {
    log("No call was made. AI is switched off: a real run also needs AI_ENABLED=true.");
    return 1;
  }
  log(only.one ? "One case: one request, not sent again if it fails." : paid ? "A real run asks the five cases one after the other." : "A real run takes a little over three minutes: it waits a minute between two calls.");
  log("| Case | Language | Result | Reason |");
  log("| - | - | - | - |");
  let accepted = 0;
  const drafts: string[] = [];
  const failures: string[] = [];
  let spent = 0; // US dollars, counted high; only with OpenRouter
  let stopped: string | null = null;
  for (const [index, input] of cases.entries()) {
    if (paid && spent + worstCallUsd(input) > capUsd) {
      stopped = `Stopped before ${input.id}: this run has cost about ${usd(spent)}, and one more call could take it past its cap of ${usd(capUsd)}. No further call was made.`;
      break;
    }
    if (index > 0 && !paid) await pause(PAUSE_MS);
    let refusedForMoney = false;
    const write = evalAiReport((line) => failures.push(`${input.id}: ${line}`), draftApiKey(env));
    const report: AiReport = (error, context) => {
      if (paid && isSpendStop(error)) refusedForMoney = true;
      write(error, context);
    };
    let tokens: number | undefined;
    const seen = (draft: Draft, used?: number) => {
      tokens = used;
      drafts.push(shown(input.id, draft, input));
    };
    const result = await draftEmail(input, { ...real, ...(model ? { model } : {}), report, seen, ...(only.one ? { maxRetries: 0 } : {}) });
    // What the call cost, counted high: every token used at the output price; where the answer's tokens are unknown, the whole worst case.
    if (paid) spent += tokens === undefined ? worstCallUsd(input) : dollars(0, tokens);
    if (result.ok) accepted++;
    log(`| ${input.id} | ${input.language} | ${result.ok ? "accepted" : result.error.kind === "rejected" ? "rejected" : `no answer (${result.error.kind})`} | ${result.ok ? "" : why(result.error.message)} |`);
    if (refusedForMoney) {
      stopped = `Stopped after ${input.id}: OpenRouter refused the request for money (HTTP 402, no credits left, or 403, the key's limit is spent). No further call was made. Check the credits and the key's limit on openrouter.ai.`;
      break;
    }
  }
  if (paid) log(`Counted cost of this run: about ${usd(spent)} (cap ${usd(capUsd)}; every token counted at the output price of $${PRICE_PER_MILLION.output.toFixed(2)} per million).`);
  log(`${accepted} of ${cases.length} accepted by our checks. Read the drafts: the checks do not judge how good they are.`);
  failures.forEach(log);
  drafts.forEach(log);
  if (stopped) {
    log(stopped);
    return 1;
  }
  return 0;
}
