import type { Signal } from "../research/signals";
import { MAX_REASON_QUOTE, type DraftReason } from "./draftTypes";

// PF-97: which reason found by the research goes into a draft. Pure; safe to load in the browser.

/**
 * The first reason to call of a lead's research whose quote is short enough to send, with the quote on one line, or null where
 * the research has none (or has not been done): then the draft is made from the record alone, as before. Nothing is made up here:
 * the quote is the company's own words, which the research checked against the page.
 */
export function pickReason(signals: readonly Signal[] | undefined): DraftReason | null {
  for (const { type, quote } of signals ?? []) {
    const line = quote.replace(/\s+/g, " ").trim();
    if (line && line.length <= MAX_REASON_QUOTE) return { type, quote: line };
  }
  return null;
}
