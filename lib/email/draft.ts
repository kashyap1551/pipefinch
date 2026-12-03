import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";
import { NO_ALLOWANCE, type AiAllowance } from "../ai/allowance";
import { aiFailureKind } from "../ai/failure";
import { getModel } from "../ai/model";
import { AI_TIMEOUT_MS, GENERATION_SETTINGS } from "../ai/settings";
import { readSwitches, type Switches } from "../config/switches";
import type { Icp } from "../icp/types";
import { DESCRIPTION_MAX, DESCRIPTION_MIN } from "../icp/proposal";
import { checkDraft } from "./draftCheck";
import { draftError, type DraftError, type DraftErrorKind } from "./draftMessages";
import { DRAFT_FIELDS, factValue, type Draft, type DraftInput } from "./draftTypes";
import { readEmailInstructions } from "./instructions";
import { templateDraft } from "./template";

// A first email for one lead: the second (and last) job the AI does. Without AI, a template made by code. Whatever the model
// writes is checked by our code, and a rejected draft is thrown away. Nothing is sent to anyone, stored or logged.

export type DraftDeps = AiAllowance & {
  switches: Switches;
  /** Built only when it is about to be asked. */
  model: () => LanguageModel;
  instructions: () => string;
};

export function serverDraftDeps(env: Record<string, string | undefined> = process.env, allowance: AiAllowance = NO_ALLOWANCE): DraftDeps {
  return { ...allowance, switches: readSwitches(env), model: () => getModel(env), instructions: readEmailInstructions };
}

export type DraftResult =
  | { ok: true; source: "ai"; draft: Draft }
  | { ok: true; source: "template"; why: "ai_off" | "no_access"; draft: Draft }
  | { ok: false; error: DraftError };

// The model's answer format. The fields it may cite are a short, fixed list; checkDraft compares every value with the record.
export const draftSchema = z.strictObject({
  subject: z.string(),
  body: z.string(),
  factsUsed: z.array(z.strictObject({ fieldPath: z.enum(DRAFT_FIELDS), value: z.string() })),
});

const LANGUAGE_NAMES = { en: "English", de: "German" } as const;

/** A value on one line, unable to close or open one of our markers. */
const oneLine = (text: string) => text.replace(/[<>]/g, " ").replace(/\s+/g, " ").trim();

const block = (name: string, lines: string[]) => `<${name}>\n${lines.join("\n")}\n</${name}>`;

const buyers = (icp: Icp) => icp.buyers.map((b) => `${b.role ?? "any role"}: ${b.levels.join(", ") || "any level"}`);

/** Everything that is sent besides the instructions: the facts of the record, the description, the buyers, the language. */
export function buildDraftPrompt({ lead, icp, sellerDescription, language }: DraftInput): string {
  const facts = DRAFT_FIELDS.flatMap((field) => {
    const value = factValue(lead, field);
    return value ? [`${field}: ${oneLine(value)}`] : [];
  });
  return [block("facts", facts), block("seller", [sellerDescription.trim().replace(/<\/?(facts|seller|buyers|language)>/gi, " ")]), block("buyers", buyers(icp)), `<language>${LANGUAGE_NAMES[language]}</language>`].join("\n");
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
  const template = (why: "ai_off" | "no_access"): DraftResult => ({ ok: true, source: "template", why, draft: templateDraft(input.lead, input.language) });
  if (!deps.switches.aiEnabled) return template("ai_off");
  if (!deps.ownerAccess) return template("no_access");
  const description = input.sellerDescription.trim();
  if (description.length < DESCRIPTION_MIN || description.length > DESCRIPTION_MAX) return failed("needs_description");

  try {
    const model = deps.model(); // before the cap: a server without a key spends nothing
    if (!(await deps.takeCall())) return failed("daily_cap");
    const { output } = await generateText({
      model,
      instructions: deps.instructions(),
      prompt: buildDraftPrompt(input),
      output: Output.object({ schema: draftSchema }),
      timeout: AI_TIMEOUT_MS,
      ...GENERATION_SETTINGS,
    });
    const reasons = checkDraft(output, input);
    return reasons.length ? rejected(reasons) : { ok: true, source: "ai", draft: output };
  } catch (error) {
    return failed(aiFailureKind(error));
  }
}
