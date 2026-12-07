import { readFileSync } from "node:fs";
import type { Draft, Language } from "@/lib/email/draftTypes";

// PF-43: the owner's run of `npm run demo:drafts -- --redo-all` on 2026-12-07 (Claude Haiku through OpenRouter) as it printed the 32
// new drafts, and the reviewer's reading of each (docs/DECISIONS.md, PF-43). Invented leads only. A later `--redo-refused` run changes
// lib/demo/preparedDrafts.json, never this fixture, so what the reviewer read stays what the tests hold.

export const REDO_RUN_FILE = "fixtures/demo/redoRun-2026-12-07.json";

export type SavedRedo = { leadId: string; language: Language; subject: string; body: string; factsUsed: Draft["factsUsed"] };

// PF-44: the owner's run of `npm run demo:drafts -- --redo-refused` on 2026-12-07 (10 calls: 6 drafts replaced, 4 refused again), as the
// file holds the 6, and the reviewer's reading of them (docs/DECISIONS.md, PF-44). `redoRun-2026-12-07.json` stays what PF-43 read.
export const REDO_REFUSED_FILE = "fixtures/demo/redoRefused-2026-12-07.json";

let refusedRun: SavedRedo[] | null = null;
/** The 6 drafts of the `--redo-refused` run, read from the file once. */
export function redoRefusedRun(): SavedRedo[] {
  refusedRun ??= JSON.parse(readFileSync(REDO_REFUSED_FILE, "utf8")) as SavedRedo[];
  return refusedRun;
}

let run: SavedRedo[] | null = null;
/** The 32 drafts of the run, read from the file once. */
export function redoRun(): SavedRedo[] {
  run ??= JSON.parse(readFileSync(REDO_RUN_FILE, "utf8")) as SavedRedo[];
  return run;
}

/** "Taylor Example en": the person's name and the language, by which each demo draft is known (each demo lead has its own name). */
export const nameOf = (r: { leadId: string; language: string }) => `${r.leadId.split("|")[0]} ${r.language}`;

export const draftOf = ({ subject, body, factsUsed }: SavedRedo): Draft => ({ subject, body, factsUsed });

/** Send as written (12). */
export const SEND: readonly string[] = [
  "Taylor Example en", "Riley Example en", "Avery Test en", "Jordan Example en", "Sam Sample en", "Rowan Test en", "Astrid Test en", "Erik Demo en",
  "Lena Beispiel en", "Max Muster de", "Tom Muster de", "Paula Beispiel de",
];
/** A small flaw, fine for the demo (11). */
export const FLAW: readonly string[] = [
  "Morgan Test en", "Drew Sample en", "Riya Sample en", "Vikram Sample en", "Rohan Test en", "Lars Exempel en", "Karin Sample en", "Sofia Test en", "Paula Beispiel en", "Jonas Muster en",
  "Lena Beispiel de",
];
/** No (9): the offer tells the person whom the seller sells to (rule 19). */
export const NO: readonly string[] = [
  "Alex Sample en", "Jamie Sample en", "Charlie Test en", "Ellis Example en", "Anika Sample en", "Max Muster en", "Tom Muster en", "Leon Muster en", "Emma Beispiel en",
];
/** PF-44: the 6 new drafts of the `--redo-refused` run that the reviewer passed. Send as written (1). */
export const READ_AGAIN_SEND: readonly string[] = ["Leon Muster en"];
/** PF-44: a small flaw, fine for the demo (5). */
export const READ_AGAIN_FLAW: readonly string[] = ["Alex Sample en", "Anika Sample en", "Charlie Test en", "Frankie Sample en", "Tom Muster en"];
/** PF-44: refused again by the checks, rightly (4): they keep the template and `reviewed: false`. No more asks for them. */
export const REFUSED_AGAIN: readonly string[] = ["Ellis Example en", "Emma Beispiel en", "Jamie Sample en", "Max Muster en"];
