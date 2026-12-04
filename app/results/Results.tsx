"use client";

import { useState } from "react";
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
import { post } from "../post";
import { control, mainButton } from "../profile/ChipField";
import { RankedList } from "../RankedList";
import { useSession } from "../session";
import { UI } from "../wording";
import { LeadActions, type DraftState, type LookupState } from "./LeadActions";

// A ranked list to work with: pick leads, find one person's work email, draft a first email, download the picked leads.
// A new list gets a new Results (by `key`), so nothing picked or found carries over to other people.

const TARGET: Record<ExportTarget, string> = { hubspot: UI.hubspot, pipedrive: UI.pipedrive };

type Props = Ranking & { listName: string; excludedName: string; icp: Icp; description: string };

export function Results({ ranked, excluded, listName, excludedName, icp, description }: Props) {
  const { accessCode } = useSession();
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
    setDraft(id, { busy: false, open: { ...draftView(answer, lead, language), language } });
  }

  function download() {
    const found = Object.fromEntries(Object.entries(lookups).flatMap(([id, { email }]) => (email ? [[id, email]] : [])));
    const file = new Blob([exportCsv(exportRows(ranked, picked, found), target)], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = `pipefinch-${target}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <>
      <div className="mt-6 border-l-4 border-orange bg-white px-4 py-3 text-sm">
        <p>{UI.lookupNotice}</p>
        <p className="mt-2">{UI.draftNotice}</p>
      </div>

      <section aria-labelledby="export-heading" className="mt-4 bg-white px-4 py-3">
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
