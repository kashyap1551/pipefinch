"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { applyTheme, readTheme, saveTheme, THEMES, type Theme } from "@/lib/theme";
import { browserStorage } from "@/lib/workspace/store";
import { UI } from "./wording";

// Light, Dark or System, in the top bar. The head script (lib/theme.ts) has set a saved choice before the page was drawn; this
// shows it and changes it.

const LABEL: Record<Theme, string> = { system: UI.themeSystem, light: UI.themeLight, dark: UI.themeDark };

const listeners = new Set<() => void>();
/** A choice the browser would not keep: it holds for this page only. */
let unsaved: Theme | null = null;
const current = (): Theme => unsaved ?? readTheme(browserStorage());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function show() {
  applyTheme(document.documentElement, current());
  listeners.forEach((listener) => listener());
}

function choose(theme: Theme) {
  unsaved = saveTheme(browserStorage(), theme) ? null : theme;
  show();
}

/** After "Delete everything": the saved choice is gone, so the page follows what is left. */
export function forgetTheme() {
  unsaved = null;
  show();
}

export function ThemeSwitch() {
  const theme = useSyncExternalStore(subscribe, current, () => "system" as const);
  // In development React may reset the attributes of <html>; this puts the choice back. In the built app it changes nothing.
  useLayoutEffect(() => applyTheme(document.documentElement, current()), []);

  return (
    <select
      aria-label={UI.themeLabel}
      className="min-h-11 w-[5.5rem] shrink-0 rounded-control border border-edge bg-surface px-1 text-sm"
      value={theme}
      onChange={(e) => choose(e.target.value as Theme)}
    >
      {THEMES.map((value) => (
        <option key={value} value={value}>
          {LABEL[value]}
        </option>
      ))}
    </select>
  );
}
