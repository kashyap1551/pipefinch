import { describe, expect, it, vi } from "vitest";
import { emptyWorkspace, parseWorkspace, readRaw, readWorkspace, WORKSPACE_KEY, type KeyStore } from "@/lib/workspace/store";

// PF-81, path 9 of the ten (docs/rounds/PF-81-report.md): PF-61's silent-failure hunt listed SILENT-3 (MEDIUM): saved lists that cannot be
// read look like no lists at all. What is held here is the half that is safe today: READING never changes what is kept. The other
// half (a copy kept before the next save writes over it) is not built; it needs a decision and a sentence, so it is a todo.

function storeWith(initial: Record<string, string>) {
  const data = new Map(Object.entries(initial));
  const store = {
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => void data.set(key, value)),
    removeItem: vi.fn((key: string) => void data.delete(key)),
    key: (index: number) => [...data.keys()][index] ?? null,
    get length() {
      return data.size;
    },
  } satisfies KeyStore;
  return { store, data };
}

describe("saved lists that cannot be read", () => {
  it.each([
    ["text that is not JSON", "{not json"],
    ["a version this code does not know", JSON.stringify({ version: 2, profiles: [{ name: "From a newer Pipefinch" }] })],
    ["lists of the wrong kind", JSON.stringify({ version: 1, profiles: "no" })],
  ])("read as empty, and reading leaves %s exactly as it was", (_what, raw) => {
    const { store, data } = storeWith({ [WORKSPACE_KEY]: raw });
    expect(readWorkspace(store)).toEqual(emptyWorkspace());
    expect(store.setItem).not.toHaveBeenCalled();
    expect(store.removeItem).not.toHaveBeenCalled();
    expect(data.get(WORKSPACE_KEY)).toBe(raw);
  });

  it("read as empty, and as 'not available', when the browser refuses to say", () => {
    const refusing = { getItem: () => { throw new DOMException("blocked", "SecurityError"); }, setItem: vi.fn(), removeItem: vi.fn(), key: () => null, length: 0 } satisfies KeyStore;
    expect(readRaw(refusing)).toEqual({ raw: null, available: false });
    expect(readWorkspace(refusing)).toEqual(emptyWorkspace());
    expect(refusing.setItem).not.toHaveBeenCalled();
    expect(readRaw(null)).toEqual({ raw: null, available: false });
  });

  it("tells nothing saved from something unreadable only by looking at the raw text, which the caller can still do", () => {
    const { store } = storeWith({ [WORKSPACE_KEY]: "{not json" });
    const { raw, available } = readRaw(store);
    expect([raw, available]).toEqual(["{not json", true]);
    expect(parseWorkspace(raw)).toEqual(emptyWorkspace());
  });

  it.todo("keeps a copy of an unreadable value before the next save writes over it (PF-61 SILENT-3: listed, not built)");
});
