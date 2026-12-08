import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// PF-54: depth, glow and glass (docs/design/new-direction/DEPTH.md). A see-through surface has no one colour, so each is measured
// against the darkest and the lightest ground that can stand behind it. The colours are read from app/globals.css, and each surface
// is also checked to be painted with the token measured here.

const css = readFileSync("app/globals.css", "utf8");

type Rgba = [number, number, number, number];

function colour(value: string): Rgba {
  const hex = /^#([0-9a-f]{6})$/i.exec(value);
  if (hex) return [0, 2, 4].map((at) => parseInt(hex[1].slice(at, at + 2), 16)).concat(1) as Rgba;
  const rgba = /^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)$/.exec(value);
  if (rgba) return rgba.slice(1).map(Number) as Rgba;
  throw new Error(`not a colour: ${value}`);
}

/** `top`, which may be see-through, painted over a solid `under`. */
function over(top: Rgba, under: Rgba): Rgba {
  const a = top[3];
  return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1) as Rgba;
}

/** WCAG 2: https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio */
function contrast(a: Rgba, b: Rgba) {
  const luminance = (rgb: Rgba) => {
    const [r, g, bl] = rgb.slice(0, 3).map((part) => {
      const c = part / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

function block(selector: RegExp): (name: string) => Rgba {
  const body = selector.exec(css)?.[1];
  if (!body) throw new Error(`no block ${selector}`);
  const values = Object.fromEntries([...body.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6}|rgba\([^)]*\));/g)].map((m) => [m[1], m[2]]));
  return (name) => {
    if (!values[name]) throw new Error(`no colour --${name} in ${selector}`);
    return colour(values[name]);
  };
}

const light = block(/\n:root \{([^}]*)\}/);
const dark = block(/:root\[data-theme="dark"\] \{([^}]*)\}/);
const site = block(/\n\.site \{([^}]*)\}/);

const BLACK = colour("#000000");
const WHITE = colour("#ffffff");

function reads(fore: Rgba, back: Rgba, what: string, wanted = 4.5) {
  expect(contrast(fore, back), what).toBeGreaterThanOrEqual(wanted);
}

/** The rule that starts with exactly this selector, wherever it stands. */
const rules = (selector: string) =>
  [...css.matchAll(new RegExp(`(?<=[\\n,]\\s*)${selector.replace(/[.[\]()*:"=]/g, "\\$&")}(?=\\s*[,{])[^{]*\\{([^}]*)\\}`, "g"))].map((m) => m[1]).join("\n");

describe.each([
  ["light", light],
  ["dark", dark],
])("the app's depth in %s", (_, token) => {
  const grounds = ["paper", "ground-glow", "ground-low"];

  it("keeps text readable on the canvas where it glows", () => {
    for (const ground of ["ground-glow", "ground-low"]) {
      for (const fore of ["ink", "muted", "ink-tertiary", "accent"]) reads(token(fore), token(ground), `${fore} on ${ground}`);
      for (const edge of ["field-edge", "accent"]) reads(token(edge), token(ground), `${edge} as an edge on ${ground}`, 3);
    }
  });

  it("keeps the sidebar's words readable on its glass, over every ground behind it", () => {
    for (const ground of grounds) {
      for (const fore of ["ink", "muted", "accent"]) reads(token(fore), over(token("glass"), token(ground)), `${fore} on the sidebar over ${ground}`);
    }
  });

  // Anything on a page can pass under the top bar, so it is measured over black and over white.
  it("keeps the top bar's words readable on its glass, over anything that passes under it", () => {
    for (const [name, ground] of [["black", BLACK], ["white", WHITE]] as const) {
      for (const fore of ["ink", "muted"]) reads(token(fore), over(token("glass-bar"), ground), `${fore} on the top bar over ${name}`);
    }
  });

  it("keeps white words readable on the gradient number card at its lightest point", () => {
    for (const stop of ["hero-from", "hero-mid", "hero-to"]) {
      // The worst case: the corner's glow and one of the pattern's dots, both over that stop.
      const lightest = over(token("hero-dot"), over(token("hero-glow"), token(stop)));
      reads(token("hero-ink"), lightest, `the card's words at ${stop}`);
      reads(token("hero-ink"), over(token("hero-tile"), lightest), `the card's icon at ${stop}`, 3);
    }
  });
});

describe("the website's glass", () => {
  const darkest = site("paper");
  // Under the headline: both glows at their middles, one over the other. Further down the page there is one faint glow at a side.
  const lightest = over(site("glow-second"), over(site("glow"), darkest));
  const side = over(site("glow-side"), darkest);
  const behind = [["the ground", darkest], ["the glow", lightest]] as const;

  it("keeps words readable on the ground and in the glows", () => {
    for (const [name, ground] of behind) for (const fore of ["ink", "muted", "pill-from"]) reads(site(fore), ground, `${fore} on ${name}`);
    // The accent itself is written only further down: the footer's links.
    for (const ground of [darkest, side]) for (const fore of ["ink", "muted", "accent"]) reads(site(fore), ground, `${fore} lower on the page`);
  });

  it("keeps words readable on the navigation, the step cards and the see-through button", () => {
    for (const [name, ground] of behind) {
      for (const fore of ["ink", "muted", "pill-from"]) reads(site(fore), over(site("site-glass"), ground), `${fore} on glass over ${name}`);
      reads(site("ink"), over(site("site-ghost"), ground), `the see-through button over ${name}`);
    }
  });

  it("keeps words readable on the floating cards, over anything in the picture under them", () => {
    for (const [name, ground] of [["black", BLACK], ["white", WHITE]] as const) {
      for (const fore of ["ink", "muted", "accent"]) reads(site(fore), over(site("site-card"), ground), `${fore} on a floating card over ${name}`);
    }
  });

  it("keeps the headline's gradient and the filled button's words readable", () => {
    for (const stop of ["title-from", "title-to"]) reads(site(stop), lightest, `the headline at ${stop}`);
    for (const stop of ["pill-from", "accent"]) reads(site("on-accent"), site(stop), `the filled button at ${stop}`);
  });
});

describe("what was measured is what is painted", () => {
  it.each([
    [".app-side .side-panel", "glass"],
    [".topbar", "glass-bar"],
    [".topbar-panel", "glass-bar"],
    [".site-nav", "site-glass"],
    [".site .card", "site-glass"],
    [".site-float", "site-card"],
    [".site .btn", "site-ghost"],
  ])("%s is filled with --%s", (selector, name) => {
    expect(rules(selector)).toContain(`background: var(--${name});`);
  });

  it("blurs what is behind four surfaces and no other: the sidebar, the top bar (two shapes of it) and the website's navigation", () => {
    const blurred = [...css.matchAll(/\n\s*([^\n{}]+?)\s*\{[^{}]*\n\s*backdrop-filter: blur[^{}]*\}/g)].map((m) => m[1]);
    expect([...new Set(blurred)].sort()).toEqual([".app-side .side-panel", ".site-nav", ".topbar", ".topbar-panel"]);
  });

  it("stops every animation and transition for a visitor who asks for less motion", () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\*,\s*\*::before,\s*\*::after \{\s*animation: none !important;\s*transition: none !important;/);
  });
});
