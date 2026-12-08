import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PLANS } from "@/app/plans/text";
import { PRIVACY } from "@/app/privacy/text";
import { UI } from "@/app/wording";
import { BOARD_HEADERS, EXPORT_HEADERS, EXPORT_TARGETS, exportBoardCsv } from "@/lib/csv/export";
import { parseCsv } from "@/lib/csv/parse";
import { DEMO_ICP } from "@/lib/demo/icp";
import { DEMO_LEADS } from "@/lib/demo/leads";
import { rankLeads } from "@/lib/ranking/rank";
import { addToBoard, boardExportRows, boardRows, countByStatus, filterBoard, leadsOfLists, onBoardCount, rememberDraftKind, repliesByDraft, setMark, sortBoard } from "@/lib/workspace/board";
import {
  BOARD_STATUSES,
  deleteEverything,
  deleteProfile,
  emptyWorkspace,
  leadKey,
  MAX_NOTE,
  MAX_PROFILES,
  parseWorkspace,
  profileIdOf,
  readWorkspace,
  saveRanking,
  writeWorkspace,
  type KeyStore,
  type Workspace,
} from "@/lib/workspace/store";

// The outreach board over the saved lists (PF-26). Every person here is invented.

function memory() {
  const kept = new Map<string, string>();
  const store: KeyStore = {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => void kept.set(key, value),
    removeItem: (key) => void kept.delete(key),
    key: (index) => [...kept.keys()][index] ?? null,
    get length() {
      return kept.size;
    },
  };
  return { store, kept };
}

const now = new Date("2026-12-05T08:00:00Z");
const ranking = rankLeads(DEMO_LEADS, DEMO_ICP);
const input = { icp: DEMO_ICP, description: "We sell an invented till app to invented cafés.", source: "demo" as const, ...ranking };
const id = profileIdOf(input.icp, input.description);
const save = (workspace: Workspace, description: string, ranked = ranking.ranked) => saveRanking(workspace, { ...input, description, ranked }, now);
const everyLead = ranking.ranked.map((r) => r.lead);
// PF-35: a saved list no longer puts its leads on the board; they get there through "Add to outreach". These tests start from a board
// that holds all of the list's leads, as it used to once a list was saved.
const withList = () => addToBoard(save(emptyWorkspace(), input.description), everyLead);
const keys = (workspace: Workspace) => boardRows(workspace).map((row) => row.key);
const [first, second, third] = ranking.ranked.map((r) => leadKey(r.lead));
const markOf = (workspace: Workspace, key: string) => boardRows(workspace).find((row) => row.key === key)!.mark;

describe("the leads on the board", () => {
  it("are only those put on it, each to contact at the start, in the list's order", () => {
    const saved = save(emptyWorkspace(), input.description);
    // PF-35: saving a list puts no lead on the board (it used to put them all).
    expect(boardRows(saved)).toEqual([]);
    const rows = boardRows(addToBoard(saved, everyLead));
    expect(rows.map((r) => r.key)).toEqual(ranking.ranked.map((r) => leadKey(r.lead)));
    expect(rows.map((r) => r.item)).toEqual(ranking.ranked);
    for (const row of rows) expect(row.mark).toEqual({ status: "to_contact" });
    expect(boardRows(emptyWorkspace())).toEqual([]);
  });

  it("put only the leads named on the board, leave the others off, and keep a lead's marks when it is added again", () => {
    const saved = save(emptyWorkspace(), input.description);
    const one = addToBoard(saved, [ranking.ranked[1].lead]);
    expect(keys(one)).toEqual([second]);
    const marked = setMark(one, second, { status: "emailed", nextStep: "2026-12-12", note: "Asked for a call." });
    expect(addToBoard(marked, [ranking.ranked[1].lead])).toBe(marked);
    expect(markOf(addToBoard(marked, [ranking.ranked[0].lead]), second)).toEqual({ status: "emailed", nextStep: "2026-12-12", note: "Asked for a call." });
    expect(onBoardCount(marked, everyLead)).toBe(1);
  });

  it("cannot put a lead on the board that no saved list holds", () => {
    const saved = save(emptyWorkspace(), input.description, ranking.ranked.slice(0, 3));
    expect(addToBoard(saved, [ranking.ranked[5].lead])).toBe(saved);
    expect(addToBoard(emptyWorkspace(), everyLead)).toEqual(emptyWorkspace());
  });

  it("stand once, even when two lists hold them: the newest list first", () => {
    const two = addToBoard(save(save(emptyWorkspace(), input.description, ranking.ranked.slice(0, 3)), "Another invented business.", ranking.ranked.slice(1, 4)), everyLead);
    expect(keys(two)).toEqual([second, third, leadKey(ranking.ranked[3].lead), first]);
  });
});

