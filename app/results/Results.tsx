"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { buildPayload } from "@/lib/crm/webhook";
import { EXPORT_TARGETS, exportCsv, type ExportTarget } from "@/lib/csv/export";
import { demoEmail } from "@/lib/demo/emails";
import { leadForDraft } from "@/lib/email/draftRequest";
import type { Language } from "@/lib/email/draftTypes";
import { draftView, type DraftAnswer } from "@/lib/email/draftView";
import { emailLookupFor } from "@/lib/email/lookup";
import type { Icp } from "@/lib/icp/types";
import type { LeadEmail } from "@/lib/leads/types";
import { PROVIDER_MESSAGES } from "@/lib/providers/messages";
import type { RankedLead, Ranking } from "@/lib/ranking/rank";
import { exportRows, leadId } from "@/lib/results/rows";
import { leadKey, logExport, profileIdOf, saveDraft, saveRanking, type ListSource } from "@/lib/workspace/store";
import { post } from "../post";
import { control, mainButton } from "../profile/ChipField";
import { RankedList } from "../RankedList";
import { useSession } from "../session";
import { UI } from "../wording";
import { changeWorkspace, useWorkspace } from "../workspace/useWorkspace";
import { CrmSend } from "./CrmSend";
import { LeadActions, type DraftState, type LookupState } from "./LeadActions";

// A ranked list to work with: pick leads, find one person's work email, draft a first email, download the picked leads.
// A new list gets a new Results (by `key`), so nothing picked or found carries over to other people.
// The list, its drafts and each download are saved in this browser (lib/workspace). What was picked or looked up is not.

const TARGET: Record<ExportTarget, string> = { hubspot: UI.hubspot, pipedrive: UI.pipedrive };

type Props = Ranking & {
  listName: string;
  excludedName: string;
  icp: Icp;
  description: string;
  /** Saves this list as the profile's latest, saying where it came from. Not set for a list shown from the workspace. */
  keepAs?: ListSource;
};

export function Results({ ranked, excluded, listName, excludedName, icp, description, keepAs }: Props) {
  const { accessCode } = useSession();
  const saved = useWorkspace();
  const profileId = profileIdOf(icp, description);

  useEffect(() => {
    if (keepAs) changeWorkspace((workspace) => saveRanking(workspace, { icp, description, source: keepAs, ranked, excluded }, new Date()));
  }, [keepAs, icp, description, ranked, excluded]);

  const notKept = saved && (saved.failed || !saved.available);
  const listKept = Boolean(saved?.workspace.lists[profileId]);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [lookups, setLookups] = useState<Record<string, LookupState>>({});
  const [drafts, setDrafts] = useState<Record<string, DraftState>>({});
  const [target, setTarget] = useState<ExportTarget>("hubspot");

  const setLookup = (id: string, next: LookupState) => setLookups((all) => ({ ...all, [id]: next }));
  const setDraft = (id: string, change: Partial<DraftState>) => setDrafts((all) => ({ ...all, [id]: { ...(all[id] ?? { language: "en", busy: false }), ...change } }));

  const pick = (id: string, on: boolean) =>
    setPicked((before) => {
      const next = new Set(before);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  async function findEmail(id: string, { lead }: RankedLead) {
    // A demo lead's result is invented here: nothing is sent, and no lookup is spent on people who do not exist.
    const invented = demoEmail(lead);
    if (invented) return setLookup(id, invented.found ? { busy: false, email: invented.email, invented: true } : { busy: false, message: PROVIDER_MESSAGES.hunter.no_match, invented: true });
    const lookup = emailLookupFor(lead);
    if (lead.source === "demo" || !lookup.offered) return;
    setLookup(id, { busy: true });
    const result = await post<{ ok: true; email: LeadEmail }>("/api/email", { picked: true, lead: lookup.pick }, accessCode);
    setLookup(id, result.ok ? { busy: false, email: result.email } : { busy: false, message: result.error.message });
  }

  async function draft(id: string, { lead }: RankedLead, language: Language) {
    setDraft(id, { busy: true });
    const answer: DraftAnswer = await post<DraftAnswer>("/api/draft", { lead: leadForDraft(lead), icp, sellerDescription: description, language }, accessCode);
    const view = draftView(answer, lead, language);
    let taken = false;
    const written = changeWorkspace((workspace) => {
      const next = saveDraft(workspace, { profileId, lead, language, source: view.source, draft: view.draft, afterError: !answer.ok }, new Date());
      taken = next !== workspace;
      return next;
    });
    setDraft(id, { busy: false, open: { ...view, language }, saved: written && taken });
  }

  function download() {
    const found = Object.fromEntries(Object.entries(lookups).flatMap(([id, { email }]) => (email ? [[id, email]] : [])));
    const rows = exportRows(ranked, picked, found);
    const file = new Blob([exportCsv(rows, target)], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = `pipefinch-${target}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    changeWorkspace((workspace) => logExport(workspace, { format: target, count: rows.length }, new Date()));
  }

  /** The picked leads for the user's webhook, each with the draft shown for it, or else its newest saved one. */
  function crmPayload() {
    return buildPayload(
      ranked.flatMap((item, index) => {
        const id = leadId(item, index);
        if (!picked.has(id)) return [];
        const kept = saved?.workspace.drafts.find((d) => d.profileId === profileId && d.leadKey === leadKey(item.lead));
        return [{ item, draft: drafts[id]?.open?.draft ?? kept?.draft }];
      }),
    );
  }

  return (
    <>
      <div className="notice mt-6 text-sm">
        <p>{UI.lookupNotice}</p>
        <p className="mt-2">{UI.draftNotice}</p>
      </div>

      {(notKept || (keepAs && listKept)) && (
        <p className="mt-3 flex flex-wrap items-center gap-x-3 text-sm">
          <span>{notKept ? UI.saveFailed : UI.savedHere}</span>
          <Link href="/workspace" className="text-link">
            {UI.workspaceLink}
          </Link>
        </p>
      )}

      <section aria-labelledby="export-heading" className="card mt-4">
        <h2 id="export-heading" className="font-semibold">
          {UI.exportHeading}
        </h2>
        <p className="text-sm">
          {picked.size} {UI.pickedCount}
          {picked.size === 0 && `. ${UI.exportNone}`}
        </p>
        <div className="mt-2 flex flex-wrap items-end gap-3">
          <label className="text-sm font-semibold">
            {UI.exportTarget}
            <select className={`${control} mt-1 block`} value={target} onChange={(e) => setTarget(e.target.value as ExportTarget)}>
              {EXPORT_TARGETS.map((value) => (
                <option key={value} value={value}>
                  {TARGET[value]}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className={mainButton} disabled={picked.size === 0} onClick={download}>
            {UI.download}
          </button>
        </div>
        <CrmSend payload={crmPayload} disabled={picked.size === 0} onSent={(count) => changeWorkspace((workspace) => logExport(workspace, { format: "webhook", count }, new Date()))} />
      </section>

      <RankedList
        ranked={ranked}
        excluded={excluded}
        listName={listName}
        excludedName={excludedName}
        actions={(item, index) => {
          const id = leadId(item, index);
          const state = drafts[id] ?? { language: "en", busy: false };
          return (
            <LeadActions
              lead={item.lead}
              picked={picked.has(id)}
              onPick={(on) => pick(id, on)}
              lookup={lookups[id] ?? { busy: false }}
              onFindEmail={() => void findEmail(id, item)}
              draft={state}
              onLanguage={(language) => setDraft(id, { language })}
              onDraft={() => void draft(id, item, state.language)}
            />
          );
        }}
      />
    </>
  );
}
