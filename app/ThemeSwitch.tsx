"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { applyTheme, readTheme, saveTheme, THEMES, type Theme } from "@/lib/theme";
import { browserStorage } from "@/lib/workspace/store";
import { fill } from "./fill";
import { Icon } from "./icons";
import { UI } from "./wording";

// Light, Dark or System: a list on the settings page and a small button in the top bar. The head script (lib/theme.ts) has set a
// saved choice before the page was drawn; these show it and change it.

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

const useTheme = () => useSyncExternalStore(subscribe, current, () => "system" as const);

/** In the top bar: each press goes on to the next of the three. */
export function ThemeButton() {
  const theme = useTheme();
  // In development React may reset the attributes of <html>; this puts the choice back. In the built app it changes nothing.
  useLayoutEffect(() => applyTheme(document.documentElement, current()), []);
  const label = fill(UI.themeChange, { theme: LABEL[theme] });

  return (
    <button type="button" className="icon-btn" aria-label={label} title={label} onClick={() => choose(THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length])}>
      <Icon name="theme" />
    </button>
  );
}

export function ThemeSwitch() {
  const theme = useTheme();
  return (
    <select aria-label={UI.themeLabel} className="input w-full max-w-60" value={theme} onChange={(e) => choose(e.target.value as Theme)}>
      {THEMES.map((value) => (
        <option key={value} value={value}>
          {LABEL[value]}
        </option>
      ))}
    </select>
  );
}
