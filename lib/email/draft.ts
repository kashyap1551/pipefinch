import { generateText, Output, type LanguageModel } from "ai";
import { NO_ALLOWANCE, type AiAllowance } from "../ai/allowance";
import { answerFormat } from "../ai/answerFormat";
import { aiFailureKind, aiReport, type AiReport } from "../ai/failure";
import { draftApiKey, draftProvider, getDraftModel } from "../ai/draftProvider";
import { AI_STEPS } from "../ai/models";
import { anthropicKeyInUse, direct, stepModel } from "../ai/provider";
import { AI_TIMEOUT_MS, generationSettings, type GenerationSettings } from "../ai/settings";
import { readSwitches, type Switches } from "../config/switches";
import type { Icp } from "../icp/types";
import { DESCRIPTION_MAX, DESCRIPTION_MIN } from "../icp/proposal";
import { loggedModel } from "../log/aiCall";
import type { CallRoute } from "../log/call";
import { checkDraft } from "./draftCheck";
import { draftError, type DraftError, type DraftErrorKind } from "./draftMessages";
import { buildDraft, draftReader, draftSchema, missingParts } from "./draftParts";
import { DRAFT_FIELDS, factValue, REASON_KIND_TEXT, type Draft, type DraftInput } from "./draftTypes";
import { readEmailInstructions } from "./instructions";
import { templateDraft } from "./template";

// A first email for one lead: the second (and last) job the AI does. Without AI, a template made by code. Whatever the model
// writes is checked by our code, and a rejected draft is thrown away. Nothing is sent to anyone or stored; each request writes one
// log line without names (lib/log/call.ts), and a failed call one more line of technical detail (lib/ai/failure.ts).

export type DraftDeps = AiAllowance & {
  switches: Switches;
  /** Built only when it is about to be asked. */
  model: () => LanguageModel;
  /** How the model is asked (PF-38: each provider has its own). Unset: Groq's. */
  settings?: () => GenerationSettings | { maxOutputTokens: number };
  instructions: () => string;
  /** Told about a call that failed. */
  report?: AiReport;
  /** Where the call is made from: with it, each request writes one log line (lib/log/call.ts). Unset for saved answers, which send nothing. */
  callRoute?: CallRoute;
  /** How often the AI library may send a failed request again. Unset: its own default (2). */
  maxRetries?: number;
  /** Told about every draft the model wrote, before our checks, and the tokens the call used. For the owner's runs on invented leads only: the app does not set it. */
  seen?: (draft: Draft, tokens?: number) => void;
};

export function serverDraftDeps(env: Record<string, string | undefined> = process.env, allowance: AiAllowance = NO_ALLOWANCE, callRoute: CallRoute = "/api/draft"): DraftDeps {
  // PF-38: DRAFT_PROVIDER picks Groq (the default) or OpenRouter for the drafts; the profile step stays on Groq.
  // PF-73: AI_PROVIDER=anthropic comes first: then the draft is asked of Claude Haiku on the Anthropic API.
  return {
    ...allowance,
    switches: readSwitches(env),
    model: () => (direct(env) ? stepModel("draft", env) : getDraftModel(env)),
    settings: () => (direct(env) ? { maxOutputTokens: AI_STEPS.draft.maxTokens } : generationSettings(draftProvider(env))),
    instructions: readEmailInstructions,
    report: aiReport(console.error, anthropicKeyInUse(env) ?? draftApiKey(env)),
    callRoute,
  };
}

export type DraftResult =
  | { ok: true; source: "ai"; draft: Draft }
  | { ok: true; source: "template"; why: "ai_off" | "no_access"; draft: Draft }
  | { ok: false; error: DraftError };

// The model's answer format (PF-39: the email in parts, lib/email/draftParts.ts). The fields it may cite are a short, fixed list;
// checkDraft compares every value with the record.
export { draftSchema };

const LANGUAGE_NAMES = { en: "English", de: "German" } as const;

