// List prices in US dollars per million tokens, for the models we use. A model that is not here has no cost estimate.
//
// - openai/gpt-oss-120b on Groq: $0.33 input, $0.71 output (https://console.groq.com/docs/model/openai/gpt-oss-120b, read 2026-12-08).
//   The page also lists a lower price for cached input; every input token is counted at the full price here. On Groq's free plan the
//   bill is zero, whatever this says.
// - anthropic/claude-haiku-5.5 on OpenRouter: $0.10 input, $0.50 output (https://openrouter.ai/anthropic/claude-haiku-5.5, read
//   2026-12-07; some variants of the model list $0.11 and $0.55).

type Price = { input: number; output: number };

export const HAIKU_PRICE: Price = { input: 0.1, output: 0.5 };

const PRICES: Record<string, Price> = {
  "groq openai/gpt-oss-120b": { input: 0.33, output: 0.71 },
  "openrouter anthropic/claude-haiku-5.5": HAIKU_PRICE,
};

/** What a call cost in US cents at the list price, to four decimals; null without a price or without both token counts. */
export function costCents(provider: string, model: string, tokensIn: number | null, tokensOut: number | null): number | null {
  const price = PRICES[`${provider} ${model}`];
  if (!price || tokensIn === null || tokensOut === null) return null;
  const dollars = (tokensIn * price.input + tokensOut * price.output) / 1_000_000;
  return Math.round(dollars * 100 * 10_000) / 10_000;
}
