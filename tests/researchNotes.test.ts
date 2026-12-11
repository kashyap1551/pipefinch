import { describe, expect, it } from "vitest";
import { noteFor, NOTES_KEY, readNotes, RESEARCH_NOTE_MAX, saveNote } from "@/lib/research/notes";
import { deleteEverything, type KeyStore } from "@/lib/workspace/store";

// PF-73: the note under "this research is wrong" is kept in the browser.

function storage(): KeyStore {
  const kept = new Map<string, string>();
  return {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => void kept.set(key, value),
    removeItem: (key) => void kept.delete(key),
    key: (index) => [...kept.keys()][index] ?? null,
    get length() {
      return kept.size;
    },
  };
}

const NOW = new Date("2026-12-11T10:00:00Z");

describe("the note about wrong research", () => {
  it("is saved for its lead, and a second one replaces it", () => {
    const store = storage();
    expect(saveNote(store, "a|Sample", "  The company closed.  ", NOW)).toBe(true);
    expect(saveNote(store, "b|Example", "Wrong website.", NOW)).toBe(true);
    expect(saveNote(store, "a|Sample", "They sell something else.", NOW)).toBe(true);
    expect(noteFor(store, "a|Sample")?.note).toBe("They sell something else.");
    expect(readNotes(store)).toHaveLength(2);
  });

  it("is cut to its longest, and an empty one is not saved", () => {
    const store = storage();
    expect(saveNote(store, "a|Sample", "   ", NOW)).toBe(false);
    saveNote(store, "a|Sample", "x".repeat(900), NOW);
    expect(noteFor(store, "a|Sample")?.note).toHaveLength(RESEARCH_NOTE_MAX);
  });

  it("is removed by 'Delete everything'", () => {
    const store = storage();
    saveNote(store, "a|Sample", "Wrong.", NOW);
    deleteEverything(store);
    expect(store.getItem(NOTES_KEY)).toBeNull();
  });

  it("says no, without failing, when the browser will not keep it, and survives a damaged entry", () => {
    const full: KeyStore = {
      ...storage(),
      setItem: () => {
        throw new Error("full");
      },
    };
    expect(saveNote(full, "a|Sample", "Wrong.", NOW)).toBe(false);
    expect(saveNote(null, "a|Sample", "Wrong.", NOW)).toBe(false);
    const damaged = storage();
    damaged.setItem(NOTES_KEY, "{not json");
    expect(readNotes(damaged)).toEqual([]);
  });
});
