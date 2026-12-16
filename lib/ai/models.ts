// EVERY MODEL CHOICE OF PIPEFINCH, one entry for each AI step (PF-73). Change a model here and nowhere else.
// Model ids and effort levels: https://platform.claude.com/docs/en/about-claude/models/overview and
// https://platform.claude.com/docs/en/build-with-claude/effort; OpenRouter's ids:
// https://openrouter.ai/api/v1/models/anthropic/claude-sonnet-5.5/endpoints (all read 2026-12-11, docs/DECISIONS.md).

/** Today's model for the profile, and for the drafts unless DRAFT_PROVIDER says otherwise. Used when GROQ_MODEL is not set. */
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

export type Effort = "low" | "medium" | "high";

export type StepConfig = {
  /** The model with AI_PROVIDER=anthropic. */
  model: string;
  /** The same model on OpenRouter. */
  openRouterModel: string;
  effort: Effort;
  /** The most the model may write, its thinking included. Every call carries it. */
  maxTokens: number;
  /** One answer, retries included, may take this long. */
  timeoutMs: number;
  /** Written in the log line. Count it up when the step's instruction text changes. */
  promptVersion: string;
};

export const AI_STEPS = {
  /** The customer profile from the user's description. With the default AI_PROVIDER this step stays on Groq. */
  profile: { model: "claude-sonnet-5-5", openRouterModel: "anthropic/claude-sonnet-5.5", effort: "medium", maxTokens: 8000, timeoutMs: 60_000, promptVersion: "profile-2" },
  /** A first email. With the default AI_PROVIDER, DRAFT_PROVIDER picks Groq or OpenRouter, as before. */
  draft: { model: "claude-haiku-5-5", openRouterModel: "anthropic/claude-haiku-5.5", effort: "medium", maxTokens: 4096, timeoutMs: 30_000, promptVersion: "email-5" },
  /** Reasons to call, from the pages of a company's website. */
  research: { model: "claude-sonnet-5-5", openRouterModel: "anthropic/claude-sonnet-5.5", effort: "medium", maxTokens: 6000, timeoutMs: 60_000, promptVersion: "research-1" },
  /** The call prep brief, from the same pages. */
  brief: { model: "claude-sonnet-5-5", openRouterModel: "anthropic/claude-sonnet-5.5", effort: "medium", maxTokens: 6000, timeoutMs: 60_000, promptVersion: "brief-1" },
  /** PF-84: a role and a level for job titles the word list cannot read. The cheapest model that passed the 50-title set (docs/quality/TITLE-SET.md). */
  titles: { model: "claude-haiku-5-5", openRouterModel: "anthropic/claude-haiku-5.5", effort: "low", maxTokens: 6000, timeoutMs: 30_000, promptVersion: "titles-1" },
  /** PF-88: does a quote support the sentence it stands under? Another and cheaper model than the one that wrote the sentence. Off unless MEANING_CHECK_ENABLED is "true". */
  meaning: { model: "claude-haiku-5-5", openRouterModel: "anthropic/claude-haiku-5.5", effort: "low", maxTokens: 3000, timeoutMs: 30_000, promptVersion: "meaning-1" },
} as const satisfies Record<string, StepConfig>;

export type AiStep = keyof typeof AI_STEPS;
