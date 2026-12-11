import type { Brief } from "./brief";
import type { Signal } from "./signals";
import type { PageKind } from "./site";

// What a research gives a screen. The pages' text stays on the server.

export type Research = {
  pages: { url: string; kind: PageKind }[];
  signals: Signal[];
  /** Reasons the model gave whose quote was not on the page: not shown. */
  droppedSignals: number;
  brief: Brief | null;
  /** Sentences of the brief that failed a check: not shown. */
  droppedSentences: number;
  /** Why there is no brief. */
  noBrief?: "needs_description" | "daily_cap" | "failed" | "nothing_held" | "other_offer";
};
