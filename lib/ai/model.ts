import { createGroq } from "@ai-sdk/groq";
import { DEFAULT_GROQ_MODEL } from "./models";

// The Groq model. Pattern copied from Career Co-pilot. Which model each step uses is in lib/ai/models.ts; who answers, in
// lib/ai/provider.ts.

export { DEFAULT_GROQ_MODEL };

export class MissingSettingError extends Error {
  constructor(name: string) {
    super(`${name} is not set`);
    this.name = "MissingSettingError";
  }
}

/** A setting that is set, but to something not allowed (PF-38: DRAFT_PROVIDER). Names the setting, never its value. */
export class InvalidSettingError extends Error {
  constructor(name: string, allowed: string) {
    super(`${name} must be ${allowed}`);
    this.name = "InvalidSettingError";
  }
}

type Env = Record<string, string | undefined>;

export const modelName = (env: Env = process.env) => env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;

// Settings are read when this is called, not when the file loads, so a missing variable can never break `npm run build`.
// Errors name the variable but never print its value.
export function getModel(env: Env = process.env) {
  const apiKey = env.GROQ_API_KEY?.trim();
  if (!apiKey) throw new MissingSettingError("GROQ_API_KEY");
  return createGroq({ apiKey })(modelName(env));
}
