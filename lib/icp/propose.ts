import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";
import { NO_ALLOWANCE, type AiAllowance } from "../ai/allowance";
import { answerFormat } from "../ai/answerFormat";
import { aiFailureKind, aiReport, type AiReport } from "../ai/failure";
import { getModel } from "../ai/model";
import { AI_STEPS } from "../ai/models";
import { anthropicKeyInUse, direct, stepModel } from "../ai/provider";
import { AI_TIMEOUT_MS, GENERATION_SETTINGS } from "../ai/settings";
import { readSwitches, type Switches } from "../config/switches";
import { loggedModel } from "../log/aiCall";
import type { CallRoute } from "../log/call";
import { readInstructions } from "./instructions";
import { profileError, type ProfileError, type ProfileErrorKind } from "./messages";
import { checkProposal, DESCRIPTION_MAX, DESCRIPTION_MIN, modelAnswerSchema, type Checked } from "./proposal";

// Description in, proposed customer profile out. The one AI call of this step; everything it returns is checked by our code.
// The description is the user's: it is neither stored nor logged. Each request writes one line without it (lib/log/call.ts), and a
// failed call one more line of technical detail (lib/ai/failure.ts).

export type ProposeDeps = AiAllowance & {
  switches: Switches;
  /** Built only when it is about to be asked. */
  model: () => LanguageModel;
  /** How the model is asked, when it is not Groq (PF-73). */
  asked?: () => { maxOutputTokens: number; timeout: number };
  instructions: () => string;
  /** Told about a call that failed. */
  report?: AiReport;
  /** Where the call is made from: with it, each request writes one log line (lib/log/call.ts). Unset for saved answers, which send nothing. */
  callRoute?: CallRoute;
  /** How often the AI library may send a failed request again. Unset: its own default (2). */
  maxRetries?: number;
  /** Fill buyers the model left empty from the description's own words (PF-41). The server's own deps turn it on; the evals leave it off. */
  ownBuyers?: boolean;
};

export function serverProposeDeps(env: Record<string, string | undefined> = process.env, allowance: AiAllowance = NO_ALLOWANCE, callRoute: CallRoute = "/api/profile"): ProposeDeps {
  // PF-73: with AI_PROVIDER=anthropic the profile is asked of Claude Sonnet; otherwise of Groq, as before.
  const { maxTokens, timeoutMs } = AI_STEPS.profile;
  return {
    ...allowance,
    switches: readSwitches(env),
    model: () => (direct(env) ? stepModel("profile", env) : getModel(env)),
    asked: () => (direct(env) ? { maxOutputTokens: maxTokens, timeout: timeoutMs } : { ...GENERATION_SETTINGS, timeout: AI_TIMEOUT_MS }),
    instructions: readInstructions,
    report: aiReport(console.error, anthropicKeyInUse(env) ?? env.GROQ_API_KEY),
    ownBuyers: true,
    callRoute,
  };
}

export type ProposeResult = ({ ok: true } & Checked) | { ok: false; error: ProfileError };

const descriptionSchema = z.string().trim().min(DESCRIPTION_MIN).max(DESCRIPTION_MAX);

/** The description, marked off from the instructions. Nothing else is added. */
export const buildPrompt = (description: string) => `<description>\n${description}\n</description>`;

const failed = (kind: ProfileErrorKind): ProposeResult => ({ ok: false, error: profileError(kind) });

/** What went wrong, as one of our own answers. The error's own text is dropped: it could repeat the description. */
export const toProfileError = (raw: unknown): ProfileError => profileError(aiFailureKind(raw));

export async function proposeIcp(description: string, deps: ProposeDeps = serverProposeDeps()): Promise<ProposeResult> {
  if (!deps.switches.aiEnabled) return failed("ai_off");
  if (!deps.ownerAccess) return failed("access");
  const read = descriptionSchema.safeParse(description);
  if (!read.success) return failed("bad_request");

  const prompt = buildPrompt(read.data);
  const sent = [prompt];
  let finishReason: string | undefined;
  try {
    const model = deps.model(); // before the cap: a server without a key spends nothing
    if (!(await deps.takeCall())) return failed("daily_cap");
    const instructions = deps.instructions();
    sent.push(instructions);
    const result = await generateText({
      model: deps.callRoute ? loggedModel(model, deps.callRoute, instructions, "profile") : model,
      instructions,
      prompt,
      output: Output.object({ schema: answerFormat(modelAnswerSchema) }),
      maxRetries: deps.maxRetries,
      // Unset: Groq's settings and time limit. PF-73: Anthropic has its own (serverProposeDeps).
      ...(deps.asked?.() ?? { ...GENERATION_SETTINGS, timeout: AI_TIMEOUT_MS }),
    });
    finishReason = result.finishReason;
    return { ok: true, ...checkProposal(result.output, read.data, { ownBuyers: deps.ownBuyers }) };
  } catch (error) {
    deps.report?.(error, { finishReason, sent });
    return { ok: false, error: toProfileError(error) };
  }
}
