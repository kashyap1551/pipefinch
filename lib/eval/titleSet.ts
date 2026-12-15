// PF-84: the test set of docs/quality/TITLE-SET.md, read from its table, and the scoring of a run against the bars of docs/rounds/PF-84.md.
// Pure. The bars are written in the round file before any paid run; the numbers below are copied from it and a test holds them.

export const CANNOT_TELL = "cannot tell";
/** Bar 1: at least this many of the titles right (role and level both). */
export const BAR_RIGHT = 45;

export type SetTitle = { n: number; language: "EN" | "DE"; title: string; role: string; level: string };

/** The rows of the table "| # | Language | Job title | Role | Level |". */
export function readTitleSet(markdown: string): SetTitle[] {
  return markdown.split("\n").flatMap((line) => {
    const cells = line.split("|").map((cell) => cell.trim());
    if (!line.startsWith("|") || !/^\d+$/.test(cells[1] ?? "") || (cells[2] !== "EN" && cells[2] !== "DE")) return [];
    return [{ n: Number(cells[1]), language: cells[2], title: cells[3], role: cells[4], level: cells[5] }];
  });
}

/** What a run gave for one title; null is "cannot tell". */
export type Given = { role: string | null; level: string | null };

export type Miss = { n: number; title: string; expected: { role: string; level: string }; given: { role: string; level: string }; wrongRole: boolean };

export type Score = { total: number; right: number; wrongRoles: number; misses: Miss[]; pass: { right: boolean; noWrongRole: boolean; both: boolean } };

const said = (value: string | null) => value ?? CANNOT_TELL;

/** The two bars. A wrong role is a role that is not the expected one and is not "cannot tell" (so "cannot tell" for a role that was expected is a miss, not a wrong role). */
export function scoreRun(set: readonly SetTitle[], given: ReadonlyMap<number, Given>): Score {
  const misses: Miss[] = [];
  let right = 0;
  let wrongRoles = 0;
  for (const t of set) {
    const g = given.get(t.n) ?? { role: null, level: null };
    const role = said(g.role);
    const level = said(g.level);
    if (role === t.role && level === t.level) {
      right++;
      continue;
    }
    const wrongRole = role !== CANNOT_TELL && role !== t.role;
    // A role given where "cannot tell" was expected is wrong too: it is not the expected role.
    if (wrongRole) wrongRoles++;
    misses.push({ n: t.n, title: t.title, expected: { role: t.role, level: t.level }, given: { role, level }, wrongRole });
  }
  const pass = { right: right >= BAR_RIGHT, noWrongRole: wrongRoles === 0 };
  return { total: set.length, right, wrongRoles, misses, pass: { ...pass, both: pass.right && pass.noWrongRole } };
}
