import { EXAMPLES } from "@/lib/demo/examples";
import type { RankedLead } from "@/lib/ranking/rank";
import { leadKey } from "@/lib/workspace/store";
import { CONTACT } from "../privacy/text";
import type { OpenList } from "../session";
import { UI } from "../wording";

// "This is wrong" (PF-47): the visitor's own email app gets a message, ready to read. Pipefinch sends nothing.
// What goes into it: the choice, the note the visitor typed, the lead's place in the list, the kind of list and its reason codes. Never anything of the
// record itself: a code names a point of the ranking and how it came out, from the ranking's own fixed words.

export const WRONG_CHOICES = [UI.wrongCompany, UI.wrongPerson, UI.wrongReason, UI.wrongDraft, UI.wrongOther] as const;
export type WrongChoice = (typeof WRONG_CHOICES)[number];

/** A mailto: link that is very long does not open everywhere. */
export const NOTE_MAX = 500;

export function reasonCodes({ reasons, notes }: RankedLead): string[] {
  const codes = reasons.map((reason) => {
    const how = reason.inferred ? (reason.byAi ? "(read-by-ai)" : "(from-job-title)") : reason.anyIndustry ? "(any-industry)" : reason.anyRole ? "(any-role)" : "";
    return `${reason.criterion}=${reason.outcome.replaceAll(" ", "-")}${how}`;
  });
  return [...codes, ...(notes ?? []).map((note) => `note=${note.kind}`)];
}

export type Where = { position?: number; total?: number; codes?: readonly string[]; /** From `listWords`. */ list?: string };

/**
 * The kind of list, for the message (PF-48): our own fixed words or the name of an invented example, never anything the visitor typed
 * (no description, profile, list name or file name). Undefined where none of these fits: the message then says "not known".
 */
export function listWords({ from, live, example }: Pick<OpenList, "from" | "live" | "example">): string | undefined {
  if (from === "saved") return UI.wrongBodySaved;
  if (from === "search" && live) return UI.wrongBodySearch;
  return EXAMPLES.find((e) => e.id === example)?.name;
}

/** The lead's place in a ranked list, counted from 1; empty when the list does not hold it. */
export function whereInList(ranked: readonly RankedLead[] | undefined, key: string): Where {
  const at = ranked?.findIndex((item) => leadKey(item.lead) === key) ?? -1;
  return ranked && at >= 0 ? { position: at + 1, total: ranked.length, codes: reasonCodes(ranked[at]) } : {};
}

/** RFC 6068: everything percent-encoded (a space as %20), a line break as %0D%0A. Half a character would stop the encoding. */
const encoded = (text: string) => encodeURIComponent(text.replace(/\p{Surrogate}/gu, "�").replace(/\r\n|\r|\n/g, "\r\n"));

export function wrongMailto({ choice, note, position, total, codes, list }: { choice: WrongChoice; note: string } & Where): string {
  const body = [
    `${UI.wrongBodyChoice}: ${choice}`,
    `${UI.wrongBodyNote}: ${note.trim() || UI.wrongBodyNone}`,
    `${UI.wrongBodyPosition}: ${position ? `${position} ${UI.wrongBodyOf} ${total}` : UI.wrongBodyUnknown}`,
    `${UI.wrongBodyList}: ${list ?? UI.wrongBodyUnknown}`,
    `${UI.wrongBodyCodes}: ${codes?.length ? codes.join(", ") : UI.wrongBodyUnknown}`,
  ].join("\n");
  return `mailto:${CONTACT}?subject=${encoded(UI.wrongSubject)}&body=${encoded(body)}`;
}
