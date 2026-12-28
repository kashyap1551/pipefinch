"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { buildPayload } from "@/lib/crm/webhook";
import { EXPORT_TARGETS, exportCsv, type ExportTarget } from "@/lib/csv/export";
import { demoEmail } from "@/lib/demo/emails";
import { draftOnPress, type PreparedDraft } from "@/lib/demo/prepared";
import { demoResearch } from "@/lib/demo/research";
import { leadForResearch } from "@/lib/research/request";
import type { Research } from "@/lib/research/types";
import { draftRequestBody, leadForDraft } from "@/lib/email/draftRequest";
import { pickReason } from "@/lib/email/draftReason";
import { readSignature, signDraft } from "@/lib/email/signature";
import type { Language } from "@/lib/email/draftTypes";
import type { DraftAnswer } from "@/lib/email/draftView";
import { templateDraft } from "@/lib/email/template";
import { emailLookupFor } from "@/lib/email/lookup";
import type { Lead, LeadEmail } from "@/lib/leads/types";
import { PROVIDER_MESSAGES } from "@/lib/providers/messages";
import type { RankedLead } from "@/lib/ranking/rank";
import { exportRows, withoutEmail } from "@/lib/results/rows";
import { ALL_FILTER, DEFAULT_SORT, EVERY, filterChoices, filterRows, sortRows, tableRows, type Filters, type Sort, type TableRow } from "@/lib/results/table";
import { addToBoard, boardCounts } from "@/lib/workspace/board";
import { browserStorage, leadKey, logExport, profileIdOf, saveDraft, saveRanking } from "@/lib/workspace/store";
import { downloadCsv } from "../download";
import { exportFileName, exportSaid } from "./exportSaid";
import { Drawer } from "../Drawer";
import { fill } from "../fill";
import { useFlags } from "../flags";
import { Icon } from "../icons";
import { LeadCard } from "../LeadCard";
import { post } from "../post";
import { ExcludedList, LeadTable } from "../RankedList";
import { useSession, type OpenList, type Work } from "../session";
import { TopBar } from "../TopBar";
import { useFocusNext } from "../useFocusNext";
import { UI } from "../wording";
import { changeWorkspace, useWorkspace } from "../workspace/useWorkspace";
import { AddToOutreach } from "./AddToOutreach";
import { CrmSend } from "./CrmSend";
import { ExportMenu, TARGET_NAME } from "./ExportMenu";
import { LeadActions, type DraftState } from "./LeadActions";
import { lookupAfter, type LookupState } from "./lookupState";
import { mostMissed } from "./plainReason";
import { LeadNumbers } from "./LeadNumbers";
import { leadNumbers } from "./numbers";
import { ResearchPanel, type ResearchState } from "./ResearchPanel";
import { ThisIsWrong } from "./ThisIsWrong";
import { listWords, whereInList } from "./wrongMail";

// A ranked list to work with: sort and filter it, open one lead to read why it fits, find that person's work email and draft a first
// email, pick leads to download or send. A new list gets a new Results (by `key`); what was picked, looked up or drafted is held
// for that list while the page stays open (app/session.tsx). The list, its drafts and each download are saved in this browser
// (lib/workspace); picks and lookups are not.

const NO_DRAFT: DraftState = { language: "en", busy: false };

type Props = {
  list: OpenList;
  /** With a title this is a whole screen: a top bar with "Export" and the answer above the list. */
  title?: string;
  /** Stands first on a whole screen, above the number cards. */
  intro?: ReactNode;
  /** What is to be read about the list; it stands in the list's card. */
  note?: ReactNode;
  /** Drafts written in advance for the invented demo leads. A real lead never gets one. */
  prepared?: readonly PreparedDraft[];
};

/** PF-106: for a person of one's own file at a company in Germany or Austria the draft starts as German; the choice stays. */
const firstDraft = (lead?: Lead): DraftState => (lead?.source === "csv" && (lead.company.hqCountry === "germany" || lead.company.hqCountry === "austria") ? { ...NO_DRAFT, language: "de" } : NO_DRAFT);

