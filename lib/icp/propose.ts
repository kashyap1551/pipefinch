import { APICallError, generateText, NoObjectGeneratedError, NoOutputGeneratedError, Output, RetryError, type LanguageModel } from "ai";
import { z } from "zod";
import { getModel, MissingSettingError } from "../ai/model";
import { AI_TIMEOUT_MS, GENERATION_SETTINGS } from "../ai/settings";
import { readSwitches, type Switches } from "../config/switches";
import { readInstructions } from "./instructions";
import { profileError, type ProfileError, type ProfileErrorKind } from "./messages";
import { checkProposal, DESCRIPTION_MAX, DESCRIPTION_MIN, modelAnswerSchema, type Checked } from "./proposal";

// Description in, proposed customer profile out. The one AI call of this step; everything it returns is checked by our code.
// Nothing is stored or logged: the description is the user's.

export type ProposeDeps = {
  switches: Switches;
  /** Built only when it is about to be asked. */
  model: () => LanguageModel;
  instructions: () => string;
};

export function serverProposeDeps(env: Record<string, string | undefined> = process.env): ProposeDeps {
  return { switches: readSwitches(env), model: () => getModel(env), instructions: readInstructions };
}

export type ProposeResult = ({ ok: true } & Checked) | { ok: false; error: ProfileError };

const descriptionSchema = z.string().trim().min(DESCRIPTION_MIN).max(DESCRIPTION_MAX);

/** The description, marked off from the instructions. Nothing else is added. */
export const buildPrompt = (description: string) => `<description>\n${description}\n</description>`;

const failed = (kind: ProfileErrorKind): ProposeResult => ({ ok: false, error: profileError(kind) });

/** What went wrong, as one of our own answers. The error's own text is dropped: it could repeat the description. */
export function toProfileError(raw: unknown): ProfileError {
  // The SDK retries a retryable failure and wraps the last one.
  const error = RetryError.isInstance(raw) && raw.lastError !== undefined ? raw.lastError : raw;
  if (error instanceof MissingSettingError) return profileError("not_set_up");
  if (NoObjectGeneratedError.isInstance(error) || NoOutputGeneratedError.isInstance(error)) return profileError("bad_response");
  if (APICallError.isInstance(error)) {
    const status = error.statusCode;
    if (status === undefined || status >= 500) return profileError("unreachable");
    if (status === 429) return profileError("rate_limited");
    if (status === 401 || status === 403 || status === 404) return profileError("not_set_up"); // the key or the model name
    return profileError(status === 400 ? "bad_response" : "unknown");
  }
  if (error instanceof Error || error instanceof DOMException) {
    if (error.name === "TimeoutError" || error.name === "AbortError") return profileError("unreachable");
  }
  return profileError("unknown");
}

export async function proposeIcp(description: string, deps: ProposeDeps = serverProposeDeps()): Promise<ProposeResult> {
  if (!deps.switches.aiEnabled) return failed("ai_off");
  const read = descriptionSchema.safeParse(description);
  if (!read.success) return failed("bad_request");

  try {
    const { output } = await generateText({
      model: deps.model(),
      instructions: deps.instructions(),
      prompt: buildPrompt(read.data),
      output: Output.object({ schema: modelAnswerSchema }),
      timeout: AI_TIMEOUT_MS,
      ...GENERATION_SETTINGS,
    });
    return { ok: true, ...checkProposal(output, read.data) };
  } catch (error) {
    return { ok: false, error: toProfileError(error) };
  }
}
