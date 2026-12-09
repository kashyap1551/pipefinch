import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// PF-58: docs/WORDS-TO-APPROVE.md is the owner's one list of the sentences on the site that are still DRAFT. The status of a
// sentence is its row in docs/WORDING.md; a sentence is "on the site" when it stands, as a string, in app/ or lib/. lib/eval/ is
// left out: its lines are read in the Terminal, never by a visitor.

/** The sentences of the DRAFT rows of a Markdown table "| Status | Where | Sentence |". */
const drafts = (markdown: string) =>
  markdown
    .split("\n")
    .filter((line) => /^\|\s*DRAFT\b/.test(line))
    .map((line) => line.split("|")[3].trim());

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return path === join("lib", "eval") ? [] : files(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });

const code = [...files("app"), ...files("lib")].map((path) => readFileSync(path, "utf8")).join("\n");
const inCode = (sentence: string) => code.includes(JSON.stringify(sentence));

/** The first column of every table under "On the site" and "Heard only by a screen reader", without the head rows. */
function listed(markdown: string) {
  const site = markdown.split(/^## Not on the site/m)[0];
  return site
    .split("\n")
    .filter((line) => line.startsWith("| ") && !/^\|\s*(Words|-)/.test(line))
    .map((line) => line.split("|")[1].trim());
}

describe("the list of words to approve", () => {
  const wanted = drafts(readFileSync("docs/WORDING.md", "utf8")).filter(inCode);
  const have = listed(readFileSync("docs/WORDS-TO-APPROVE.md", "utf8"));

  it("reads a table's DRAFT rows and no others", () => {
    expect(drafts("| Status | Where | Sentence |\n| APPROVED (x) | a | One |\n| DRAFT (PF-1) | b | Two words |\n| REPLACED | c | Three |")).toEqual(["Two words"]);
  });

  it("holds every DRAFT sentence that is in the code", () => {
    expect(wanted.filter((sentence) => !have.includes(sentence))).toEqual([]);
  });

  it("holds nothing that is approved, changed or gone", () => {
    expect(have.filter((sentence) => !wanted.includes(sentence))).toEqual([]);
  });

  it("says for each where it shows and which round added it", () => {
    const rows = readFileSync("docs/WORDS-TO-APPROVE.md", "utf8")
      .split(/^## Not on the site/m)[0]
      .split("\n")
      .filter((line) => line.startsWith("| ") && !/^\|\s*(Words|-)/.test(line));
    for (const row of rows) {
      const [, , where, round] = row.split("|").map((cell) => cell.trim());
      expect(where, row).not.toBe("");
      expect(round, row).toMatch(/^PF-\d+$/);
    }
  });
});
