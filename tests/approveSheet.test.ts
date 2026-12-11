import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildSheet, groupOf, listRows, place, questionsOf } from "../scripts/approve-sheet";

// PF-70: the approval sheet. One HTML file, private/approve.html, shows every DRAFT sentence of docs/WORDS-TO-APPROVE.md where it shows, for
// the owner to approve or change. What the page does in a browser is scripts/approve-sheet-client.js, loaded here as it is.

const listNow = readFileSync("docs/WORDS-TO-APPROVE.md", "utf8");
const wordingNow = readFileSync("docs/WORDING.md", "utf8");

// PF-71: the reviewer approved every sentence for the owner, so the list has no DRAFT row left. The sheet is tested on the list as it was
// before: the table "Approved by the reviewer for you on 9 December 2026" becomes the table "On the site" again, and the rows of
// docs/WORDING.md that say "was DRAFT" are DRAFT again. The list as it is now must give an empty sheet.
const APPROVED_ROWS = /^## Approved by the reviewer for you on 9 December 2026 \(PF-71\)[\s\S]*?\n(\| Words[\s\S]*?)(?=\n## |(?![\s\S]))/m;
const approvedTable = APPROVED_ROWS.exec(listNow)?.[1] ?? "";
const list = `## On the site\n\n${approvedTable}\n\n## Not on the site\n`;
const wording = wordingNow.replace(/APPROVED \(2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, (PF-\d+)\)/g, "DRAFT ($1)");

type State = Record<string, { s: "a" | "c"; t?: string }>;
const client = new Function(`${readFileSync("scripts/approve-sheet-client.js", "utf8")}\nreturn { copyText, restore, restoreAnswers, hash, ranges };`)() as {
  copyText: (state: State, answers?: Record<string, string>) => { text: string; missing: number[] };
  restore: (saved: unknown, rows: { n: number; h: string }[]) => { state: State; dropped: number };
  restoreAnswers: (saved: unknown, questions: { n: number; h: string }[]) => Record<string, string>;
  hash: (text: string) => string;
  ranges: (numbers: number[]) => string;
};

const listedRows = listRows(list);
const sheet = buildSheet(list, wording, "");

describe("the list as it is now", () => {
  // PF-73: until this round nothing waited (PF-71), and this test said so. New words wait now; the empty sheet is still tested below
  // ("says so when nothing waits").
  it("puts every sentence that waits on the sheet, and counts them", () => {
    const now = buildSheet(listNow, wordingNow, "");
    expect(now.rows.map((r) => r.text).sort()).toEqual(listRows(listNow).map((r) => r.text).sort());
    expect(now.html).toContain(`<p id="count">${now.rows.length} left</p>`);
  });

  it("keeps the eleven rows of PF-71 to rebuild the sheet from", () => {
    expect(listRows(list)).toHaveLength(11);
    expect(wording).toContain("DRAFT (PF-68)");
    // Nothing from before PF-71's approvals has become DRAFT again.
    const waiting = [...wordingNow.matchAll(/^\| DRAFT \(PF-(\d+)\)/gm)].map(([, round]) => Number(round));
    expect(waiting.filter((round) => round <= 71)).toEqual([]);
  });
});

