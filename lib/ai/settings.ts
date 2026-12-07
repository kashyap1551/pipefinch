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

// ---------------------------------------------------------------------------------------------------------------------------------
// PF-38: the email drafts may be asked of OpenRouter (model `anthropic/claude-haiku-5.5`) instead of Groq. What its requests carry:
//
// - `provider` (OpenRouter's routing options, https://openrouter.ai/docs/features/provider-routing, read 2026-12-07):
//   data_collection "deny" = "use only providers which do not collect user data"; zdr true = "the request will only be routed to ZDR
//   endpoints"; require_parameters true = "Only use providers that support all parameters in your request", so that the JSON answer
//   format (response_format) cannot be silently dropped (the docs: with it off, a parameter no provider supports "is ignored").
// - Only settings the model's OpenRouter endpoints list as supported (https://openrouter.ai/api/v1/models/anthropic/claude-haiku-5.5/endpoints,
//   read 2026-12-07; five endpoints, Google, Claude Platform on AWS, Azure, Anthropic and Amazon Bedrock). `max_tokens` and
//   `response_format` are on all five. `temperature`, `seed` and `top_p` are on none of them, and the Groq-only options are not
//   OpenRouter's: with require_parameters on, sending one would leave no provider. So none of them is sent.
export const OPENROUTER_PROVIDER_PREFERENCES = { data_collection: "deny", zdr: true, require_parameters: true } as const;

/** What the page lists for every one of the five endpoints, and a draft's request may therefore carry (a name as it stands in the request body). */
export const OPENROUTER_SUPPORTED_PARAMETERS = ["max_tokens", "response_format"] as const;

export const OPENROUTER_GENERATION_SETTINGS = { maxOutputTokens: 4096 } as const;

export type DraftProviderName = "groq" | "openrouter";
export type GenerationSettings = typeof GENERATION_SETTINGS | typeof OPENROUTER_GENERATION_SETTINGS;

/** The settings of one draft provider. */
export const generationSettings = (provider: DraftProviderName): GenerationSettings => (provider === "openrouter" ? OPENROUTER_GENERATION_SETTINGS : GENERATION_SETTINGS);
