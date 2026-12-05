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
import { boardExportRows, boardRows, countByStatus, filterBoard, setMark, sortBoard } from "@/lib/workspace/board";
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
const withList = () => save(emptyWorkspace(), input.description);
const keys = (workspace: Workspace) => boardRows(workspace).map((row) => row.key);
const [first, second, third] = ranking.ranked.map((r) => leadKey(r.lead));
const markOf = (workspace: Workspace, key: string) => boardRows(workspace).find((row) => row.key === key)!.mark;

describe("the leads on the board", () => {
  it("are those of the saved lists, each to contact at the start, in the list's order", () => {
    const rows = boardRows(withList());
    expect(rows.map((r) => r.key)).toEqual(ranking.ranked.map((r) => leadKey(r.lead)));
    expect(rows.map((r) => r.item)).toEqual(ranking.ranked);
    for (const row of rows) expect(row.mark).toEqual({ status: "to_contact" });
    expect(boardRows(emptyWorkspace())).toEqual([]);
  });

  it("stand once, even when two lists hold them: the newest list first", () => {
    const two = save(save(emptyWorkspace(), input.description, ranking.ranked.slice(0, 3)), "Another invented business.", ranking.ranked.slice(1, 4));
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

  it("keeps nothing for a lead that is back at the start", () => {
    const set = setMark(withList(), first, { status: "not_now", nextStep: "", note: "" });
    expect(Object.keys(set.board)).toEqual([first]);
    expect(setMark(set, first, { status: "to_contact", nextStep: "", note: "   " }).board).toEqual({});
  });

  it("changes nothing for a lead that is in no saved list, or when nothing is different", () => {
    const ws = withList();
    expect(setMark(ws, "Nobody Invented|No Such Company", { status: "emailed", nextStep: "", note: "" })).toBe(ws);
    expect(setMark(ws, first, { status: "to_contact", nextStep: "", note: "" })).toBe(ws);
    const set = setMark(ws, first, { status: "emailed", nextStep: "", note: "" });
    expect(setMark(set, first, { status: "emailed", nextStep: "", note: "" })).toBe(set);
  });

  it("drops a damaged entry from the storage, and keeps the rest", () => {
    const set = setMark(setMark(withList(), first, { status: "emailed", nextStep: "", note: "" }), second, { status: "replied", nextStep: "", note: "" });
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
    expect(at(lines[0], "Pipefinch fit")).toBe(rows[0].item.fit);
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
  const marked = () => setMark(withList(), first, { status: "emailed", nextStep: "", note: "Invented note." });

  it("goes with 'Delete everything'", () => {
    const { store, kept } = memory();
    writeWorkspace(store, marked());
    expect(deleteEverything(store)).toBe(true);
    expect(kept.size).toBe(0);
    expect(boardRows(readWorkspace(store))).toEqual([]);
  });

  it("takes a lead off the board when its list is deleted, and keeps one that another list holds", () => {
    const other = "Another invented business.";
    let ws = save(marked(), other, ranking.ranked.slice(1, 3));
    ws = setMark(ws, second, { status: "replied", nextStep: "", note: "" });
    const after = deleteProfile(ws, id);
    expect(keys(after)).toEqual([second, third]);
    expect(after.board).toEqual({ [second]: { status: "replied" } });
  });

  it("forgets a lead that a new ranking of its list no longer holds", () => {
    const after = save(marked(), input.description, ranking.ranked.slice(1));
    expect(keys(after)).not.toContain(first);
    expect(after.board).toEqual({});
    // And coming back later, it starts again.
    expect(markOf(save(after, input.description), first)).toEqual({ status: "to_contact" });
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
    for (const sentence of [UI.navOutreach, UI.outreachTitle, UI.outreachNote, UI.boardName, UI.boardEmpty, UI.boardPanel, UI.boardNext, UI.boardNote, UI.boardNoDate]) expect(approved(sentence), sentence).toBe(true);
    for (const header of BOARD_HEADERS) expect(approved(`"${header}"`), header).toBe(true);
  });

  // PF-28: deleting takes the board's marks with it, and both questions say so.
  it("are named in the two questions before something is deleted, both approved again", () => {
    expect(UI.eraseAsk).toBe("This deletes every saved profile, list, draft, outreach status, date and note, the log and the webhook address from this browser. It cannot be undone.");
    expect(UI.deleteProfileAsk).toBe("Delete this profile with its list, drafts and outreach notes?");
    for (const sentence of [UI.eraseAsk, UI.deleteProfileAsk]) expect(approved(sentence), sentence).toBe(true);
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
