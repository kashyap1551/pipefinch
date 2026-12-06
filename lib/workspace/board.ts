import { z } from "zod";
import type { ExportRow } from "../csv/export";
import type { Lead } from "../leads/types";
import type { RankedLead } from "../ranking/rank";
import { BOARD_STATUSES, leadKey, MAX_NOTE, type BoardMark, type BoardStatus, type Workspace } from "./store";

// The outreach board: the leads the user put on it ("Add to outreach"), each with a status, a next step date and a note. Since PF-35 a
// lead is on the board only when it has a mark here: saving a list no longer puts its leads on the board. Pure; safe to load in the
// browser. What is kept, and when a mark goes, is the workspace's business (store.ts). Nothing here sends anything.

export type BoardRow = { key: string; item: RankedLead; mark: BoardMark };

const START: BoardMark = { status: BOARD_STATUSES[0] };

/** The leads of the saved lists that are on the board, once each: where two lists hold a lead, as the newest has it. */
export function boardRows(workspace: Workspace): BoardRow[] {
  const rows = new Map<string, BoardRow>();
  for (const { id } of workspace.profiles) {
    for (const item of workspace.lists[id]?.ranked ?? []) {
      const key = leadKey(item.lead);
      const mark = workspace.board[key];
      if (mark && !rows.has(key)) rows.set(key, { key, item, mark });
    }
  }
  return [...rows.values()];
}

/** The keys of the leads that stand in some saved list. */
const savedKeys = (workspace: Workspace): Set<string> => new Set(Object.values(workspace.lists).flatMap((list) => list.ranked.map((r) => leadKey(r.lead))));

/**
 * Puts leads on the board at its start, where they are not yet. A lead no saved list holds cannot be on the board (its mark would go
 * at once), so it is left out. Gives the same workspace back when nothing was added.
 */
export function addToBoard(workspace: Workspace, leads: readonly Lead[]): Workspace {
  const held = savedKeys(workspace);
  const added = Object.fromEntries(leads.map(leadKey).filter((key) => held.has(key) && !workspace.board[key]).map((key) => [key, START]));
  return Object.keys(added).length === 0 ? workspace : { ...workspace, board: { ...workspace.board, ...added } };
}

/** The leads of the saved lists named, once each, in the order of the lists. (PF-36: the Saved lists page puts a selection on the board.) */
export function leadsOfLists(workspace: Workspace, ids: readonly string[]): Lead[] {
  const seen = new Set<string>();
  return ids.flatMap((id) => workspace.lists[id]?.ranked ?? []).flatMap(({ lead }) => (seen.has(leadKey(lead)) ? [] : (seen.add(leadKey(lead)), [lead])));
}

/** How many of these leads are on the board. */
export const onBoardCount = (workspace: Workspace, leads: readonly Lead[]): number => leads.filter((lead) => workspace.board[leadKey(lead)]).length;

/** What a lead's panel holds. An empty date and an empty note mean none. */
export type Change = { status: BoardStatus; nextStep: string; note: string };

const isDate = (text: string) => z.iso.date().safeParse(text).success;

/** Gives the same workspace back when nothing changed, or when no saved list holds the lead. */
export function setMark(workspace: Workspace, key: string, { status, nextStep, note }: Change): Workspace {
  const row = boardRows(workspace).find((r) => r.key === key);
  if (!row) return workspace;
  const text = note.trim().slice(0, MAX_NOTE).trim();
  const mark: BoardMark = { status, ...(isDate(nextStep) ? { nextStep } : {}), ...(text ? { note: text } : {}) };
  if (mark.status === row.mark.status && mark.nextStep === row.mark.nextStep && mark.note === row.mark.note) return workspace;
  // A lead back at the start keeps its entry: having one is what puts a lead on the board.
  return { ...workspace, board: { ...workspace.board, [key]: mark } };
}

/** Soonest next step first, so what is overdue is on top; no date last. Equals keep their order. */
export function sortBoard(rows: readonly BoardRow[]): BoardRow[] {
  return [...rows].sort(({ mark: a }, { mark: b }) => {
    if (!a.nextStep || !b.nextStep) return Number(!a.nextStep) - Number(!b.nextStep);
    return a.nextStep.localeCompare(b.nextStep);
  });
}

/** With "": every row. */
export const filterBoard = (rows: readonly BoardRow[], status: BoardStatus | ""): BoardRow[] => rows.filter((r) => !status || r.mark.status === status);

export const countByStatus = (rows: readonly BoardRow[]): Record<BoardStatus, number> =>
  Object.fromEntries(BOARD_STATUSES.map((status) => [status, filterBoard(rows, status).length])) as Record<BoardStatus, number>;

/** The rows as a download takes them, each status in the page's words. */
export const boardExportRows = (rows: readonly BoardRow[], names: Record<BoardStatus, string>): ExportRow[] =>
  rows.map(({ item, mark }) => ({ lead: item.lead, fit: item.fit, reasons: item.reasons, board: { ...mark, status: names[mark.status] } }));
