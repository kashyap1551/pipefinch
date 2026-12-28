"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { exportBoardCsv, type ExportTarget } from "@/lib/csv/export";
import { boardExportRows, boardRows, countByStatus, filterBoard, repliesByDraft, setMark, sortBoard, type BoardRow, type Change } from "@/lib/workspace/board";
import { BOARD_STATUSES, logExport, MAX_NOTE, type BoardStatus } from "@/lib/workspace/store";
import { downloadCsv } from "../download";
import { Drawer } from "../Drawer";
import { fill } from "../fill";
import { Icon } from "../icons";
import { ExportMenu } from "../results/ExportMenu";
import { TopBar } from "../TopBar";
import { UI } from "../wording";
import { changeWorkspace, useWorkspace } from "../workspace/useWorkspace";

// "Outreach": the leads of the saved lists, with where each stands, when the next step is due and a note. All of it is kept in this
// browser (lib/workspace); this screen asks no server for anything and sends nothing.

const STATUS: Record<BoardStatus, string> = { to_contact: UI.statusToContact, emailed: UI.statusEmailed, replied: UI.statusReplied, not_now: UI.statusNotNow };

/** A lead's status, date and note. Nothing changes before "Save", so that no row moves while it is being typed in. */
function MarkForm({ row: { item, mark }, onSave, onClose }: { row: BoardRow; onSave: (change: Change) => void; onClose: () => void }) {
  const [status, setStatus] = useState(mark.status);
  const [nextStep, setNextStep] = useState(mark.nextStep ?? "");
  const [note, setNote] = useState(mark.note ?? "");
  const { person, company } = item.lead;

  function submit(e: FormEvent) {
    e.preventDefault();
    onSave({ status, nextStep, note });
  }

  return (
    <form className="flex flex-col gap-3 px-4 pt-2 pb-6" onSubmit={submit}>
      <div className="flex justify-end">
        <button type="button" className="icon-btn" aria-label={UI.closePanel} onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <div>
        <h2 className="section-heading break-words">{person.fullName}</h2>
        <p className="break-words text-muted">{[person.jobTitle, company.name].filter(Boolean).join(" · ")}</p>
      </div>
      <label className="flex flex-col gap-1 font-semibold">
        {UI.boardStatus}
        <select className="input font-normal" value={status} onChange={(e) => setStatus(e.target.value as BoardStatus)}>
          {BOARD_STATUSES.map((value) => (
            <option key={value} value={value}>
              {STATUS[value]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 font-semibold">
        {UI.boardNext}
        <input type="date" className="input w-full min-w-0 font-normal" value={nextStep} onChange={(e) => setNextStep(e.target.value)} />
      </label>
      <div>
        <label htmlFor="board-note" className="block font-semibold">
          {UI.boardNote}
        </label>
        <textarea id="board-note" rows={4} maxLength={MAX_NOTE} aria-describedby="board-note-used" className="input mt-1 w-full py-2" value={note} onChange={(e) => setNote(e.target.value)} />
        <p id="board-note-used" className="text-xs text-muted">
          {fill(UI.boardUsed, { used: note.length, most: MAX_NOTE })}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn-primary">
          {UI.boardSave}
        </button>
        <button type="button" className="btn" onClick={onClose}>
          {UI.cancel}
        </button>
      </div>
    </form>
  );
}

export function OutreachScreen() {
  const snapshot = useWorkspace();
  const [filter, setFilter] = useState<BoardStatus | "">("");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const filters = useRef<HTMLDivElement>(null);
  /** Set when a saved lead has just left the filter: its row, and the keyboard's place in it, are gone. */
  const lost = useRef(false);

  const all = snapshot ? sortBoard(boardRows(snapshot.workspace)) : [];
  const rows = filterBoard(all, filter);
  const counts = countByStatus(all);
  const replies = repliesByDraft(all);
  const openRow = all.find((r) => r.key === openKey);

  // After the panel (a child, whose effect runs first) has closed.
  useEffect(() => {
    if (!lost.current) return;
    lost.current = false;
    filters.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  });

  function save(key: string, change: Change) {
    const kept = changeWorkspace((workspace) => setMark(workspace, key, change));
    lost.current = filter !== "" && change.status !== filter;
    setSaved(kept);
    setOpenKey(null);
  }

  /** A file of the leads shown, in the board's order. */
  function download(target: ExportTarget) {
    if (rows.length === 0) return;
    downloadCsv(exportBoardCsv(boardExportRows(rows, STATUS), target), `pipefinch-outreach-${target}.csv`);
    changeWorkspace((workspace) => logExport(workspace, { format: target, count: rows.length }, new Date()));
  }

  const choices: [value: BoardStatus | "", name: string, count: number][] = [["", UI.filterAll, all.length], ...BOARD_STATUSES.map((s): [BoardStatus, string, number] => [s, STATUS[s], counts[s]])];

  return (
    <>
      <TopBar title={UI.navOutreach}>
        {/* With nothing on the board there is nothing to export (PF-106). */}
        {all.length > 0 && <ExportMenu picked={false} count={rows.length} onExport={download} />}
      </TopBar>
      <main className="page">
        <p className="notice">{UI.outreachNote}</p>
        {!snapshot && <p className="mt-3">{UI.workspaceReading}</p>}
        {snapshot && (!snapshot.available || snapshot.failed) && <p className="mt-2 font-medium">{snapshot.available ? UI.saveFailed : UI.workspaceBlocked}</p>}

        {snapshot && all.length === 0 && (
          <div className="card mt-3">
            <p>{UI.boardEmpty}</p>
            <Link href="/start" className="text-link">
              {UI.workspaceStart}
            </Link>
          </div>
        )}

        {all.length > 0 && (
          <section aria-labelledby="board-heading" className="mt-3">
            <div ref={filters} role="group" aria-label={UI.boardFilter} className="flex flex-wrap gap-2">
              {choices.map(([value, name, count]) => (
                <button key={value} type="button" className="btn aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent" aria-pressed={filter === value} onClick={() => setFilter(value)}>
                  {name} ({count})
                </button>
              ))}
            </div>
            <p className="mt-3">
              {fill(UI.repliesLine, { replied: replies.replied, emailed: replies.emailed, aiReplied: replies.ai.replied, aiEmailed: replies.ai.emailed, templateReplied: replies.template.replied, templateEmailed: replies.template.emailed })}
            </p>
            <h2 id="board-heading" className="section-heading mt-4">
              {UI.boardName}
            </h2>
            <p role="status" className="text-muted">
              {fill(UI.shownOf, { shown: rows.length, total: all.length })}
            </p>
            <div className="table-box mt-2">
              <table aria-labelledby="board-heading" className="data-table max-sm:table-fixed">
                <thead>
                  <tr>
                    <th scope="col">{UI.colName}</th>
                    <th scope="col" className="hidden sm:table-cell">
                      {UI.colCompany}
                    </th>
                    <th scope="col" className="max-sm:w-24">
                      {UI.boardStatus}
                    </th>
                    <th scope="col" className="hidden sm:table-cell">
                      {UI.boardNext}
                    </th>
                    <th scope="col" className="hidden lg:table-cell">
                      {UI.boardNote}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ key, item: { lead }, mark }) => (
                    <tr key={key} className="clickable" data-open={openKey === key} onClick={(e) => !(e.target as HTMLElement).closest("button") && setOpenKey(key)}>
                      <td>
                        <button type="button" data-name aria-haspopup="dialog" className="cursor-pointer text-left font-medium break-words hover:underline" onClick={() => setOpenKey(key)}>
                          {lead.person.fullName}
                        </button>
                        <div className="text-xs text-muted">{lead.person.jobTitle}</div>
                        <div className="text-xs text-muted sm:hidden">{lead.company.name}</div>
                        <div className="text-xs sm:hidden">
                          {UI.boardNext}: {mark.nextStep ?? UI.boardNoDate}
                        </div>
                        {mark.note && <div className="text-xs break-words lg:hidden">{mark.note}</div>}
                      </td>
                      <td className="hidden sm:table-cell">{lead.company.name}</td>
                      <td>{STATUS[mark.status]}</td>
                      <td className={`hidden whitespace-nowrap sm:table-cell ${mark.nextStep ? "" : "text-muted"}`}>{mark.nextStep ?? UI.boardNoDate}</td>
                      <td className="hidden max-w-80 lg:table-cell">{mark.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length === 0 && <p className="border-t border-subtle px-3 py-3">{UI.noRows}</p>}
            </div>
          </section>
        )}
        <p role="status" className="mt-2">
          {saved ? UI.savedHere : ""}
        </p>

        <Drawer open={Boolean(openRow)} onClose={() => setOpenKey(null)} label={UI.boardPanel}>
          {openRow && <MarkForm key={openRow.key} row={openRow} onSave={(change) => save(openRow.key, change)} onClose={() => setOpenKey(null)} />}
        </Drawer>
      </main>
    </>
  );
}
