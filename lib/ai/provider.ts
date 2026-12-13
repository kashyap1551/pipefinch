import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import type { LanguageModel } from "ai";
import { anthropicModel } from "./anthropic";
import { InvalidSettingError, MissingSettingError } from "./model";
import { AI_STEPS, type AiStep } from "./models";
import { OPENROUTER_PROVIDER_PREFERENCES } from "./settings";

// PF-73: AI_PROVIDER picks who answers. Read from the server's environment only.
//
//   AI_PROVIDER unset or "openrouter" (the default): as before. The profile stays on Groq (lib/ai/model.ts), the drafts go where
//     DRAFT_PROVIDER says (lib/ai/draftProvider.ts), and research and briefs go to OpenRouter (key OPENROUTER_API_KEY).
//   AI_PROVIDER="anthropic": every step goes to the Anthropic API directly (key ANTHROPIC_API_KEY). DRAFT_PROVIDER is not read.
//
// Without the key of the provider in use a step fails closed: nothing is sent anywhere else instead.

export type AiProvider = "openrouter" | "anthropic";
type Env = Record<string, string | undefined>;

export function aiProvider(env: Env = process.env): AiProvider {
  const wanted = env.AI_PROVIDER?.trim().toLowerCase();
  if (!wanted || wanted === "openrouter") return "openrouter";
  if (wanted === "anthropic") return "anthropic";
  throw new InvalidSettingError("AI_PROVIDER", "openrouter or anthropic");
}

/** True when the profile and the drafts must leave their old path. A wrong AI_PROVIDER throws, so that nothing is sent. */
export const direct = (env: Env = process.env): boolean => aiProvider(env) === "anthropic";

/** The Anthropic key, to blank it out of a failure line; undefined unless Anthropic is in use. Never throws. */
export const anthropicKeyInUse = (env: Env = process.env): string | undefined => (env.AI_PROVIDER?.trim().toLowerCase() === "anthropic" ? env.ANTHROPIC_API_KEY : undefined);

function keyFrom(env: Env, name: "ANTHROPIC_API_KEY" | "OPENROUTER_API_KEY"): string {
  const key = env[name]?.trim();
  if (!key) throw new MissingSettingError(name);
  return key;
}

/** The model of one step, with the provider in use. Built when it is about to be asked, so a missing setting cannot break a build. */
export function stepModel(step: AiStep, env: Env = process.env, fetchImpl?: typeof fetch): LanguageModel {
  const { model, openRouterModel, effort } = AI_STEPS[step];
  if (aiProvider(env) === "anthropic") return anthropicModel({ apiKey: keyFrom(env, "ANTHROPIC_API_KEY"), model, effort, fetch: fetchImpl });
  const openRouter = createOpenRouter({ apiKey: keyFrom(env, "OPENROUTER_API_KEY"), compatibility: "strict", ...(fetchImpl ? { fetch: fetchImpl } : {}) });
  return openRouter(openRouterModel, { provider: { ...OPENROUTER_PROVIDER_PREFERENCES } });
}
