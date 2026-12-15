import { generateText, Output, type LanguageModel } from "ai";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NO_ALLOWANCE, type AiAllowance } from "../ai/allowance";
import { answerFormat } from "../ai/answerFormat";
import { aiReport, type AiReport } from "../ai/failure";
import { AI_STEPS } from "../ai/models";
import { anthropicKeyInUse, stepModel } from "../ai/provider";
import { readSwitches, type Switches } from "../config/switches";
import { withoutTitle } from "../icp/instructions";
import { loggedModel } from "../log/aiCall";
import type { CallRoute } from "../log/call";
import { checkTitleAnswer, MAX_TITLES, titleAnswerSchema, type AiReading } from "./titleAi";
import { titleKey } from "./titleRules";

// PF-84: one AI call for all the job titles of a search that the word list could not read. The AI only names a role and a level of the
// existing lists (or "cannot tell"); lib/ranking/titleAi.ts throws away everything else. A failure here never fails the search: the
// titles then stay "no evidence", as before. The titles are not stored or logged here; the log line holds no title (lib/log/call.ts).

export const TITLE_INSTRUCTIONS_FILE = "docs/wording/TITLE-INSTRUCTIONS.md";
export const readTitleInstructions = (): string => withoutTitle(readFileSync(join(process.cwd(), "docs", "wording", "TITLE-INSTRUCTIONS.md"), "utf8")).trim();

export type TitleDeps = AiAllowance & {
  switches: Switches;
  /** Built only when it is about to be asked. */
  model: () => LanguageModel;
  instructions: () => string;
  report?: AiReport;
  callRoute?: CallRoute;
  maxRetries?: number;
  /** Told what the model answered, before our checks. For the owner's own runs (lib/eval/pf84.ts): the app does not set it. */
  seen?: (answer: unknown) => void;
};

export function serverTitleDeps(env: Record<string, string | undefined> = process.env, allowance: AiAllowance = NO_ALLOWANCE, callRoute: CallRoute = "/api/search"): TitleDeps {
  return {
    ...allowance,
    switches: readSwitches(env),
    model: () => stepModel("titles", env),
    instructions: readTitleInstructions,
    report: aiReport(console.error, anthropicKeyInUse(env) ?? env.OPENROUTER_API_KEY),
    callRoute,
  };
}

/** One title the AI was asked about, and what our code kept of its answer. For the review file (PF-84 step 3) and the owner's own run. */
export type TitleRead = { title: string; role: AiReading["role"]; level: AiReading["level"] };

export type TitlesResult = { ok: true; readings: Map<string, AiReading>; read: TitleRead[]; asked: number } | { ok: false; why: "off" | "access" | "daily_cap" | "failed" };

export const buildTitlesPrompt = (titles: readonly string[]) => `<titles>\n${titles.join("\n")}\n</titles>`;

/** Asks about `titles`, each once, at most MAX_TITLES. Returns readings for every title asked (a title nothing could be kept for reads as nothing). */
export async function readTitlesWithAi(titles: readonly string[], deps: TitleDeps): Promise<TitlesResult> {
  if (!deps.switches.aiEnabled) return { ok: false, why: "off" };
  if (!deps.ownerAccess) return { ok: false, why: "access" };
  const asked = [...new Map(titles.map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean).map((t) => [titleKey(t), t] as const)).values()].slice(0, MAX_TITLES);
  if (asked.length === 0) return { ok: true, readings: new Map(), read: [], asked: 0 };

  const prompt = buildTitlesPrompt(asked);
  const sent = [prompt];
  let finishReason: string | undefined;
  try {
    const model = deps.model(); // before the cap: a server without a key spends nothing
    if (!(await deps.takeCall())) return { ok: false, why: "daily_cap" };
    const instructions = deps.instructions();
    sent.push(instructions);
    const result = await generateText({
      model: deps.callRoute ? loggedModel(model, deps.callRoute, instructions, "titles") : model,
      instructions,
      prompt,
      output: Output.object({ schema: answerFormat(titleAnswerSchema) }),
      maxOutputTokens: AI_STEPS.titles.maxTokens,
      timeout: AI_STEPS.titles.timeoutMs,
      maxRetries: deps.maxRetries,
    });
    finishReason = result.finishReason;
    deps.seen?.(result.output);
    const readings = checkTitleAnswer(result.output, asked);
    return { ok: true, readings, read: asked.map((title) => ({ title, ...(readings.get(titleKey(title)) ?? { role: null, level: null }) })), asked: asked.length };
  } catch (error) {
    deps.report?.(error, { finishReason, sent });
    return { ok: false, why: "failed" };
  }
}