/** A value on one line, unable to close or open one of our markers. */
const oneLine = (text: string) => text.replace(/[<>]/g, " ").replace(/\s+/g, " ").trim();

const block = (name: string, lines: string[]) => `<${name}>\n${lines.join("\n")}\n</${name}>`;

const buyers = (icp: Icp) => icp.buyers.map((b) => `${b.role ?? "any role"}: ${b.levels.join(", ") || "any level"}`);

/** Everything that is sent besides the instructions: the facts of the record, the description, the buyers, the language. */
export function buildDraftPrompt({ lead, icp, sellerDescription, language, reason }: DraftInput): string {
  const facts = DRAFT_FIELDS.flatMap((field) => {
    const value = factValue(lead, field);
    return value ? [`${field}: ${oneLine(value)}`] : [];
  });
  // PF-97: a reason found on the company's own website, in its own words. A block only when there is one.
  const found = reason ? [block("reason", [`kind: ${REASON_KIND_TEXT[reason.type]}`, `quote: ${oneLine(reason.quote)}`])] : [];
  return [block("facts", facts), ...found, block("seller", [sellerDescription.trim().replace(/<\/?(facts|seller|buyers|language|reason)>/gi, " ")]), block("buyers", buyers(icp)), `<language>${LANGUAGE_NAMES[language]}</language>`].join("\n");
}

const failed = (kind: DraftErrorKind): DraftResult => ({ ok: false, error: draftError(kind) });

/** How many reasons a rejection names. */
const SHOWN_REASONS = 4;

function rejected(reasons: string[]): DraftResult {
  const { kind, message } = draftError("rejected");
  const more = reasons.length > SHOWN_REASONS ? ` (+${reasons.length - SHOWN_REASONS})` : "";
  return { ok: false, error: { kind, message: `${message} ${reasons.slice(0, SHOWN_REASONS).join(" ")}${more}` } };
}

export async function draftEmail(input: DraftInput, deps: DraftDeps = serverDraftDeps()): Promise<DraftResult> {
  const template = (why: "ai_off" | "no_access"): DraftResult => ({ ok: true, source: "template", why, draft: templateDraft(input.lead, input.language, undefined, input.reason) });
  if (!deps.switches.aiEnabled) return template("ai_off");
  if (!deps.ownerAccess) return template("no_access");
  const description = input.sellerDescription.trim();
  if (description.length < DESCRIPTION_MIN || description.length > DESCRIPTION_MAX) return failed("needs_description");

  const prompt = buildDraftPrompt(input);
  const sent = [prompt];
  const { person, company } = input.lead;
  const names = [person.fullName, person.firstName, person.lastName, company.name].flatMap((name) => (name ? [name] : []));
  let finishReason: string | undefined;
  try {
    const model = deps.model(); // before the cap: a server without a key spends nothing
    if (!(await deps.takeCall())) return failed("daily_cap");
    const settings = deps.settings?.() ?? generationSettings("groq");
    const instructions = deps.instructions();
    sent.push(instructions);
    const result = await generateText({
      model: deps.callRoute ? loggedModel(model, deps.callRoute, instructions, "draft") : model,
      instructions,
      prompt,
      output: Output.object({ schema: answerFormat(draftSchema, draftReader) }),
      timeout: AI_TIMEOUT_MS,
      maxRetries: deps.maxRetries,
      ...settings,
    });
    finishReason = result.finishReason;
    const { output } = result;
    const draft = buildDraft(output); // the five parts, each on its own line; layout only, never words
    deps.seen?.(draft, result.usage.totalTokens);
    const absent = missingParts(output);
    const reasons = absent.length ? absent : checkDraft(draft, input);
    return reasons.length ? rejected(reasons) : { ok: true, source: "ai", draft };
  } catch (error) {
    deps.report?.(error, { finishReason, sent, names });
    return failed(aiFailureKind(error));
  }
}
