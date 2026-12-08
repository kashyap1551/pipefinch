import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// PF-50: app/globals.css holds the Product Family values EXACTLY as the approved file writes them
// (docs/design/product-family-tokens.css). The app keeps some of its own names; this is the mapping.

const family = readFileSync("docs/design/product-family-tokens.css", "utf8");
const app = readFileSync("app/globals.css", "utf8");

/** The name in the app, then the name in the design file. */
const COLOURS: [string, string][] = [
  ["paper", "canvas"],
  ["surface", "surface"],
  ["surface-raised", "surface-raised"],
  ["surface-sunken", "surface-sunken"],
  ["surface-hover", "surface-hover"],
  ["surface-selected", "surface-selected"],
  ["border-subtle", "border-subtle"],
  ["line", "border"],
  ["edge", "border-control"],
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
  return Object.fromEntries([...body.matchAll(/^\s*--([a-z0-9-]+):\s*(.+);\s*$/gm)].map((m) => [m[1], m[2]]));
}

const familyLight = declarations(family, /:root, \[data-theme="light"\] \{([^}]*)\}/);
const familyDark = declarations(family, /\n\[data-theme="dark"\] \{([^}]*)\}/);
const familyShared = declarations(family, /\n:root \{([^}]*)\}/);

describe("the Product Family tokens", () => {
  it.each([
    ["light", familyLight, /\n:root \{([^}]*)\}/],
    ["dark, chosen", familyDark, /:root\[data-theme="dark"\] \{([^}]*)\}/],
    ["dark, from the system", familyDark, /:root:not\(\[data-theme="light"\]\) \{([^}]*)\}/],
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
