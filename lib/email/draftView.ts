import type { Lead } from "../leads/types";
import type { Draft, DraftReason, Language } from "./draftTypes";
import { templateDraft } from "./template";

// What the draft panel shows for an answer of POST /api/draft. After any error the page still has something to work with: the
// template made by code, with the problem said above it. A rejected AI draft is never part of an answer. Safe to load in the browser.

export type DraftAnswer =
  | { ok: true; source: "ai"; draft: Draft }
  | { ok: true; source: "template"; why: "ai_off" | "no_access"; draft: Draft }
  | { ok: false; error: { kind: string; message: string } };

/** "prepared": written by AI in advance for an invented demo lead; no request was made for it (lib/demo/prepared.ts). */
export type DraftView = { draft: Draft } & ({ source: "ai" } | { source: "prepared" } | { source: "template"; why?: "ai_off" | "no_access"; problem?: string });

export function draftView(answer: DraftAnswer, lead: Lead, language: Language, reason?: DraftReason | null): DraftView {
  if (!answer.ok) return { source: "template", problem: answer.error.message, draft: templateDraft(lead, language, undefined, reason ?? undefined) };
  if (answer.source === "ai") return { source: "ai", draft: answer.draft };
  return { source: "template", why: answer.why, draft: answer.draft };
}
