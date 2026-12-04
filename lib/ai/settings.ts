// How the model is asked: the settings that decide how much the answer varies from one call to the next. ONE object, used by every
// AI call and by the request hash of the eval, so a changed setting is visibly a different run. Sources: docs/DECISIONS.md, "Groq".
//
// - temperature 0: Groq allows 0 to 2.
// - seed: Groq documents it as a best effort to repeat, not a guarantee.
// - maxOutputTokens 4096: Groq's reasoning page gives 1024 as the default length of an answer, reasoning included, and calls it
//   possibly too low. Sent as `max_tokens`.
// - reasoningEffort "medium": gpt-oss accepts low, medium or high.
// - structuredOutputs and strictJsonSchema: the AI SDK's defaults, pinned: the answer must follow our schema.
export const GENERATION_SETTINGS = {
  temperature: 0,
  seed: 20261203,
  maxOutputTokens: 4096,
  providerOptions: { groq: { reasoningEffort: "medium", structuredOutputs: true, strictJsonSchema: true } },
} as const;

/** One answer, retries included, may take this long. */
export const AI_TIMEOUT_MS = 30_000;