const NONE_PREPARED: readonly PreparedDraft[] = [];
const DOUBLE_PRESS_MS = 800;

export function Results({ list, title, intro, note, prepared = NONE_PREPARED }: Props) {
  const { accessCode, workOf, changeWork } = useSession();
  const { aiOn } = useFlags();
  const saved = useWorkspace();
  const { key, ranked, excluded, icp, description, keepAs, slot } = list;
  const profileId = slot?.id ?? profileIdOf(icp, description);
  const { picked, lookups, drafts, researches } = workOf(key);

  useEffect(() => {
    if (keepAs) changeWorkspace((workspace) => saveRanking(workspace, { icp, description, source: keepAs, ranked, excluded, slot }, new Date()));
  }, [keepAs, icp, description, ranked, excluded, slot]);

  const [sort, setSort] = useState<Sort>(DEFAULT_SORT);
  const [filters, setFilters] = useState<Filters>(ALL_FILTER);
  const [openId, setOpenId] = useState<string | null>(null);
  const [target, setTarget] = useState<ExportTarget>("hubspot");
  const [anyway, setAnyway] = useState(false);
  const lowHidden = Boolean(list.nothingFits) && !anyway;
  /** PF-106: with nothing that fits, what stands in the way most often. */
  const missedMost = list.nothingFits ? mostMissed(ranked) : null;
  /** How many leads the last "Add to outreach" put on the board; null before one, or when the browser did not keep it. */
  const [outreachAdded, setOutreachAdded] = useState<number | null>(null);
  /** PF-86: what the last download said, for the picks it was made with; another pick takes the line away. */
  const [fileSaid, setFileSaid] = useState<{ said: string; picks: ReadonlySet<string> } | null>(null);
  const fileLine = useRef<HTMLParagraphElement>(null);
  // The bar says itself when the browser did not keep the picks (PF-61).
  const [bulkRefused, setBulkRefused] = useState(false);
  const focusNext = useFocusNext();
  const { keys: onBoardKeys, total: onBoardTotal } = boardCounts(saved?.workspace, ranked.map((r) => r.lead));

  const fileLineText = fileSaid && fileSaid.picks === picked ? fileSaid.said : "";
  // The file goes to the downloads folder without a word: the line that says so is brought into sight (it may be far above the bar).
  useEffect(() => {
    if (fileSaid) fileLine.current?.scrollIntoView({ block: "nearest" });
  }, [fileSaid]);

  const all = tableRows(ranked);
  const rows = sortRows(filterRows(all, filters), sort);
  const openRow = all.find((r) => r.id === openId);
  const hidden = picked.size - rows.filter((r) => picked.has(r.id)).length;

  const set = (change: (work: Work) => Partial<Work>) => changeWork(key, (work) => ({ ...work, ...change(work) }));
  const setLookup = (id: string, next: LookupState) => set((work) => ({ lookups: { ...work.lookups, [id]: next } }));
  const setDraft = (id: string, change: Partial<DraftState>) =>
    set((work) => ({ drafts: { ...work.drafts, [id]: { ...(work.drafts[id] ?? firstDraft(all.find((r) => r.id === id)?.item.lead)), ...change } } }));
  const pick = (ids: string[], on: boolean) =>
    set((work) => {
      const next = new Set(work.picked);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return { picked: next };
    });

  const setResearch = (id: string, next: ResearchState) => set((work) => ({ researches: { ...work.researches, [id]: next } }));

  async function findEmail({ id, item: { lead } }: TableRow) {
    // A demo lead's result is invented here: nothing is sent, and no lookup is spent on people who do not exist.
    const invented = demoEmail(lead);
    if (invented) return setLookup(id, { ...lookupAfter(invented.found ? { ok: true, email: invented.email } : { ok: false, error: { kind: "no_match", message: PROVIDER_MESSAGES.hunter.no_match } }), invented: true });
    const lookup = emailLookupFor(lead);
    if (lead.source === "demo" || !lookup.offered) return;
    setLookup(id, { busy: true });
    const result = await post<{ ok: true; email: LeadEmail }>("/api/email", { picked: true, lead: lookup.pick }, accessCode);
    setLookup(id, lookupAfter(result));
  }

  async function draft({ id, item: { lead } }: TableRow, language: Language) {
    setDraft(id, { busy: true });
    // PF-97: the first reason the research found for this company goes into the draft. An invented company's research is saved with the
    // app and made here for nothing; a real company's only when the seller has pressed "Research this company". With none, the draft is made as before.
    const reason = pickReason((researches[id]?.research ?? (await demoResearch(lead, description)))?.signals);
    // PF-106: a person from the user's own file is real. Without an access code the server could only answer with the code's template,
    // so it is made here and nothing about them is sent.
    const ask = lead.source === "csv" && !accessCode.trim()
      ? () => Promise.resolve<DraftAnswer>({ ok: true, source: "template", why: aiOn ? "no_access" : "ai_off", draft: templateDraft(leadForDraft(lead), language, undefined, reason ?? undefined) })
      : () => post<DraftAnswer>("/api/draft", draftRequestBody(lead, icp, description, language, new Date(), reason), accessCode);
    const answered = await draftOnPress({ lead, language, sellerDescription: description, prepared, reason }, ask);
    const { afterError } = answered;
    // The user's sign-off name goes on after the answer, in this browser (PF-36); it was never part of the request.
    const view = { ...answered.view, draft: signDraft(answered.view.draft, language, readSignature(browserStorage())) };
    let taken = false;
    const written = changeWorkspace((workspace) => {
      const next = saveDraft(workspace, { profileId, lead, language, source: view.source, draft: view.draft, afterError }, new Date());
      taken = next !== workspace;
      return next;
    });
    setDraft(id, { busy: false, open: { ...view, language }, saved: written && taken });
  }

  async function research({ id, item: { lead } }: TableRow) {
    setResearch(id, { busy: true });
    // An invented company's research is saved with the app: made here, nothing is sent.
    const saved = await demoResearch(lead, description);
    if (saved) return setResearch(id, { busy: false, research: saved, demo: true });
    const result = await post<{ ok: true; research: Research }>("/api/research", { lead: leadForResearch(lead), sellerDescription: description }, accessCode);
    setResearch(id, result.ok ? { busy: false, research: result.research } : { busy: false, message: result.error.message });
  }

  const draftOf = (item: RankedLead, language?: Language) =>
    saved?.workspace.drafts.find((d) => d.profileId === profileId && d.leadKey === leadKey(item.lead) && (!language || d.language === language));

  /** Puts leads on the outreach board. The list is saved first when it is not yet (the example list is never saved by itself). */
  function addToOutreach(items: readonly RankedLead[]) {
    const fresh = items.filter((item) => !onBoardKeys.has(leadKey(item.lead))).length;
    const kept = changeWorkspace((workspace) => {
      const base = workspace.lists[profileId] ? workspace : saveRanking(workspace, { icp, description, source: keepAs ?? "demo", ranked, excluded, slot }, new Date());
      return addToBoard(base, items.map((item) => item.lead));
    });
    setOutreachAdded(kept ? fresh : null);
    return kept;
  }

  /** The file just made, for a moment: the second press of a double click makes no second one (PF-106). */
  const justMade = useRef("");

  /** A file of the leads named, in the ranking's order. */
  function download(to: ExportTarget, ids: ReadonlySet<string>) {
    const same = `${to}|${[...ids].join("|")}`;
    if (justMade.current === same) return;
    justMade.current = same;
    window.setTimeout(() => (justMade.current = ""), DOUBLE_PRESS_MS);
    const found = Object.fromEntries(Object.entries(lookups).flatMap(([id, { email }]) => (email ? [[id, email]] : [])));
    const exported = exportRows(ranked, ids, found);
    if (exported.length === 0) return;
    downloadCsv(exportCsv(exported, to), exportFileName(to));
    setFileSaid({ said: exportSaid(to, exported.length, withoutEmail(exported)), picks: picked });
    changeWorkspace((workspace) => logExport(workspace, { format: to, count: exported.length }, new Date()));
  }

  /** The picked leads for the user's webhook, each with the draft shown for it, or else its newest saved one. */
  const crmPayload = () => buildPayload(all.filter((r) => picked.has(r.id)).map(({ id, item }) => ({ item, draft: drafts[id]?.open?.draft ?? draftOf(item)?.draft })));

  // The number cards belong to the whole screen only. On a phone they stand under the list, so that the leads still start high.
  const numbers = title && !lowHidden ? leadNumbers(ranked, onBoardKeys, onBoardTotal) : null;
  /** A press on a number card shows those leads only; a second press shows all again. */
  const showFit = (fit: "high" | "medium") => setFilters((now) => ({ ...now, fit: now.fit === fit ? EVERY : fit }));
  const exportMenu = <ExportMenu primary={!lowHidden} picked={picked.size > 0} count={picked.size || rows.length} onExport={(to) => download(to, picked.size ? picked : new Set(rows.map((r) => r.id)))} />;
  const notKept = saved && (saved.failed || !saved.available);
  const listKept = Boolean(saved?.workspace.lists[profileId]);

  function panel(row: TableRow) {
    const { id, item } = row;
    const state = drafts[id] ?? firstDraft(item.lead);
    const kept = draftOf(item, state.language);
    const where = { ...whereInList(ranked, leadKey(item.lead)), list: listWords(list) };
    return (
      <div className="px-4 pb-6">
        <LeadCard
          key={id}
          ranked={item}
          asked={icp}
          close={
            <button type="button" className="icon-btn shrink-0" aria-label={UI.closePanel} onClick={() => setOpenId(null)}>
              <Icon name="close" />
            </button>
          }
        >
          <LeadActions
            lead={item.lead}
            lookup={lookups[id] ?? { busy: false }}
            onFindEmail={() => void findEmail(row)}
            draft={state}
            onLanguage={(language) => setDraft(id, { language })}
            onDraft={() => void draft(row, state.language)}
            kept={kept && { source: kept.source, draft: kept.draft, language: kept.language }}
            where={where}
            ownWithoutCode={item.lead.source === "csv" && !accessCode.trim()}
            research={
              <ResearchPanel lead={item.lead} leadKey={leadKey(item.lead)} reasons={item.reasons} state={researches[id] ?? { busy: false }} onResearch={() => void research(row)} />
            }
          />
          <AddToOutreach onBoard={onBoardKeys.has(leadKey(item.lead))} onAdd={() => addToOutreach([item])} />
          <ThisIsWrong {...where} />
        </LeadCard>
      </div>
    );
  }

  const body = (
    <>
      <p ref={fileLine} role="status" className={fileLineText ? "mt-2 scroll-mt-20 font-medium" : "sr-only"}>
        {fileLineText}
      </p>
      {lowHidden ? (
        <section aria-labelledby="no-fit-heading" className="card mt-2">
          <h2 id="no-fit-heading" className="sr-only">
            {list.listName}
          </h2>
          {note}
          <p className="font-medium">{UI.noDemoFit}</p>
          {missedMost && <p className="mt-1">{fill(UI.missedMost, { ...missedMost, total: ranked.length })}</p>}
          <p className="mt-2 flex flex-wrap items-center gap-2">
            <Link href="/import" className="btn-primary">
              {UI.rankOwnList}
            </Link>
            <Link href="/start" className="btn">
              {UI.exampleLabel}
            </Link>
            <button
              type="button"
              className="btn"
              onClick={() => {
                focusNext(() => document.querySelector<HTMLElement>("button[data-name]"));
                setAnyway(true);
              }}
            >
              {UI.showAnyway}
            </button>
          </p>
        </section>
      ) : (
        <LeadTable
          listName={list.listName}
          note={note}
          rows={rows}
          total={all.length}
          sort={sort}
          onSort={setSort}
          filters={filters}
          onFilters={setFilters}
          choices={filterChoices(ranked)}
          picked={picked}
          onPick={pick}
          openId={openId}
          onOpen={setOpenId}
        />
      )}

      {numbers && <LeadNumbers numbers={numbers} fit={filters.fit} onFit={showFit} className="mt-3 grid sm:hidden" />}

      {/* Under the table, so that the leads start higher. */}
      {(notKept || (keepAs && listKept)) && (
        <p className="mt-2 flex flex-wrap items-center gap-x-3">
          <span>{notKept ? UI.saveFailed : UI.savedHere}</span>
          <Link href="/workspace" className="text-link">
            {UI.workspaceLink}
          </Link>
        </p>
      )}

      {picked.size > 0 && (
        <div role="region" aria-label={UI.bulkName} className="card sticky-foot sticky bottom-2 z-10 mt-2 flex max-h-[70dvh] flex-wrap items-start gap-2 overflow-y-auto border-accent shadow-lg">
          <p className="flex min-h-9 items-center gap-1">
            <strong>
              {picked.size} {UI.pickedCount}
            </strong>
            {hidden > 0 && <span className="text-muted">({fill(UI.pickedHidden, { count: hidden })})</span>}
          </p>
          <div className="flex gap-2">
            <select aria-label={UI.exportTarget} className="input" value={target} onChange={(e) => setTarget(e.target.value as ExportTarget)}>
              {EXPORT_TARGETS.map((value) => (
                <option key={value} value={value}>
                  {TARGET_NAME[value]}
                </option>
              ))}
            </select>
            <button type="button" className="btn" onClick={() => download(target, picked)}>
              {UI.download}
            </button>
          </div>
          <button type="button" className="btn" onClick={() => setBulkRefused(!addToOutreach(all.filter((r) => picked.has(r.id)).map((r) => r.item)))}>
            {UI.addToOutreach}
          </button>
          {bulkRefused && (
            <p role="alert" className="flex min-h-9 items-center font-medium">
              {UI.saveFailed}
            </p>
          )}
          <CrmSend payload={crmPayload} disabled={picked.size === 0} onSent={(count) => changeWorkspace((workspace) => logExport(workspace, { format: "webhook", count }, new Date()))} />
          <button
            type="button"
            className="btn"
            onClick={() => {
              // The bar goes with the picks: the keyboard goes to "select all".
              focusNext(() => document.querySelector<HTMLElement>("[data-select-all]"));
              set(() => ({ picked: new Set() }));
            }}
          >
            {UI.clearPicks}
          </button>
        </div>
      )}

      <p role="status" className="mt-2">
        {outreachAdded === null ? "" : outreachAdded === 0 ? UI.alreadyOnOutreach : fill(UI.addedToOutreach, { count: outreachAdded })}
      </p>

      <ExcludedList excluded={excluded} name={list.excludedName} />

      <Drawer open={Boolean(openRow)} onClose={() => setOpenId(null)} label={UI.panelName}>
        {openRow && panel(openRow)}
      </Drawer>
    </>
  );

  if (!title) {
    return (
      <>
        <div className="mt-4 flex justify-end">{exportMenu}</div>
        {body}
      </>
    );
  }
  return (
    <>
      <TopBar title={title}>{exportMenu}</TopBar>
      <main className="page max-sm:pt-1.5">
        {/* On a computer the cards stand 20px from the headline's block and from the list, as in the approved picture. The room
            for it comes from inside the blocks, so that five leads still need no scrolling (e2e/polish.e2e.ts). */}
        {intro}
        {numbers && <LeadNumbers numbers={numbers} fit={filters.fit} onFit={showFit} className="mt-2.5 mb-2 hidden sm:grid md:my-5" />}
        {body}
      </main>
    </>
  );
}
