// List prices in US dollars per million tokens, for the models we use. A model that is not here has no cost estimate.
//
// - openai/gpt-oss-120b on Groq: $0.33 input, $0.71 output (https://console.groq.com/docs/model/openai/gpt-oss-120b, read 2026-12-08).
//   The page also lists a lower price for cached input; every input token is counted at the full price here. On Groq's free plan the
//   bill is zero, whatever this says.
// - anthropic/claude-haiku-5.5 on OpenRouter: $0.10 input, $0.50 output (https://openrouter.ai/anthropic/claude-haiku-5.5, read
//   2026-12-07; some variants of the model list $0.11 and $0.55).
// - PF-73, the Anthropic API (https://platform.claude.com/docs/en/about-claude/pricing, read 2026-12-11): claude-haiku-5-5 $0.10
//   and $0.50 for prompts up to 100,000 tokens (our limit, lib/ai/guard.ts; above it the price is five times higher),
//   claude-sonnet-5-5 $2 and $10. OpenRouter lists the same for anthropic/claude-sonnet-5.5
//   (https://openrouter.ai/api/v1/models/anthropic/claude-sonnet-5.5/endpoints, read 2026-12-11).

type Price = { input: number; output: number };

export const HAIKU_PRICE: Price = { input: 0.1, output: 0.5 };
export const SONNET_PRICE: Price = { input: 2, output: 10 };

const PRICES: Record<string, Price> = {
  "groq openai/gpt-oss-120b": { input: 0.33, output: 0.71 },
  "openrouter anthropic/claude-haiku-5.5": HAIKU_PRICE,
  "openrouter anthropic/claude-sonnet-5.5": SONNET_PRICE,
  "anthropic claude-haiku-5-5": HAIKU_PRICE,
  "anthropic claude-sonnet-5-5": SONNET_PRICE,
};

function dollarsOf(provider: string, model: string, tokensIn: number | null, tokensOut: number | null): number | null {
  const price = PRICES[`${provider} ${model}`];
  if (!price || tokensIn === null || tokensOut === null) return null;
  return (tokensIn * price.input + tokensOut * price.output) / 1_000_000;
}

/** What a call cost in US cents at the list price, to four decimals; null without a price or without both token counts. */
export function costCents(provider: string, model: string, tokensIn: number | null, tokensOut: number | null): number | null {
  const dollars = dollarsOf(provider, model, tokensIn, tokensOut);
  return dollars === null ? null : Math.round(dollars * 100 * 10_000) / 10_000;
}

/** The same in US dollars, to six decimals. */
export function costUsd(provider: string, model: string, tokensIn: number | null, tokensOut: number | null): number | null {
  const dollars = dollarsOf(provider, model, tokensIn, tokensOut);
  return dollars === null ? null : Math.round(dollars * 1_000_000) / 1_000_000;
}
