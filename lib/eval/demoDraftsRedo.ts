import { z } from "zod";
import { DRAFT_FIELDS } from "../email/draftTypes";

// PF-42: what `npm run demo:drafts -- --redo-all` keeps on the side, in local-data/demo-drafts-redo.json (git-ignored). The file
// lib/demo/preparedDrafts.json holds the draft that is current; this holds what the reading file needs and the file must not:
// the old draft a new one replaced, and a new draft our checks refused. Invented leads only, but it stays local like any working file.

const draftShape = z.strictObject({
  subject: z.string().min(1),
  body: z.string().min(1),
  factsUsed: z.array(z.strictObject({ fieldPath: z.enum(DRAFT_FIELDS), value: z.string() })),
});

export const redoSchema = z.array(
  z.strictObject({
    leadId: z.string().min(1),
    language: z.enum(["en", "de"]),
    /** The draft the file held before the first redo; the one the reviewer read. */
    before: draftShape,
    /** A new draft our checks refused, and why. The old draft stayed in the file. */
    refused: z.strictObject({ draft: draftShape, reasons: z.array(z.string()), model: z.string().min(1), requestHash: z.string() }).optional(),
  }),
);

export type RedoRecord = z.infer<typeof redoSchema>[number];

/** Where the run keeps and reads them (the script gives files; tests give memory). */
export type RedoStore = { read: () => string | null; write: (text: string) => void };

/** A side file that cannot be read gives none: the run goes on, and the reading file says the old drafts were not kept. */
export function readRedo(text: string | null): RedoRecord[] {
  if (!text?.trim()) return [];
  try {
    const read = redoSchema.safeParse(JSON.parse(text));
    return read.success ? read.data : [];
  } catch {
    return [];
  }
}
