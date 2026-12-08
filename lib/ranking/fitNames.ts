import type { Fit } from "./rank";

/**
 * The words shown for the three fit levels, on screen and in a downloaded file (the owner, 2026-12-08, PF-51). Only the words:
 * the codes on the left are what the ranking says and what the browser keeps. Pure.
 */
export const FIT_NAMES: Record<Fit, string> = { high: "Strong", medium: "Medium", low: "Low" };