describe("status, next step date and note", () => {
  it("has the four statuses, 'To contact' first", () => {
    expect([...BOARD_STATUSES]).toEqual(["to_contact", "emailed", "replied", "not_now"]);
  });

  it("keeps what is set, and comes back from the browser's storage as it went in", () => {
    const set = setMark(withList(), second, { status: "emailed", nextStep: "2026-12-12", note: "  Asked for a call.  " });
    expect(markOf(set, second)).toEqual({ status: "emailed", nextStep: "2026-12-12", note: "Asked for a call." });
    expect(markOf(set, first)).toEqual({ status: "to_contact" });
    const { store } = memory();
    expect(writeWorkspace(store, set)).toBe(true);
    expect(markOf(readWorkspace(store), second)).toEqual(markOf(set, second));
  });

  it(`cuts a note at ${MAX_NOTE} characters and takes no date it cannot read`, () => {
    expect(MAX_NOTE).toBe(200);
    const set = setMark(withList(), first, { status: "replied", nextStep: "next week", note: "x".repeat(300) });
    expect(markOf(set, first)).toEqual({ status: "replied", note: "x".repeat(200) });
    expect(markOf(setMark(withList(), first, { status: "replied", nextStep: "2026-02-30", note: "" }), first)).toEqual({ status: "replied" });
  });

  it("keeps the lead on the board when it is back at the start", () => {
    const set = setMark(withList(), first, { status: "not_now", nextStep: "", note: "" });
    expect(Object.keys(set.board)).toContain(first);
    // PF-35: the entry stays (it used to go), because having one is what puts a lead on the board.
    expect(setMark(set, first, { status: "to_contact", nextStep: "", note: "   " }).board[first]).toEqual({ status: "to_contact" });
  });

  it("changes nothing for a lead that is in no saved list, or when nothing is different", () => {
    const ws = withList();
    expect(setMark(ws, "Nobody Invented|No Such Company", { status: "emailed", nextStep: "", note: "" })).toBe(ws);
    expect(setMark(ws, first, { status: "to_contact", nextStep: "", note: "" })).toBe(ws);
    const set = setMark(ws, first, { status: "emailed", nextStep: "", note: "" });
    expect(setMark(set, first, { status: "emailed", nextStep: "", note: "" })).toBe(set);
  });

  it("drops a damaged entry from the storage, and keeps the rest", () => {
    const two = addToBoard(save(emptyWorkspace(), input.description), [ranking.ranked[0].lead, ranking.ranked[1].lead]);
    const set = setMark(setMark(two, first, { status: "emailed", nextStep: "", note: "" }), second, { status: "replied", nextStep: "", note: "" });
    const damaged = JSON.parse(JSON.stringify(set));
    damaged.board[first].status = "invented";
    damaged.board[second].accessCode = "invented-secret";
    const read = parseWorkspace(JSON.stringify(damaged));
    expect(read.board).toEqual({ [second]: { status: "replied" } });
    expect(read.profiles).toHaveLength(1);
  });

  it("reads a workspace saved before there was a board", () => {
    const old = JSON.parse(JSON.stringify(withList()));
    delete old.board;
    expect(parseWorkspace(JSON.stringify(old)).board).toEqual({});
    expect(parseWorkspace(JSON.stringify(old)).profiles).toHaveLength(1);
  });
});

describe("order, filter and counts", () => {
  const set = setMark(setMark(setMark(withList(), third, { status: "emailed", nextStep: "2026-12-08", note: "" }), first, { status: "emailed", nextStep: "2026-12-20", note: "" }), second, {
    status: "replied",
    nextStep: "",
    note: "",
  });
  const rows = boardRows(set);

  it("sorts by next step date, soonest first; leads without a date come last, in the list's order", () => {
    const sorted = sortBoard(rows).map((r) => r.key);
    expect(sorted).toEqual([third, first, second, ...keys(set).slice(3)]);
    expect(rows.map((r) => r.key), "the rows given are left as they were").toEqual(keys(set));
  });

  it("filters by status", () => {
    expect(filterBoard(rows, "emailed").map((r) => r.key)).toEqual([first, third]);
    expect(filterBoard(rows, "not_now")).toEqual([]);
    expect(filterBoard(rows, "")).toHaveLength(rows.length);
  });

  it("counts every status, the empty ones too", () => {
    expect(countByStatus(rows)).toEqual({ to_contact: rows.length - 3, emailed: 2, replied: 1, not_now: 0 });
  });
});

