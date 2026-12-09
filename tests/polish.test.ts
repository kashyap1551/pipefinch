import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// PF-61 part F (docs/qa-kit/ui-polish-check.md): motion names the properties that change. "all" animates whatever happens to change,
// colours and sizes alike, and is the usual cause of a page that moves oddly.

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? files(join(dir, entry.name)) : /\.(css|ts|tsx)$/.test(entry.name) ? [join(dir, entry.name)] : []));

// In a style sheet, in an inline style and as a Tailwind class.
const ALL = [/transition\s*:\s*["']?all\b/, /transition-property\s*:\s*["']?all\b/, /will-change\s*:\s*["']?all\b/, /transitionProperty\s*:\s*["']all\b/, /willChange\s*:\s*["']all\b/, /(^|[\s"'`:])transition-all(?=[\s"'`]|$)/m, /will-change-\[all\]/];

const offending = (text: string) => ALL.filter((pattern) => pattern.test(text)).map(String);

describe("no motion on everything at once", () => {
  it("is caught in each of its spellings", () => {
    for (const bad of ["a { transition: all 150ms; }", "a { transition-property: all; }", "a { will-change: all; }", 'style={{ transition: "all 1s" }}', 'className="btn transition-all"', 'className="md:transition-all"'])
      expect(offending(bad), bad).not.toEqual([]);
    for (const good of ["a { transition: color 150ms, background-color 150ms; }", 'className="transition-colors"', "// all transitions are named"]) expect(offending(good), good).toEqual([]);
  });

  it("is nowhere in the app", () => {
    expect(files("app").flatMap((path) => offending(readFileSync(path, "utf8")).map((found) => `${path}: ${found}`))).toEqual([]);
  });
});
