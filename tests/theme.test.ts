import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { applyTheme, readTheme, saveTheme, THEME_KEY, THEME_SCRIPT, THEMES } from "@/lib/theme";
import { PREFIX, type KeyStore } from "@/lib/workspace/store";

const css = readFileSync("app/globals.css", "utf8");

function memory(start: Record<string, string> = {}) {
  const kept = new Map(Object.entries(start));
  const store: KeyStore = {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => void kept.set(key, value),
    removeItem: (key) => void kept.delete(key),
    key: (index) => [...kept.keys()][index] ?? null,
    get length() {
      return kept.size;
    },
  };
  return { store, kept };
}

function element() {
  const attributes = new Map<string, string>();
  return {
    attributes,
    setAttribute: (name: string, value: string) => void attributes.set(name, value),
    removeAttribute: (name: string) => void attributes.delete(name),
  };
}

const failing = () => {
  throw new Error("blocked");
};
const blocked = { getItem: failing, setItem: failing, removeItem: failing, key: failing, length: 0 } as unknown as KeyStore;

describe("the theme choice", () => {
  it("is one of three, and follows the system until one is chosen", () => {
    expect(THEMES).toEqual(["system", "light", "dark"]);
    expect(readTheme(memory().store)).toBe("system");
    expect(readTheme(memory({ [THEME_KEY]: "purple" }).store)).toBe("system");
    expect(readTheme(null)).toBe("system");
    expect(readTheme(blocked)).toBe("system");
  });

  it("is saved under Pipefinch's own prefix, and 'system' removes it", () => {
    expect(THEME_KEY.startsWith(PREFIX)).toBe(true);
    const { store, kept } = memory();
    expect(saveTheme(store, "dark")).toBe(true);
    expect(kept.get(THEME_KEY)).toBe("dark");
    expect(readTheme(store)).toBe("dark");
    expect(saveTheme(store, "system")).toBe(true);
    expect(kept.has(THEME_KEY)).toBe(false);
    expect(saveTheme(blocked, "dark")).toBe(false);
    expect(saveTheme(null, "dark")).toBe(false);
  });

  it("is set as an attribute on the page, or taken off for 'system'", () => {
    const page = element();
    applyTheme(page, "light");
    expect(page.attributes.get("data-theme")).toBe("light");
    applyTheme(page, "system");
    expect(page.attributes.has("data-theme")).toBe(false);
  });
});

describe("the script in the head", () => {
  const run = (storage: unknown) => {
    const page = element();
    new Function("localStorage", "document", THEME_SCRIPT)(storage, { documentElement: page });
    return page.attributes.get("data-theme");
  };

  it("sets a saved choice before the page is drawn", () => {
    expect(run(memory({ [THEME_KEY]: "dark" }).store)).toBe("dark");
    expect(run(memory({ [THEME_KEY]: "light" }).store)).toBe("light");
  });

  it("does nothing without a choice, with nonsense, or with storage blocked", () => {
    for (const storage of [memory().store, memory({ [THEME_KEY]: '"><b>' }).store, blocked, undefined]) expect(run(storage)).toBeUndefined();
  });

  it("stands in the head of the one layout", () => {
    const layout = readFileSync("app/layout.tsx", "utf8");
    expect(layout).toMatch(/<head>\s*<script dangerouslySetInnerHTML=\{\{ __html: THEME_SCRIPT \}\} \/>\s*<\/head>/);
    expect(layout).toContain("suppressHydrationWarning");
  });
});

function tokens(block: RegExp): Record<string, string> {
  const body = block.exec(css)?.[1];
  if (!body) throw new Error(`no block ${block}`);
  return Object.fromEntries([...body.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
}

const light = tokens(/\n:root \{([^}]*)\}/);
const systemDark = tokens(/:root:not\(\[data-theme="light"\]\) \{([^}]*)\}/);
const chosenDark = tokens(/:root\[data-theme="dark"\] \{([^}]*)\}/);

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2: https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio */
function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

/** Text on a background: 4.5 to 1 (WCAG 2.1 AA, 1.4.3). Edges and focus rings: 3 to 1 (1.4.11). */
const TEXT: [string, string][] = [
  ["ink", "paper"],
  ["ink", "surface"],
  ["ink", "accent-soft"],
  ["muted", "paper"],
  ["muted", "surface"],
  ["muted", "accent-soft"],
  ["accent", "paper"],
  ["accent", "surface"],
  ["accent", "accent-soft"],
  ["on-accent", "accent"],
  // The fit badges: the word on its own tint.
  ["high", "high-soft"],
  ["medium", "medium-soft"],
  ["low", "low-soft"],
  // A warning in words.
  ["medium", "surface"],
];
const EDGES: [string, string][] = [
  ["edge", "paper"],
  ["edge", "surface"],
  ["accent", "paper"],
  ["accent", "surface"],
  ["medium", "surface"],
];

describe("the colour tokens", () => {
  it("are one set: the same names in light and dark, and the two ways to dark agree", () => {
    expect(Object.keys(light).sort()).toEqual(["accent", "accent-soft", "edge", "high", "high-soft", "ink", "line", "low", "low-soft", "medium", "medium-soft", "muted", "on-accent", "paper", "surface"]);
    expect(Object.keys(chosenDark).sort()).toEqual(Object.keys(light).sort());
    expect(systemDark).toEqual(chosenDark);
  });

  it("are white surfaces on a very light grey page, with one blue accent", () => {
    expect(light.surface).toBe("#ffffff");
    expect(light.accent).toBe("#2563eb");
    expect(luminance(light.paper)).toBeGreaterThan(0.9);
    expect(css).not.toMatch(/gradient\(/);
  });

  it("go with the Inter font, served by this site: no page asks another host for it", () => {
    const layout = readFileSync("app/layout.tsx", "utf8");
    expect(layout).toMatch(/import \{ Inter \} from "next\/font\/google"/);
    expect(`${layout}${css}`).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
  });

  it.each([
    ["light", light],
    ["dark", chosenDark],
  ])("reach WCAG AA in %s for every text and edge pair", (_, theme) => {
    for (const [fore, back] of TEXT) expect(contrast(theme[fore], theme[back]), `text ${fore} on ${back}`).toBeGreaterThanOrEqual(4.5);
    for (const [fore, back] of EDGES) expect(contrast(theme[fore], theme[back]), `edge ${fore} on ${back}`).toBeGreaterThanOrEqual(3);
  });

  it("are the only colours the screens use", () => {
    const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
    for (const file of files("app").filter((f) => f.endsWith(".tsx"))) {
      const code = readFileSync(file, "utf8");
      expect(code.match(/\b(?:bg|text|border)-(?:white|black)\b|\bborder-ink\/\d+|#[0-9a-fA-F]{6}\b|\b(?:bg|text|border)-\[/g), file).toBeNull();
    }
  });
});
