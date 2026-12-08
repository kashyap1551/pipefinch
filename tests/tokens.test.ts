import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// PF-50: app/globals.css holds the Product Family values EXACTLY as the approved file writes them
// (docs/design/product-family-tokens.css). The app keeps some of its own names; this is the mapping.
// PF-55: Pipefinch has its own look, "Signal". The family's text, accent, status and shadow values stay; the canvas, the layers,
// the sidebar and the website's grounds are Signal's, read here from its mockups (docs/design/own-look/).

const family = readFileSync("docs/design/product-family-tokens.css", "utf8");
const app = readFileSync("app/globals.css", "utf8");
const mockApp = readFileSync("docs/design/own-look/pipefinch-app-own-light.html", "utf8");
const mockSite = readFileSync("docs/design/own-look/pipefinch-site-own.html", "utf8");

/** The name in the app, then the name in the design file. */
const COLOURS: [string, string][] = [
  ["ink", "ink"],
  ["muted", "ink-secondary"],
  ["ink-tertiary", "ink-tertiary"],
  ["ink-disabled", "ink-disabled"],
  ["accent", "accent-pipefinch"],
  ["accent-soft", "accent-pipefinch-soft"],
  ["on-accent", "on-accent-pipefinch"],
  ["success", "success"],
  ["success-soft", "success-soft"],
  ["warning", "warning"],
  ["warning-soft", "warning-soft"],
  ["danger", "danger"],
  ["danger-soft", "danger-soft"],
  ["elevation-xs", "shadow-xs"],
  ["elevation-sm", "shadow-sm"],
  ["elevation-md", "shadow-md"],
  ["elevation-lg", "shadow-lg"],
];

function declarations(css: string, block: RegExp): Record<string, string> {
  const body = block.exec(css)?.[1];
  if (!body) throw new Error(`no block ${block}`);
  return Object.fromEntries([...body.matchAll(/^\s*--([a-z0-9-]+):\s*(.+?);(?:\s*\/\*.*\*\/)?\s*$/gm)].map((m) => [m[1], m[2]]));
}

const familyLight = declarations(family, /:root, \[data-theme="light"\] \{([^}]*)\}/);
const familyDark = declarations(family, /\n\[data-theme="dark"\] \{([^}]*)\}/);
const familyShared = declarations(family, /\n:root \{([^}]*)\}/);

const LIGHT = /\n:root \{([^}]*)\}/;
const CHOSEN_DARK = /:root\[data-theme="dark"\] \{([^}]*)\}/;
const SYSTEM_DARK = /:root:not\(\[data-theme="light"\]\) \{([^}]*)\}/;

/** What one rule of a mockup says, found by the pattern's groups. */
function said(mockup: string, pattern: RegExp): string[] {
  const match = pattern.exec(mockup);
  if (!match) throw new Error(`the mockup has no ${pattern}`);
  return match.slice(1);
}

describe("the Product Family tokens", () => {
  it.each([
    ["light", familyLight, LIGHT],
    ["dark, chosen", familyDark, CHOSEN_DARK],
    ["dark, from the system", familyDark, SYSTEM_DARK],
  ])("are the app's own values, exactly, in %s", (_, wanted, block) => {
    const have = declarations(app, block);
    for (const [mine, theirs] of COLOURS) {
      expect(wanted[theirs], `the design file has --${theirs}`).toBeDefined();
      expect(have[mine], `--${mine} is the design file's --${theirs}`).toBe(wanted[theirs]);
    }
  });

  it("keep the radii of the design file", () => {
    const theme = declarations(app, /\n@theme \{([^}]*)\}/);
    for (const size of ["sm", "md", "lg", "xl"]) expect(theme[`radius-${size}`], size).toBe(familyShared[`radius-${size}`]);
  });

  it("draw the focus ring in the accent", () => {
    expect(app).toMatch(/:focus-visible \{\s*outline: 2px solid var\(--accent\);/);
    for (const theme of [familyLight, familyDark]) expect(theme["focus-ring"]).toBe(theme["accent-pipefinch"]);
  });
});

describe("Signal's own values, as its mockups write them", () => {
  const light = declarations(app, LIGHT);
  const dark = declarations(app, CHOSEN_DARK);
  const navy = declarations(app, /\n\.navy \{([^}]*)\}/);

  it("are the canvas, light and dark", () => {
    const [top, foot] = said(mockApp, /\.pfs \.k-shell\{[^}]*background:linear-gradient\(180deg,(#\w{6}),(#\w{6})\)\}/);
    expect([light.paper, light["ground-low"]]).toEqual([top, foot]);
    const [glow, ground] = said(mockApp, /\.pfs \.k-shell\[data-theme="dark"\]\{background:radial-gradient\([^,]*,(rgba\([^)]*\)),transparent 70%\),(#\w{6})\}/);
    expect([dark["ground-glow"], dark.paper, dark["ground-low"]]).toEqual([glow, ground, ground]);
  });

  it("are the cards, their edge and their corner", () => {
    const [radius, edge] = said(mockApp, /\.pfs \.k-card\{border-radius:(\d+px);border-color:(#\w{6});/);
    const [card] = said(mockApp, /\.pfs \[data-theme="dark"\] \.k-card\{background:(#\w{6});/);
    expect(light["border-subtle"]).toBe(edge);
    expect(light["surface-raised"]).toBe("#ffffff");
    expect(dark["surface-raised"]).toBe(card);
    expect(declarations(app, /\n@theme \{([^}]*)\}/)["radius-card"]).toBe(radius);
  });

  it("are the navies of the sidebar and of the website", () => {
    const [glow, side, mid] = said(mockApp, /\.pfs \.k-nav\{[^}]*radial-gradient\([^,]*,(#\w{6}),transparent 70%\),linear-gradient\(180deg,(#\w{6}),(#\w{6})\)/);
    const [high, middle, low] = said(mockSite, /\.sg-hero\{[^}]*radial-gradient\(ellipse 120% 90% at 50% 0%,(#\w{6}) 0%,(#\w{6}) 45%,(#\w{6}) 100%\)/);
    expect([navy["navy-glow"], navy["navy-side"], navy["navy-mid"]]).toEqual([glow, side, mid]);
    expect([navy["navy-high"], navy["navy-mid"], navy["navy-low"]]).toEqual([high, middle, low]);
  });

  it("are the website's light body and its dark ink", () => {
    expect(light["site-ground"]).toBe(said(mockSite, /\.sg\{[^}]*background:(#\w{6});/)[0]);
    expect(light["site-ink"]).toBe(said(mockSite, /\.sg-h2\{[^}]*color:(#\w{6})\}/)[0]);
  });
});
