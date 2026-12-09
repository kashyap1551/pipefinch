import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

// npm run approve-sheet (PF-70): writes private/approve.html, one file with every DRAFT sentence of docs/WORDS-TO-APPROVE.md, grouped by the
// page or screen it shows on, each with the sentence before and after it (from docs/WORDING.md), for the owner to approve or change. At the
// end it holds the questions at the top of private/CASE-STUDY-SITE.md, if that file exists. The file is not committed (private/ is ignored)
// and asks for nothing outside itself. Needs no build and no network. Adapted from the approval sheet of the owner's site repo (read only).

export type Row = { n: number; text: string; where: string; round: string; group: string; before: string; after: string };
export type Question = { n: number; text: string; changes: string };

/** The groups, in the order a visitor meets them. A row goes to the first group whose pattern is in its "where it shows". */
const GROUPS: [string, RegExp][] = [
  ["The home page", /home page|first page|landing/i],
  ["Find leads", /find leads|\/start/i],
  ["The Leads page and a lead's panel", /lead'?s panel|leads page|email draft|wrong lead|wrong draft|ranked/i],
  ["Saved lists", /saved lists|workspace/i],
  ["The outreach board", /outreach/i],
  ["The privacy page", /privacy/i],
  ["Read by a screen reader", /screen reader|read aloud/i],
];
const OTHER = "Elsewhere on the site";
const ORDER = [...GROUPS.map(([name]) => name), OTHER];

export const groupOf = (where: string): string => GROUPS.find(([, pattern]) => pattern.test(where))?.[0] ?? OTHER;

export const escapeHtml = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

/** The cells of a Markdown table row, without the outer bars. */
const cells = (line: string) =>
  line
    .replace(/^\|/, "")
    .replace(/\|\s*$/, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replaceAll("\\|", "|"));

/** The rows of the tables under "On the site" and "Heard only by a screen reader": every row there is a DRAFT sentence. */
export function listRows(list: string): { text: string; where: string; round: string; screenReader: boolean }[] {
  const body = list.split(/^## Not on the site/m)[0];
  const rows: { text: string; where: string; round: string; screenReader: boolean }[] = [];
  let screenReader = false;
  for (const line of body.split("\n")) {
    if (line.startsWith("## ")) screenReader = /screen reader/i.test(line);
    if (!line.startsWith("| ") || /^\|\s*(Words|-)/.test(line)) continue;
    const [text, where, round] = cells(line);
    rows.push({ text, where, round, screenReader });
  }
  return rows;
}

/** Sentences that docs/WORDING.md holds only in rows that are not DRAFT (approved, replaced), so they must not be asked about again. */
function settled(wording: string): Set<string> {
  const draft = new Set<string>();
  const other = new Set<string>();
  for (const line of wording.split("\n")) {
    if (!/^\|\s*(\*\*)?(DRAFT|APPROVED|REPLACED)/.test(line)) continue;
    const parts = cells(line);
    (/^(\*\*)?DRAFT/.test(parts[0]) ? draft : other).add(parts[2]);
  }
  return new Set([...other].filter((text) => !draft.has(text)));
}

/** The sentence before and after one in its table of docs/WORDING.md, when they show in the same group. Replaced sentences are skipped. */
function neighbours(wording: string, text: string, group: string): { before: string; after: string } {
  const lines = wording.split("\n");
  const at = lines.findIndex((line) => /^\|\s*DRAFT/.test(line) && cells(line)[2] === text);
  if (at < 0) return { before: "", after: "" };
  const sentenceOf = (line: string | undefined) => {
    if (!line || !line.startsWith("|") || /^\|\s*(Status|-)/.test(line) || /^\|\s*REPLACED/.test(line)) return "";
    const parts = cells(line);
    return parts.length >= 3 && groupOf(`${parts[1]} ${parts[2]}`) === group ? parts[2] : "";
  };
  const find = (step: number) => {
    for (let i = at + step; i >= 0 && i < lines.length && lines[i].startsWith("|"); i += step) {
      if (/^\|\s*REPLACED/.test(lines[i])) continue;
      return sentenceOf(lines[i]);
    }
    return "";
  };
  return { before: find(-1), after: find(1) };
}

/** The numbered questions in the top block of private/CASE-STUDY-SITE.md, above the line "THE CASE STUDY STARTS HERE". */
export function questionsOf(file: string): Question[] {
  // Without the marker the file has no block for the owner (PF-71 removed it), and its numbered lists are the case study's own.
  if (!/^THE CASE STUDY STARTS HERE/m.test(file)) return [];
  const top = file.split(/^THE CASE STUDY STARTS HERE/m)[0];
  const questions: Question[] = [];
  const lines = top.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const match = /^(\d+)\.\s+\*\*(.+?)\*\*\s*(.*)$/.exec(lines[i]);
    if (!match) continue;
    const answer = match[3].trim();
    const changes = /^\s*\*Changes:\*\s*(.+)$/.exec(lines[i + 1] ?? "")?.[1].trim() ?? "";
    questions.push({ n: Number(match[1]), text: answer ? `${match[2]} ${answer}` : match[2], changes });
  }
  return questions;
}

/** The sheet's rows: each DRAFT row once, in the order of the groups, numbered from 1 in the order they stand on the sheet. */
export function place(list: string, wording: string): Row[] {
  const done = settled(wording);
  const seen = new Set<string>();
  const found = listRows(list)
    .filter((row) => !done.has(row.text) && !seen.has(row.text) && seen.add(row.text))
    .map((row) => ({ ...row, group: row.screenReader ? "Read by a screen reader" : groupOf(row.where) }));
  const sorted = [...found].sort((a, b) => ORDER.indexOf(a.group) - ORDER.indexOf(b.group));
  return sorted.map((row, i) => ({
    n: i + 1,
    text: row.text,
    where: row.where,
    round: row.round,
    group: row.group,
    ...neighbours(wording, row.text, row.group),
  }));
}

const minutes = (words: number) => (words <= 200 ? "about a minute" : `about ${Math.ceil(words / 200)} minutes`);

const STYLE = `
:root{color-scheme:light dark;--bg:#fafaf7;--text:#161a18;--muted:#6b726e;--line:#d6d9d4;--card:#fff;--accent:#0a7d5c;--ok:#e3f3ec;--edit:#fdf0d8}
@media (prefers-color-scheme:dark){:root{--bg:#0d0f0e;--text:#ecefe9;--muted:#98a09b;--line:#2c322f;--card:#151917;--accent:#37e0b0;--ok:#12332a;--edit:#3a2e12}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:17px/1.5 system-ui,sans-serif;padding-bottom:9rem}
header,main{max-width:46rem;margin:0 auto;padding:0 1rem}
h1{font-size:1.6rem;margin:1.5rem 0 .5rem}
h2{font-size:1.25rem;margin:0}
.group{margin-top:2.5rem}
.head{display:flex;flex-wrap:wrap;gap:.75rem;align-items:center;justify-content:space-between;position:sticky;top:0;background:var(--bg);padding:.75rem 0;border-bottom:1px solid var(--line);z-index:1}
ol{list-style:none;padding:0;margin:1rem 0 0}
.row{background:var(--card);border:1px solid var(--line);border-left-width:6px;border-radius:8px;padding:.75rem 1rem;margin-bottom:.75rem}
.row[data-state=a]{border-left-color:var(--accent);background:var(--ok)}
.row[data-state=c]{border-left-color:#d99a1a;background:var(--edit)}
.ctx{color:var(--muted);font-size:.9rem;margin:0}
.sentence{font-size:1.1rem;margin:.35rem 0;font-weight:600}
.where{color:var(--muted);font-size:.85rem;margin:.25rem 0 .5rem}
.buttons{display:flex;gap:.5rem}
button{font:inherit;min-height:44px;padding:.4rem 1rem;border-radius:8px;border:1px solid var(--accent);background:transparent;color:var(--text);cursor:pointer}
button[aria-pressed=true]{background:var(--accent);color:var(--bg);font-weight:600}
button:disabled{opacity:.45;cursor:default}
button:focus-visible,textarea:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
textarea{width:100%;min-height:5rem;margin-top:.5rem;font:inherit;padding:.5rem;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--text)}
.change label,.answer label{display:block;margin-top:.5rem;font-size:.9rem;color:var(--muted)}
.bar{position:fixed;left:0;right:0;bottom:0;background:var(--card);border-top:2px solid var(--accent);padding:.6rem 1rem;z-index:2}
.bar>div{max-width:46rem;margin:0 auto;display:flex;flex-wrap:wrap;gap:.5rem 1rem;align-items:center}
#count{font-weight:700;margin:0;flex:1 1 14rem}
#message{margin:.25rem auto 0;max-width:46rem}
#out{max-width:46rem;margin:.4rem auto 0;display:block;min-height:3.5rem}
#out[hidden]{display:none}
#dropped{background:var(--edit);padding:.5rem .75rem;border-radius:8px}
@media (max-width:30rem){.buttons button{flex:1}}
`;

/** The sheet, and the rows on it. The tests pass their own list, wording and questions file. */
export function buildSheet(
  list = readFileSync("docs/WORDS-TO-APPROVE.md", "utf8"),
  wording = readFileSync("docs/WORDING.md", "utf8"),
  caseStudy = existsSync("private/CASE-STUDY-SITE.md") ? readFileSync("private/CASE-STUDY-SITE.md", "utf8") : "",
): { html: string; rows: Row[]; questions: Question[] } {
  const rows = place(list, wording);
  const questions = questionsOf(caseStudy);
  const words = rows.reduce((sum, row) => sum + row.text.split(/\s+/).length, 0);
  const groups = ORDER.filter((group) => rows.some((row) => row.group === group));
  const item = (row: Row) => `<li class="row" data-row="${row.n}" data-group="${escapeHtml(row.group)}">
${row.before ? `<p class="ctx">${escapeHtml(row.before)}</p>` : ""}<p class="sentence">${escapeHtml(row.text)}</p>
${row.after ? `<p class="ctx">${escapeHtml(row.after)}</p>` : ""}<p class="where">No. ${row.n}. Shows on ${escapeHtml(row.where)}. Added in ${escapeHtml(row.round)}.</p>
<div class="buttons"><button type="button" data-act="a" aria-pressed="false">Approve</button><button type="button" data-act="c" aria-pressed="false">Change</button></div>
<div class="change" hidden><label>Your own words for No. ${row.n}<textarea rows="3"></textarea></label></div>
</li>`;
  const section = (group: string) => {
    const mine = rows.filter((row) => row.group === group);
    return `<section class="group"><div class="head"><h2>${escapeHtml(group)} (${mine.length})</h2><button type="button" data-all="${escapeHtml(group)}">Approve all ${mine.length} on this page</button></div>
<ol>
${mine.map(item).join("\n")}
</ol></section>`;
  };
  const question = (q: Question) => `<li class="row" data-question="${q.n}">
<p class="sentence">${escapeHtml(q.text)}</p>
${q.changes ? `<p class="ctx">Changes: ${escapeHtml(q.changes)}</p>` : ""}<div class="answer"><label>Your answer to Q${q.n}<textarea rows="2"></textarea></label></div>
</li>`;
  const asking = questions.length
    ? `<section class="group"><div class="head"><h2>Questions (${questions.length})</h2></div>
<p class="ctx">Only you know these. Short answers are enough. They go into the line you copy as Q1, Q2 and so on.</p>
<ol>
${questions.map(question).join("\n")}
</ol></section>`
    : "";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Approve the words of Pipefinch</title><style>${STYLE}</style></head>
<body>
<header><h1>Approve the words of Pipefinch</h1>
<p>${rows.length ? `${rows.length} sentences, ${minutes(words)} to read. Each stands where a visitor meets it, with the sentence before and after it in grey when the records have one. Press Approve, or Change and write your own words. Your ticks stay in this browser, so you can stop and come back.` : "No sentence is waiting for approval."}</p>
<noscript><p>This sheet needs JavaScript to tick.</p></noscript>
<p id="dropped" role="status" hidden></p></header>
<main>
${groups.map(section).join("\n")}
${asking}
</main>
<div class="bar"><div><p id="count">${rows.length} left</p><button type="button" id="copy" disabled>Copy for the reviewer</button><button type="button" id="reset">Start over</button></div>
<p id="message" role="status"></p><textarea id="out" readonly hidden aria-label="The line for the reviewer"></textarea></div>
<script>
${readFileSync("scripts/approve-sheet-client.js", "utf8")}
</script>
</body></html>
`;
  return { html, rows, questions };
}

if (process.argv[1]?.endsWith("approve-sheet.ts")) {
  const sheet = buildSheet();
  mkdirSync("private", { recursive: true });
  writeFileSync("private/approve.html", sheet.html);
  console.log(`private/approve.html written: ${sheet.rows.length} sentences in ${new Set(sheet.rows.map((r) => r.group)).size} groups, ${sheet.questions.length} questions`);
}