describe("export", () => {
  const labels = { to_contact: UI.statusToContact, emailed: UI.statusEmailed, replied: UI.statusReplied, not_now: UI.statusNotNow };
  const set = setMark(withList(), second, { status: "emailed", nextStep: "2026-12-12", note: '=HYPERLINK("http://example.com"), said "later"' });
  const rows = sortBoard(boardRows(set));

  it.each(EXPORT_TARGETS)("%s: the columns of the existing export, then status, date and note, in the board's order", (target) => {
    const { records } = parseCsv(exportBoardCsv(boardExportRows(rows, labels), target));
    const [head, ...lines] = records.map((r) => r.cells);
    expect(BOARD_HEADERS).toEqual(["Pipefinch status", "Pipefinch next step date", "Pipefinch note"]);
    expect(head).toEqual([...EXPORT_HEADERS[target], ...BOARD_HEADERS]);
    expect(lines).toHaveLength(rows.length);
    const at = (line: string[], header: string) => line[head.indexOf(header)];
    expect(at(lines[0], "Pipefinch full name") ?? at(lines[0], "Person - Name")).toBe(rows[0].item.lead.person.fullName);
    expect(at(lines[0], "Pipefinch fit")).toBe({ high: "Strong", medium: "Medium", low: "Low" }[rows[0].item.fit]); // PF-51: the words shown
    expect(at(lines[0], "Pipefinch status")).toBe("Emailed");
    expect(at(lines[0], "Pipefinch next step date")).toBe("2026-12-12");
    // A note that a spreadsheet would run as a formula is made harmless, like every other cell.
    expect(at(lines[0], "Pipefinch note")).toMatch(/^'=HYPERLINK/);
    expect(at(lines[1], "Pipefinch status")).toBe("To contact");
    expect(at(lines[1], "Pipefinch next step date")).toBe("");
    expect(at(lines[1], "Pipefinch note")).toBe("");
  });
});

describe("clearing", () => {
  // PF-35: only the first lead is on the board (a lead is on it only once added), where before every lead of the saved list was.
  const marked = () => setMark(addToBoard(save(emptyWorkspace(), input.description), [ranking.ranked[0].lead]), first, { status: "emailed", nextStep: "", note: "Invented note." });

  it("goes with 'Delete everything'", () => {
    const { store, kept } = memory();
    writeWorkspace(store, marked());
    expect(deleteEverything(store)).toBe(true);
    expect(kept.size).toBe(0);
    expect(boardRows(readWorkspace(store))).toEqual([]);
  });

  it("takes a lead off the board when its list is deleted, and keeps one that another list holds", () => {
    const other = "Another invented business.";
    let ws = addToBoard(save(marked(), other, ranking.ranked.slice(1, 3)), [ranking.ranked[1].lead]);
    ws = setMark(ws, second, { status: "replied", nextStep: "", note: "" });
    const after = deleteProfile(ws, id);
    // PF-35: [second] (was [second, third]): the third lead of the other list was never put on the board.
    expect(keys(after)).toEqual([second]);
    expect(after.board).toEqual({ [second]: { status: "replied" } });
  });

  it("forgets a lead that a new ranking of its list no longer holds", () => {
    const after = save(marked(), input.description, ranking.ranked.slice(1));
    expect(keys(after)).not.toContain(first);
    expect(after.board).toEqual({});
    // PF-35: and coming back later, it is not on the board until it is added again (it used to start again at "to contact").
    expect(keys(save(after, input.description))).not.toContain(first);
  });

  it("forgets the leads of a list pushed out by newer ones", () => {
    let ws = marked();
    for (let n = 0; n < MAX_PROFILES; n++) ws = save(ws, `Invented business number ${n}.`, ranking.ranked.slice(1, 2));
    expect(ws.board).toEqual({});
  });
});

describe("the words of the board", () => {
  const list = readFileSync("docs/WORDING.md", "utf8").split("\n");
  const approved = (sentence: string) => list.some((row) => row.startsWith("| APPROVED (2026-12-05)") && row.includes(sentence));

  it("say that Pipefinch never sends emails", () => {
    expect(UI.outreachNote).toBe("Pipefinch never sends emails. You send them yourself, from your own email.");
  });

  it("are listed as approved, with the new column names", () => {
    for (const sentence of [UI.navOutreach, UI.outreachTitle, UI.outreachNote, UI.boardName, UI.boardPanel, UI.boardNext, UI.boardNote, UI.boardNoDate]) expect(approved(sentence), sentence).toBe(true);
    // PF-35: boardEmpty is new wording (the board no longer fills itself). It was a DRAFT; PF-36 Part A1: the reviewer approved it on 2026-12-06.
    expect(list.some((row) => row.startsWith("| APPROVED (2026-12-06, the reviewer; PF-35") && row.includes(UI.boardEmpty))).toBe(true);
    for (const header of BOARD_HEADERS) expect(approved(`"${header}"`), header).toBe(true);
  });

  // PF-28: deleting takes the board's marks with it, and both questions say so.
  it("are named in the two questions before something is deleted (the first one reworded in PF-37, approved by the owner on 2026-12-07)", () => {
    expect(UI.eraseAsk).toBe("This deletes every saved profile, list, draft, outreach status, date and note, the log, the webhook address and your sign-off name from this browser. It cannot be undone.");
    expect(UI.deleteProfileAsk).toBe("Delete this profile with its list, drafts and outreach notes?");
    expect(approved(UI.deleteProfileAsk), UI.deleteProfileAsk).toBe(true);
    // PF-37: the first question now also names the sign-off name. It was a DRAFT; PF-40 part A2: the owner approved it on 2026-12-07 (docs/WORDING.md).
    expect(list.some((row) => row.includes("APPROVED (2026-12-07, the owner; was DRAFT, PF-37") && row.includes(UI.eraseAsk))).toBe(true);
  });

  it("add one sentence to the privacy page and one line to the free plan, both approved", () => {
    const kept = PRIVACY.sections.find((s) => s.heading === "What is kept")!;
    const sentence = kept.lines.find((line) => line.includes("outreach board"))!;
    expect(sentence).toContain("stay in this browser and are never sent");
    expect(approved(sentence!)).toBe(true);
    expect(PLANS.plans[0].items).toContain("An outreach board in your browser");
    expect(approved("An outreach board in your browser")).toBe(true);
  });
});

describe("the board sends nothing", () => {
  it("has no code that could", () => {
    const files = ["lib/workspace/board.ts", ...readdirSync("app/outreach").map((f) => join("app/outreach", f))];
    for (const file of files) expect(readFileSync(file, "utf8"), file).not.toMatch(/\bfetch\s*\(|\bpost\b|sendBeacon|XMLHttpRequest|sendToWebhook|\/api\//);
  });
});

describe("putting the leads of selected saved lists on the board (PF-36)", () => {
  const other = save(save(emptyWorkspace(), input.description), "A second invented description.", ranking.ranked.slice(0, 3));
  const otherId = profileIdOf(input.icp, "A second invented description.");

  it("takes the leads of the lists named, each once, in the order of the lists", () => {
    expect(leadsOfLists(other, [id]).map(leadKey)).toEqual(ranking.ranked.map((r) => leadKey(r.lead)));
    expect(leadsOfLists(other, [otherId, id]).map(leadKey)).toEqual([...ranking.ranked.slice(0, 3), ...ranking.ranked.slice(3)].map((r) => leadKey(r.lead)));
    expect(leadsOfLists(other, [otherId]).map(leadKey)).toEqual([first, second, third]);
  });

  it("takes nothing for no list, and for a list that is not saved", () => {
    expect(leadsOfLists(other, [])).toEqual([]);
    expect(leadsOfLists(other, ["no-such-list"])).toEqual([]);
  });

  it("puts exactly those leads on the board at the start, and no others", () => {
    const added = addToBoard(other, leadsOfLists(other, [otherId]));
    expect(keys(added)).toEqual([first, second, third]);
    expect(markOf(added, first)).toEqual({ status: "to_contact" });
  });
});

describe("replies by the kind of draft (PF-36)", () => {
  const [a, b, c, d, e, f] = ranking.ranked.map((r) => leadKey(r.lead));
  const mark = (workspace: Workspace, key: string, status: (typeof BOARD_STATUSES)[number]) => setMark(workspace, key, { status, nextStep: "", note: "" });

  // Six leads on the board, worked by hand:
  //   a  replied   AI draft          b  emailed   prepared draft (counts as AI)   c  not now  template
  //   d  replied   template          e  to contact AI draft (not emailed)          f  emailed  no kind remembered
  function worked(): Workspace {
    let ws = addToBoard(save(emptyWorkspace(), input.description), everyLead);
    for (const [key, status] of [[a, "replied"], [b, "emailed"], [c, "not_now"], [d, "replied"], [f, "emailed"]] as const) ws = mark(ws, key, status);
    for (const [key, kind] of [[a, "ai"], [b, "prepared"], [c, "template"], [d, "template"], [e, "ai"]] as const) ws = rememberDraftKind(ws, key, kind);
    return ws;
  }

  it("counts as emailed the leads at emailed, replied and not now, and as replied those at replied", () => {
    // emailed: a, b, c, d, f = 5. replied: a, d = 2. e is still to contact.
    const r = repliesByDraft(boardRows(worked()));
    expect([r.emailed, r.replied]).toEqual([5, 2]);
  });

  it("counts a prepared draft as an AI draft, and leaves a lead of no known kind out of both groups", () => {
    // AI drafts (ai or prepared) among the emailed: a (replied), b (not replied) = 2 emailed, 1 replied. e is not emailed.
    // Templates among the emailed: c (not now), d (replied) = 2 emailed, 1 replied. f has no kind: only in the totals.
    const r = repliesByDraft(boardRows(worked()));
    expect(r.ai).toEqual({ emailed: 2, replied: 1 });
    expect(r.template).toEqual({ emailed: 2, replied: 1 });
    expect(r.ai.emailed + r.template.emailed).toBe(r.emailed - 1);
  });

  it("is all zeros for a board where nothing was emailed", () => {
    const fresh = withList();
    expect(repliesByDraft(boardRows(fresh))).toEqual({ emailed: 0, replied: 0, ai: { emailed: 0, replied: 0 }, template: { emailed: 0, replied: 0 } });
  });

  it("is the sentence the board shows, with those six numbers", () => {
    const r = repliesByDraft(boardRows(worked()));
    const line = UI.repliesLine.replace("{replied}", String(r.replied)).replace("{emailed}", String(r.emailed)).replace("{aiReplied}", String(r.ai.replied)).replace("{aiEmailed}", String(r.ai.emailed)).replace("{templateReplied}", String(r.template.replied)).replace("{templateEmailed}", String(r.template.emailed));
    expect(line).toBe("Replied: 2 of 5 emailed. AI drafts: 1 of 2. Templates: 1 of 2.");
  });

  it("remembers the kind of the draft copied last, and only for a lead on the board", () => {
    let ws = withList();
    ws = rememberDraftKind(ws, a, "ai");
    expect(markOf(ws, a).draftKind).toBe("ai");
    ws = rememberDraftKind(ws, a, "template");
    expect(markOf(ws, a).draftKind).toBe("template"); // the last one copied
    expect(rememberDraftKind(ws, a, "template")).toBe(ws); // nothing new: the same workspace
    const notOnBoard = save(emptyWorkspace(), input.description); // a saved list puts nothing on the board
    expect(rememberDraftKind(notOnBoard, a, "ai")).toBe(notOnBoard);
    expect(rememberDraftKind(ws, "nobody|nowhere", "ai")).toBe(ws);
  });

  it("is kept when the status, date or note change, and in the stored workspace", () => {
    let ws = rememberDraftKind(withList(), a, "prepared");
    ws = setMark(ws, a, { status: "emailed", nextStep: "2026-12-10", note: "Sent on Monday." });
    expect(markOf(ws, a)).toEqual({ status: "emailed", nextStep: "2026-12-10", note: "Sent on Monday.", draftKind: "prepared" });
    const { store } = memory();
    expect(writeWorkspace(store, ws)).toBe(true);
    expect(markOf(readWorkspace(store), a).draftKind).toBe("prepared");
  });

  it("forgets a kind it does not know without losing the lead from the board", () => {
    const ws = rememberDraftKind(withList(), a, "ai");
    const stored = JSON.parse(JSON.stringify(ws)) as { board: Record<string, { draftKind?: string }> };
    stored.board[a].draftKind = "carrier pigeon";
    const read = parseWorkspace(JSON.stringify(stored));
    expect(markOf(read, a)).toEqual({ status: "to_contact" });
    expect(keys(read)).toContain(a);
  });

  it("is not in the board's download", () => {
    const ws = rememberDraftKind(withList(), a, "ai");
    const csv = exportBoardCsv(boardExportRows(boardRows(ws), { to_contact: "To contact", emailed: "Emailed", replied: "Replied", not_now: "Not now" }), "hubspot");
    expect(csv).not.toMatch(/draftKind|carrier|"ai"|prepared/);
  });
});
