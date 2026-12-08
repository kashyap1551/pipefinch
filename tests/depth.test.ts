import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// PF-55: Pipefinch's own look, "Signal" (docs/design/own-look/DESIGN.md). Text meets WCAG AA on every ground it can sit on. A
// see-through fill has no one colour, so it is measured over each ground that can stand behind it; a gradient at each of its stops.
// The colours are read from app/globals.css, and each surface is also checked to be painted with the token measured here.
// (PF-54's checks of contrast, blur and reduced motion, kept for the new look.)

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
const navy = block(/\n\.navy \{([^}]*)\}/);

function reads(fore: Rgba, back: Rgba, what: string, wanted = 4.5) {
  expect(contrast(over(fore, back), back), what).toBeGreaterThanOrEqual(wanted);
}

/** The rule that starts with exactly this selector, wherever it stands. */
const rules = (selector: string) =>
  [...css.matchAll(new RegExp(`(?<=[\\n,]\\s*)${selector.replace(/[.[\]()*:"=]/g, "\\$&")}(?=\\s*[,{])[^{]*\\{([^}]*)\\}`, "g"))].map((m) => m[1]).join("\n");

// Every navy surface (the sidebar, the website's hero and its band) is the glow over darker navies.
describe("white words on the navy", () => {
  const grounds = ["navy-glow", "navy-high", "navy-side", "navy-mid", "navy-low"];

  it("takes the glow as the lightest of its grounds", () => {
    const lightness = (name: string) => contrast(navy(name), colour("#000000"));
    for (const name of grounds.slice(1)) expect(lightness(name), name).toBeLessThan(lightness("navy-glow"));
  });

  it.each(grounds)("reads on %s: the full white and the softer one, a link's focus ring too", (name) => {
    reads(navy("on-navy"), navy(name), "white");
    reads(navy("on-navy-soft"), navy(name), "the softer white");
  });

  it.each(grounds)("reads on the present place, its count, a chip and the see-through button over %s", (name) => {
    const present = over(navy("navy-on"), navy(name));
    reads(navy("on-navy"), present, "the present place");
    reads(navy("on-navy"), over(navy("navy-count"), present), "the count on the present place");
    reads(navy("on-navy"), over(navy("navy-count"), navy(name)), "a count");
    reads(navy("on-navy"), over(navy("navy-glass"), navy(name)), "a chip");
    reads(navy("on-navy"), over(navy("navy-ghost"), navy(name)), "the see-through button");
  });

  it("reads on the white pill and in the chips' tags", () => {
    reads(navy("navy-mid"), navy("on-navy"), "navy words on the white pill");
    reads(navy("tag-strong-ink"), navy("tag-strong"), "Strong");
    reads(navy("tag-medium-ink"), navy("tag-medium"), "Medium");
  });
});

describe.each([
  ["light", light],
  ["dark", dark],
])("Signal in %s", (_, token) => {
  it("keeps text readable on the canvas, at its foot and where it glows", () => {
    const grounds = [token("paper"), token("ground-low"), over(token("ground-glow"), token("paper"))];
    for (const ground of grounds) {
      for (const fore of ["ink", "muted", "ink-tertiary", "accent"]) reads(token(fore), ground, `${fore} on the canvas`);
      for (const edge of ["field-edge", "accent"]) reads(token(edge), ground, `${edge} as an edge`, 3);
    }
  });

  it("keeps white words readable on the blue number card at its lightest point: the last stop, under a ring's line", () => {
    for (const stop of ["hero-from", "hero-mid", "hero-to"]) {
      const lightest = over(token("hero-rings"), token(stop));
      reads(token("hero-ink"), lightest, `the card's words at ${stop}`);
      reads(token("hero-ink"), over(token("hero-tile"), lightest), `the card's icon at ${stop}`, 3);
    }
  });

  it("keeps the website's words readable on its light body (dark in a dark setting) and on the cards there", () => {
    for (const ground of ["site-ground", "surface-raised"]) for (const fore of ["site-ink", "muted", "ink-tertiary", "accent"]) reads(token(fore), token(ground), `${fore} on ${ground}`);
  });
});

describe("what was measured is what is painted", () => {
  it.each([
    [".app-side .side-panel, .drawer.drawer-left", ["navy-glow", "navy-side", "navy-mid"]],
    [".home-hero", ["navy-glow", "navy-high", "navy-mid", "navy-low"]],
    [".home-band", ["navy-glow", "navy-mid", "navy-low"]],
    ['.navy .nav-item[aria-current="page"]', ["navy-on"]],
    [".navy .nav-count", ["navy-count"]],
    [".home-chip", ["navy-glass"]],
    [".home-ghost", ["navy-ghost"]],
  ])("%s is painted with %j", (selector, names) => {
    const first = selector.split(",")[0];
    for (const name of names) expect(rules(first), selector).toContain(`var(--${name})`);
  });

  it("fills the number card with the three blue stops and the ring's line", () => {
    for (const name of ["hero-rings", "hero-from", "hero-mid", "hero-to"]) expect(rules(".card.card-accent")).toContain(`var(--${name})`);
  });

  it("blurs what is behind one kind of surface only: the website's two chips", () => {
    const blurred = [...css.matchAll(/\n\s*([^\n{}]+?)\s*\{[^{}]*\n\s*backdrop-filter: blur[^{}]*\}/g)].map((m) => m[1]);
    expect([...new Set(blurred)]).toEqual([".home-chip"]);
  });

  it("stops every animation and transition for a visitor who asks for less motion", () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\*,\s*\*::before,\s*\*::after \{\s*animation: none !important;\s*transition: none !important;/);
  });
});
