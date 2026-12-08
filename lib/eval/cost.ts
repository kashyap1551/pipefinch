import { sentSchema } from "../ai/answerFormat";
import { HAIKU_PRICE } from "../ai/prices";
import { OPENROUTER_GENERATION_SETTINGS } from "../ai/settings";
import { buildDraftPrompt, draftSchema } from "../email/draft";
import type { DraftInput } from "../email/draftTypes";
import { readEmailInstructions } from "../email/instructions";

// What a real run with OpenRouter may cost, shown before the first call, and the cap it may not pass (PF-38). Pure.
//
// The prices are those of the model's OpenRouter page for its standard variant, read by the reviewer on 2026-12-07 and again by
// Claude Code the same day (https://openrouter.ai/anthropic/claude-haiku-5.5): $0.10 per million input tokens, $0.50 per million output
// tokens. Prices may change; some variants of the same model list $0.11 and $0.55. The cap sits far below the owner's key limit of $2:
// the run itself refuses to pass it.

export const PRICE_PER_MILLION = HAIKU_PRICE;
export const PRICES_READ = "2026-12-07";
/** A run does not make a call that could take its cost past this many US dollars. */
export const RUN_CAP_USD = 0.5;
/** What a draft of at most 120 words in our answer format takes, to show a likely cost beside the worst one. */
const LIKELY_OUTPUT_TOKENS = 500;

/** Tokens in a text, counted high on purpose (one token for three characters; English and German run nearer four). */
export const tokensIn = (text: string): number => Math.ceil(text.length / 3);

export const dollars = (inputTokens: number, outputTokens: number): number => (inputTokens * PRICE_PER_MILLION.input + outputTokens * PRICE_PER_MILLION.output) / 1_000_000;

export const usd = (amount: number): string => `$${amount.toFixed(4)}`;

/** The tokens one request sends: the instructions, the facts, and the answer format. */
export function inputTokensOf(input: DraftInput): number {
  return tokensIn(readEmailInstructions()) + tokensIn(buildDraftPrompt(input)) + tokensIn(JSON.stringify(sentSchema(draftSchema)));
}

/** The most one call may cost: its input, and an answer that uses every token it is allowed. */
export const worstCallUsd = (input: DraftInput): number => dollars(inputTokensOf(input), OPENROUTER_GENERATION_SETTINGS.maxOutputTokens);

export type Estimate = { inputTokens: number; likelyUsd: number; worstUsd: number };

export function estimateRun(cases: readonly DraftInput[]): Estimate {
  const inputTokens = cases.reduce((sum, input) => sum + inputTokensOf(input), 0);
  return {
    inputTokens,
    likelyUsd: dollars(inputTokens, cases.length * LIKELY_OUTPUT_TOKENS),
    worstUsd: cases.reduce((sum, input) => sum + worstCallUsd(input), 0),
  };
}

/** The lines printed before any call. */
export function estimateLines(cases: readonly DraftInput[], capUsd = RUN_CAP_USD): string[] {
  const { inputTokens, likelyUsd, worstUsd } = estimateRun(cases);
  return [
    `Cost estimate: ${cases.length} call${cases.length === 1 ? "" : "s"}, about ${inputTokens} input tokens at $${PRICE_PER_MILLION.input.toFixed(2)} per million and answers at $${PRICE_PER_MILLION.output.toFixed(2)} per million (prices read ${PRICES_READ}; they may change).`,
    `Likely cost about ${usd(likelyUsd)}; at most ${usd(worstUsd)} if every answer used all ${OPENROUTER_GENERATION_SETTINGS.maxOutputTokens} tokens it may. Hard cap for this run: ${usd(capUsd)}: a call that could take the run past it is not made.`,
  ];
}
