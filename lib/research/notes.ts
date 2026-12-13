import { z } from "zod";
import { PREFIX, type KeyStore } from "../workspace/store";

// "This is wrong" under a company research: the note is saved in THIS BROWSER (PF-73), under a key "Delete everything" removes.
// It is never sent. One note for each lead, the newest. Safe to load in the browser; every touch of the storage may fail.

export const NOTES_KEY = `${PREFIX}research-notes.v1`;
export const RESEARCH_NOTE_MAX = 500;
const MOST_NOTES = 100;

const noteSchema = z.object({ leadKey: z.string().min(1), note: z.string().min(1).max(RESEARCH_NOTE_MAX), at: z.iso.datetime() });
export type ResearchNote = z.infer<typeof noteSchema>;

export function readNotes(storage: KeyStore | null): ResearchNote[] {
  try {
    const raw: unknown = JSON.parse(storage?.getItem(NOTES_KEY) ?? "[]");
    return Array.isArray(raw)
      ? raw.flatMap((item) => {
          const read = noteSchema.safeParse(item);
          return read.success ? [read.data] : [];
        })
      : [];
  } catch {
    return [];
  }
}

export const noteFor = (storage: KeyStore | null, leadKey: string): ResearchNote | undefined => readNotes(storage).find((n) => n.leadKey === leadKey);

/** False when the browser did not keep it, or there is nothing to keep. */
export function saveNote(storage: KeyStore | null, leadKey: string, note: string, now: Date): boolean {
  const entry = noteSchema.safeParse({ leadKey, note: note.trim().slice(0, RESEARCH_NOTE_MAX), at: now.toISOString() });
  if (!storage || !entry.success) return false;
  try {
    storage.setItem(NOTES_KEY, JSON.stringify([entry.data, ...readNotes(storage).filter((n) => n.leadKey !== leadKey)].slice(0, MOST_NOTES)));
    return true;
  } catch {
    return false;
  }
}
