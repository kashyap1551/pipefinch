import { z } from "zod";
import type { ExportRow } from "../csv/export";
import type { RankedLead } from "../ranking/rank";
import { BOARD_STATUSES, leadKey, MAX_NOTE, type BoardMark, type BoardStatus, type Workspace } from "./store";

// The outreach board: the leads of the saved lists, each with a status, a next step date and a note. Pure; safe to load in the
// browser. What is kept, and when a mark goes, is the workspace's business (store.ts). Nothing here sends anything.

export type BoardRow = { key: string; item: RankedLead; mark: BoardMark };

const START: BoardMark = { status: BOARD_STATUSES[0] };

/** Every lead of every saved list, once: where two lists hold it, as the newest has it. */
export function boardRows(workspace: Workspace): BoardRow[] {
  const rows = new Map<string, BoardRow>();
  for (const { id } of workspace.profiles) {
    for (const item of workspace.lists[id]?.ranked ?? []) {
      const key = leadKey(item.lead);
      if (!rows.has(key)) rows.set(key, { key, item, mark: workspace.board[key] ?? START });
    }
  }
  return [...rows.values()];
}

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
  const board = { ...workspace.board };
  // A lead back at the start needs no entry.
  if (mark.status === START.status && !mark.nextStep && !mark.note) delete board[key];
  else board[key] = mark;
  return { ...workspace, board };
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
