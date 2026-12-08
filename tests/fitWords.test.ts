import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PLANS } from "@/app/plans/text";
import { PRIVACY } from "@/app/privacy/text";
import { UI } from "@/app/wording";
import { parseCsv } from "@/lib/csv/parse";
import { EXPORT_TARGETS, exportCsv } from "@/lib/csv/export";
import { FITS } from "@/lib/ranking/rank";
import { exampleLead } from "./helpers";

// PF-51: the owner chose "Strong", "Medium" and "Low" for the three fit levels, everywhere (2026-12-08). "High" is retired as a word.
// The stored code stays "high": only what is shown changes. The screens themselves are read in a browser by e2e/pf51.e2e.ts.

const RETIRED = /\bHigh\b|\bhigh fit/;

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));

/** The code without its comments: what can reach a screen or a file. */
const withoutComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");

describe("the three fit words", () => {
  it("are Strong, Medium and Low on pills, filters, the lead's panel and the rule", () => {
    expect([UI.bandHigh, UI.bandMedium, UI.bandLow]).toEqual(["Strong", "Medium", "Low"]);
    expect([UI.fitHigh, UI.fitMedium, UI.fitLow]).toEqual(["Strong fit", "Medium fit", "Low fit"]);
    expect(UI.ruleHigh).toBe("Strong: every point is met.");
  });

  it.each(EXPORT_TARGETS)("are what the file for %s writes, and the stored codes stay as they were", (target) => {
    expect(FITS).toEqual(["high", "medium", "low"]);
    const [head, ...rows] = parseCsv(exportCsv(FITS.map((fit) => ({ lead: exampleLead(), fit })), target)).records.map((r) => r.cells);
    expect(rows.map((row) => row[head.indexOf("Pipefinch fit")])).toEqual(["Strong", "Medium", "Low"]);
  });
});

describe('"High" is nowhere a visitor reads', () => {
  it("not in any sentence of the app, the privacy page or the plans page", () => {
    expect(JSON.stringify([UI, PRIVACY, PLANS])).not.toMatch(RETIRED);
  });

  it("not in the code of any screen, or of anything that writes a file or a message", () => {
    // lib/eval is left out: its tables are read by the builder and the reviewer only.
    const code = [...files("app"), ...files("lib")].filter((f) => /\.(tsx?|json)$/.test(f) && !f.startsWith(join("lib", "eval")));
    expect(code.length).toBeGreaterThan(50); // so that the check cannot pass by reading nothing
    for (const file of code) expect(withoutComments(readFileSync(file, "utf8")), file).not.toMatch(RETIRED);
  });

  it.each(["README.md", "docs/CASE-STUDY.md", "docs/BUSINESS-CASE.md", "docs/RANKING.md", "docs/CRM-WEBHOOK.md"])("not in %s", (file) => {
    expect(readFileSync(file, "utf8")).not.toMatch(RETIRED);
  });
});
