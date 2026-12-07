import { z } from "zod";
import { DRAFT_REASONS } from "./draftMessages";
import { DRAFT_FIELDS, type Draft } from "./draftTypes";

// PF-39: the model writes the email in parts, and our code builds the body: the five parts in their order, each on its own line,
// with one empty line between them. Everything after this (the checks, the app, the template) still sees `subject`, `body` and
// `factsUsed`. LAYOUT ONLY, NEVER WORDS: inside a part, line breaks and runs of plain white space become one space, and one full stop
// at the very end of the subject goes. Pure.

/** The parts of the body, in the order they are written. The names are the model's field names. */
export const DRAFT_PARTS = ["greeting", "reason", "offer", "ask", "closing"] as const;
export type DraftPart = (typeof DRAFT_PARTS)[number];

const factsUsed = z.array(z.strictObject({ fieldPath: z.enum(DRAFT_FIELDS), value: z.string() }));

/** The model's answer format, as it is sent: every field is required. The fields it may cite are a short, fixed list. */
export const draftSchema = z.strictObject({
  subject: z.string(),
  greeting: z.string(),
  reason: z.string(),
  offer: z.string(),
  ask: z.string(),
  closing: z.string(),
  factsUsed,
});

export type DraftAnswer = z.infer<typeof draftSchema>;

/**
 * What is read from the model's answer: the same, except that a part which is missing reads as empty, so that our own check can
 * refuse it by name ("It leaves out a part of the email: ask.") instead of the whole answer failing as unreadable. Never sent.
 */
export const draftReader: z.ZodType<DraftAnswer> = z.strictObject({
  subject: z.string(),
  greeting: z.string().default(""),
  reason: z.string().default(""),
  offer: z.string().default(""),
  ask: z.string().default(""),
  closing: z.string().default(""),
  factsUsed,
});

/** Plain white space only (not the no-break spaces that group a number's thousands): a run of it, line breaks included, is one space. */
const layout = (text: string) => text.replace(/[ \t\r\n\f\v\u0085\u2028\u2029]+/g, " ").trim();

export const layoutPart = layout;

/** The subject as one line, without one full stop at its very end ("?", "!" and an ellipsis stay). */
export const layoutSubject = (subject: string): string => layout(subject).replace(/(?<!\.)\.$/, "");

/** One reason for each part that is empty, in the order of the email. */
export const missingParts = (answer: DraftAnswer): string[] => DRAFT_PARTS.filter((part) => layout(answer[part]) === "").map((part) => `${DRAFT_REASONS.partMissing}: ${part}.`);

/** The draft the rest of the app knows: the five parts, in order, one on each line with an empty line between; a missing part leaves no gap. */
export function buildDraft(answer: DraftAnswer): Draft {
  const body = DRAFT_PARTS.map((part) => layout(answer[part]))
    .filter(Boolean)
    .join("\n\n");
  return { subject: layoutSubject(answer.subject), body, factsUsed: answer.factsUsed };
}
