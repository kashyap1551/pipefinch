"use client";

import { useSyncExternalStore } from "react";
import { browserStorage, deleteEverything, parseWorkspace, readRaw, readWorkspace, writeWorkspace, type Workspace } from "@/lib/workspace/store";

// The workspace as React sees it. The storage is the one place it lives; this only reads it, writes it and tells the screens.

export type Snapshot = {
  workspace: Workspace;
  /** False when the browser does not let us read its storage. */
  available: boolean;
  /** True after a save that the browser did not keep. */
  failed: boolean;
};

const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());
let failed = false;
let cached: { raw: string | null; snapshot: Snapshot } | null = null;

/** The same object until something changed, as useSyncExternalStore needs. */
function snapshot(): Snapshot {
  const { raw, available } = readRaw(browserStorage());
  if (!cached || cached.raw !== raw || cached.snapshot.available !== available || cached.snapshot.failed !== failed) {
    cached = { raw, snapshot: { workspace: parseWorkspace(raw), available, failed } };
  }
  return cached.snapshot;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener); // another tab changed it
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Null while the page is made on the server, and until the browser has read its storage. */
export const useWorkspace = (): Snapshot | null => useSyncExternalStore(subscribe, snapshot, () => null);

/** Applies a change and saves it. True when it is saved (or nothing had to change). */
export function changeWorkspace(change: (workspace: Workspace) => Workspace): boolean {
  const storage = browserStorage();
  const before = readWorkspace(storage);
  const after = change(before);
  if (after === before) return true;
  failed = !writeWorkspace(storage, after);
  tell();
  return !failed;
}

export function eraseWorkspace(): boolean {
  const done = deleteEverything(browserStorage());
  failed = false;
  tell();
  return done;
}
