import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import type { LanguageModel } from "ai";
import { getModel, InvalidSettingError, MissingSettingError, modelName } from "./model";
import { AI_STEPS } from "./models";
import { OPENROUTER_PROVIDER_PREFERENCES, type DraftProviderName } from "./settings";

// Which AI provider writes the email drafts (PF-38). The profile step stays on Groq (lib/ai/model.ts), whatever is set here.
//
// Settings, read from the server's environment only, never by a page:
//   DRAFT_PROVIDER    "groq" (the default) or "openrouter"
//   DRAFT_MODEL       with openrouter: the model, `anthropic/claude-haiku-5.5` when unset. Ignored with groq (GROQ_MODEL is used).
//   OPENROUTER_API_KEY  with openrouter: the key. Its name is in the error when it is missing, its value never.
// With none of them set, nothing changes: Groq, GROQ_MODEL, GROQ_API_KEY.

export type DraftProvider = DraftProviderName;
export const DEFAULT_OPENROUTER_MODEL: string = AI_STEPS.draft.openRouterModel;

type Env = Record<string, string | undefined>;

export function draftProvider(env: Env = process.env): DraftProvider {
  const wanted = env.DRAFT_PROVIDER?.trim().toLowerCase();
  if (!wanted || wanted === "groq") return "groq";
  if (wanted === "openrouter") return "openrouter";
  throw new InvalidSettingError("DRAFT_PROVIDER", "groq or openrouter");
}

export const draftModelName = (env: Env = process.env): string => (draftProvider(env) === "openrouter" ? env.DRAFT_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL : modelName(env));

/** The key of the provider in use, to blank it out of a failure line. Never throws: a wrong DRAFT_PROVIDER is reported elsewhere. */
export function draftApiKey(env: Env = process.env): string | undefined {
  try {
    return draftProvider(env) === "openrouter" ? env.OPENROUTER_API_KEY : env.GROQ_API_KEY;
  } catch {
    return env.GROQ_API_KEY;
  }
}

/**
 * The model that writes a draft. Read when it is called, like getModel, so that a missing setting cannot break `npm run build`.
 * With OpenRouter every request carries OPENROUTER_PROVIDER_PREFERENCES (no data collection, Zero Data Retention, every parameter
 * supported). `fetchImpl` replaces the network (tests).
 */
export function getDraftModel(env: Env = process.env, fetchImpl?: typeof fetch): LanguageModel {
  if (draftProvider(env) === "groq") return getModel(env);
  const apiKey = env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) throw new MissingSettingError("OPENROUTER_API_KEY");
  return createOpenRouter({ apiKey, compatibility: "strict", ...(fetchImpl ? { fetch: fetchImpl } : {}) })(draftModelName(env), { provider: { ...OPENROUTER_PROVIDER_PREFERENCES } });
}
