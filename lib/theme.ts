import type { KeyStore } from "./workspace/store";

// Light, dark, or whatever the system says. The choice is kept in this browser; app/globals.css does the rest.
// Pure: the storage and the element are handed in.

export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

/** Under Pipefinch's prefix, so "Delete everything" removes it too. */
export const THEME_KEY = "pipefinch.theme";

/** Runs in the head, before the page is drawn, so a saved choice never flashes. It must stand alone. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}`;

export function readTheme(storage: KeyStore | null): Theme {
  try {
    const saved = storage?.getItem(THEME_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

/** False when the browser did not keep it. */
export function saveTheme(storage: KeyStore | null, theme: Theme): boolean {
  if (!storage) return false;
  try {
    if (theme === "system") storage.removeItem(THEME_KEY);
    else storage.setItem(THEME_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

/** "system" takes the attribute off: the style sheet then follows the system. */
export function applyTheme(page: Pick<Element, "setAttribute" | "removeAttribute">, theme: Theme): void {
  if (theme === "system") page.removeAttribute("data-theme");
  else page.setAttribute("data-theme", theme);
}