describe("the rows", () => {
  it("has every DRAFT row of the list exactly once", () => {
    expect(listedRows.length).toBeGreaterThan(0);
    expect(sheet.rows.map((r) => r.text).sort()).toEqual([...new Set(listedRows.map((r) => r.text))].sort());
    for (const row of sheet.rows) expect(sheet.html.split(`data-row="${row.n}"`).length - 1, `row ${row.n}`).toBe(1);
  });

  it("numbers the rows from 1 in the order they stand on the sheet", () => {
    expect(sheet.rows.map((r) => r.n)).toEqual(sheet.rows.map((_, i) => i + 1));
    const html = sheet.html;
    const positions = sheet.rows.map((r) => html.indexOf(`data-row="${r.n}"`));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it("holds no sentence that docs/WORDING.md has approved or replaced", () => {
    const settled = wording
      .split("\n")
      .filter((line) => /^\|\s*(\*\*)?(APPROVED|REPLACED)/.test(line))
      .map((line) => line.split("|")[3]?.trim());
    const drafts = wording
      .split("\n")
      .filter((line) => /^\|\s*DRAFT/.test(line))
      .map((line) => line.split("|")[3]?.trim());
    for (const row of sheet.rows) expect(settled.includes(row.text) && !drafts.includes(row.text), row.text).toBe(false);
  });

  it("leaves out a row that is approved in the records, and keeps the DRAFT one", () => {
    const miniList = "## On the site\n\n| Words | Where it shows | Added by |\n| - | - | - |\n| Open it | the home page | PF-1 |\n| Close it | the home page | PF-1 |\n";
    const miniWording =
      "| Status | Where | Sentence |\n| - | - | - |\n| DRAFT (PF-1) | the home page | Open it |\n| APPROVED (2026-12-09, the owner) | the home page | Close it |\n";
    expect(place(miniList, miniWording).map((r) => r.text)).toEqual(["Open it"]);
  });

  it("shows the sentence before and after in grey, from the same page, and none from another", () => {
    const miniList = "## On the site\n\n| Words | Where it shows | Added by |\n| - | - | - |\n| Two | a lead's panel | PF-1 |\n";
    const miniWording =
      "| Status | Where | Sentence |\n| - | - | - |\n| APPROVED (x) | a lead's panel | One |\n| REPLACED | a lead's panel | Old two |\n| DRAFT (PF-1) | a lead's panel | Two |\n| APPROVED (x) | the privacy page | Three |\n";
    const [row] = place(miniList, miniWording);
    expect(row.before).toBe("One");
    expect(row.after).toBe("");
    expect(buildSheet(miniList, miniWording, "").html).toContain('<p class="ctx">One</p>');
  });

  it("puts every row in a group, and says where it shows and which round added it", () => {
    for (const row of sheet.rows) {
      expect(row.group, row.text).not.toBe("");
      expect(row.where, row.text).not.toBe("");
      expect(row.round, row.text).toMatch(/^PF-\d+$/);
    }
    expect(groupOf("a lead's panel, \"Why this fit\"")).toBe("The Leads page and a lead's panel");
    expect(groupOf("the home page, on the picture")).toBe("The home page");
    expect(groupOf("Privacy page, under \"What is kept\"")).toBe("The privacy page");
    expect(groupOf("Find leads, under the description box")).toBe("Find leads");
  });

  it("puts the screen-reader rows in their own group", () => {
    const miniList = "## On the site\n\n| Words | Where | Added by |\n| - | - | - |\n\n## Heard only by a screen reader\n\n| Words | Where | Added by |\n| - | - | - |\n| Skip to the list | the first link | PF-9 |\n\n## Not on the site\n\n| Words | Where | Added by |\n| - | - | - |\n| Never | nowhere | PF-9 |\n";
    const rows = place(miniList, "");
    expect(rows.map((r) => [r.text, r.group])).toEqual([["Skip to the list", "Read by a screen reader"]]);
  });
});

describe("the page", () => {
  it("is one file that asks for nothing outside itself", () => {
    const html = buildSheet(list, wording, "1. **A question?** yes / no.\n").html;
    expect(html).not.toMatch(/https?:\/\//);
    expect(html).not.toMatch(/<link\b|<img\b|<iframe\b|\ssrc=|@import|url\(/i);
    expect(html).not.toMatch(/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
    expect(html.match(/<script/g)).toHaveLength(1);
  });

  it("works light and dark, with a bar that stays and the three buttons", () => {
    expect(sheet.html).toContain("color-scheme:light dark");
    expect(sheet.html).toContain("prefers-color-scheme:dark");
    expect(sheet.html).toContain(".bar{position:fixed");
    expect(sheet.html).toContain('id="copy"');
    expect(sheet.html).toContain("Copy for the reviewer");
    expect(sheet.html).toContain(">Start over<");
    expect(sheet.html).toContain('data-act="a"');
    expect(sheet.html).toContain('data-act="c"');
    expect(sheet.html).toMatch(/Approve all \d+ on this page/);
    expect(sheet.html).toContain(`<p id="count">${sheet.rows.length} left</p>`);
  });

  it("escapes the sentences", () => {
    const miniList = "## On the site\n\n| Words | Where | Added by |\n| - | - | - |\n| A <b>\"quoted\"</b> & more | the home page | PF-1 |\n";
    const html = buildSheet(miniList, "", "").html;
    expect(html).toContain("A &lt;b&gt;&quot;quoted&quot;&lt;/b&gt; &amp; more");
    expect(html).not.toContain("<b>");
  });

  it("says so when nothing waits", () => {
    const empty = buildSheet("## On the site\n\n| Words | Where | Added by |\n| - | - | - |\n", "", "");
    expect(empty.rows).toEqual([]);
    expect(empty.html).toContain("No sentence is waiting for approval.");
  });
});

describe("the questions", () => {
  const file = [
    "# Case study",
    "",
    "## Five questions",
    "",
    "1. **Did anyone outside try it?** yes / no.",
    "   *Changes:* the first sentence of point 1.",
    "2. **May \"I\" stand for you?** yes / no.",
    "   *Changes:* the rule sentence.",
    "",
    "THE CASE STUDY STARTS HERE",
    "",
    "1. **Not a question of the owner's.** body text",
  ].join("\n");

  it("reads the numbered questions above the marker only", () => {
    expect(questionsOf(file)).toEqual([
      { n: 1, text: "Did anyone outside try it? yes / no.", changes: "the first sentence of point 1." },
      { n: 2, text: 'May "I" stand for you? yes / no.', changes: "the rule sentence." },
    ]);
  });

  it("puts each in the sheet with an answer box, after the sentences", () => {
    const html = buildSheet(list, wording, file).html;
    expect(html).toContain('data-question="1"');
    expect(html).toContain('data-question="2"');
    expect(html).not.toContain('data-question="3"');
    expect(html.indexOf('data-question="1"')).toBeGreaterThan(html.lastIndexOf('data-row="'));
    expect(html).toContain("Your answer to Q1");
  });

  it("is left out when the file does not exist or has no block of questions", () => {
    expect(questionsOf("")).toEqual([]);
    expect(questionsOf("# Case study\n\n## What I would do next\n\n1. **Get feedback.** Ask five sellers.\n")).toEqual([]);
    expect(buildSheet(list, wording, "").html).not.toContain('data-question="');
  });

  // private/ is not in the repository, so this runs only on the owner's computer.
  it.skipIf(!existsSync("private/CASE-STUDY-SITE.md"))("finds no question left in the real file, when it is there", () => {
    // PF-71: the owner's questions were answered, so the file has none left.
    expect(questionsOf(readFileSync("private/CASE-STUDY-SITE.md", "utf8"))).toEqual([]);
  });
});

describe("the copied line", () => {
  it("names the ranges, the changes and the answers", () => {
    const state: State = {};
    for (let n = 1; n <= 40; n++) state[n] = { s: "a" };
    state[41] = { s: "c", t: "new words" };
    state[42] = { s: "a" };
    expect(client.copyText(state).text).toBe('PIPEFINCH approved: 1-40, 42. Change: 41 "new words".');
    expect(client.copyText(state, { 1: "no", 3: "yes, a friend" }).text).toBe('PIPEFINCH approved: 1-40, 42. Change: 41 "new words". Q1: no. Q3: yes, a friend.');
  });

  it("gives only the answers when nothing is ticked, and nothing when there is nothing", () => {
    expect(client.copyText({}, { 2: "yes." }).text).toBe("PIPEFINCH Q2: yes.");
    expect(client.copyText({}, {}).text).toBe("");
    expect(client.copyText({}, { 1: "   " }).text).toBe("");
  });

  it("refuses a change without words, and names it", () => {
    expect(client.copyText({ 3: { s: "c", t: "  " }, 1: { s: "a" } })).toEqual({ text: "", missing: [3] });
  });

  it("quotes the new words safely and joins runs of spaces", () => {
    expect(client.copyText({ 2: { s: "c", t: 'say "hi"\n  now' } }).text).toBe('PIPEFINCH Change: 2 "say \\"hi\\" now".');
  });

  it("writes ranges only for numbers that follow each other", () => {
    expect(client.ranges([1, 2, 3, 5, 7, 8])).toBe("1-3, 5, 7-8");
  });
});

describe("what the browser remembers", () => {
  const rows = [
    { n: 1, h: client.hash("One") },
    { n: 2, h: client.hash("Two") },
  ];

  it("keeps a tick for the same sentence and lets go of one for a changed sentence", () => {
    const saved = { 1: { s: "a", h: client.hash("One") }, 2: { s: "c", t: "mine", h: client.hash("Old two") } };
    expect(client.restore(saved, rows)).toEqual({ state: { 1: { s: "a" } }, dropped: 1 });
  });

  it("survives a saved value that is not an object", () => {
    expect(client.restore(null, rows)).toEqual({ state: {}, dropped: 0 });
    expect(client.restore([1], rows)).toEqual({ state: {}, dropped: 0 });
    expect(client.restore("x", rows)).toEqual({ state: {}, dropped: 0 });
  });

  it("keeps an answer for the same question only", () => {
    const questions = [{ n: 1, h: client.hash("Q one") }];
    expect(client.restoreAnswers({ 1: { t: "yes", h: client.hash("Q one") }, 2: { t: "x", h: "z" } }, questions)).toEqual({ 1: "yes" });
    expect(client.restoreAnswers({ 1: { t: "yes", h: client.hash("Q changed") } }, questions)).toEqual({});
  });
});

describe("the look", () => {
  it("keeps the line for the reviewer hidden until it is copied", () => {
    expect(sheet.html).toContain("#out[hidden]{display:none}");
    expect(sheet.html).toContain('id="out" readonly hidden');
  });

  it("says how long it takes to read, in words that are right for one", () => {
    expect(sheet.html).toMatch(/\d+ sentences, about (a minute|\d+ minutes) to read/);
  });
});
