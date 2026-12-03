import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";
import { NO_ALLOWANCE, type AiAllowance } from "../ai/allowance";
import { aiFailureKind } from "../ai/failure";
import { getModel } from "../ai/model";
import { AI_TIMEOUT_MS, GENERATION_SETTINGS } from "../ai/settings";
import { readSwitches, type Switches } from "../config/switches";
import { readInstructions } from "./instructions";
import { profileError, type ProfileError, type ProfileErrorKind } from "./messages";
import { checkProposal, DESCRIPTION_MAX, DESCRIPTION_MIN, modelAnswerSchema, type Checked } from "./proposal";

// Description in, proposed customer profile out. The one AI call of this step; everything it returns is checked by our code.
// Nothing is stored or logged: the description is the user's.

export type ProposeDeps = AiAllowance & {
  switches: Switches;
  /** Built only when it is about to be asked. */
  model: () => LanguageModel;
  instructions: () => string;
};

export function serverProposeDeps(env: Record<string, string | undefined> = process.env, allowance: AiAllowance = NO_ALLOWANCE): ProposeDeps {
  return { ...allowance, switches: readSwitches(env), model: () => getModel(env), instructions: readInstructions };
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

  try {
    const model = deps.model(); // before the cap: a server without a key spends nothing
    if (!(await deps.takeCall())) return failed("daily_cap");
    const { output } = await generateText({
      model,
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
