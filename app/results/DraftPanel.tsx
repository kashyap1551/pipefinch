"use client";

import Link from "next/link";
import { useState } from "react";
import { DRAFT_MESSAGES, DRAFT_NEXT } from "@/lib/email/draftMessages";
import type { Language } from "@/lib/email/draftTypes";
import type { DraftView } from "@/lib/email/draftView";
import { readSignature } from "@/lib/email/signature";
import { factShown } from "@/lib/leads/display";
import { rememberDraftKind } from "@/lib/workspace/board";
import { browserStorage } from "@/lib/workspace/store";
import { fieldLabel, UI } from "../wording";
import { changeWorkspace } from "../workspace/useWorkspace";
import { ThisIsWrong } from "./ThisIsWrong";
import type { Where } from "./wrongMail";
import { Linked } from "../Linked";

// One email draft: where it came from, the text, the facts of the record it rests on, the consent note, and Copy. Nothing is sent.

export type OpenDraft = DraftView & { language: Language };

type Props = {
  name: string;
  shown: OpenDraft;
  /** Says that the draft is kept in this browser. */
  saved?: boolean;
  /** Words before the name; a saved draft is not headed like a fresh one. */
  heading?: string;
  /** The lead's key (lib/workspace/store.ts, `leadKey`): when the draft is copied, the outreach board remembers its kind for this lead. */
  leadKey?: string;
  /** The lead's place in its list and its reason codes, for "This is wrong" (PF-47). Without it the message says "not known". */
  where?: Where;
};

export function DraftPanel({ name, shown, saved, heading = UI.draftHeading, leadKey, where }: Props) {
  const [copy, setCopy] = useState<{ of: string; message: string } | null>(null);
  const { draft, language } = shown;
  const text = `${draft.subject}\n\n${draft.body}`;
  // PF-86: a draft is signed in the browser (lib/email/signature.ts); with no name saved the seller is told where to put it.
  const unsigned = readSignature(browserStorage()) === "";

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setCopy({ of: text, message: UI.copied });
      // PF-36: the board remembers which kind of draft was copied last for this lead (only if the lead is on the board).
      if (leadKey) changeWorkspace((workspace) => rememberDraftKind(workspace, leadKey, shown.source));
    } catch {
      setCopy({ of: text, message: UI.copyFailed });
    }
  }

  return (
    <section aria-label={`${heading} ${name}`} className="rounded-xl bg-sunken p-3">
      {/* Takes the keyboard when a press has just made the draft (app/results/LeadActions.tsx). */}
      <h3 tabIndex={-1} className="card-heading scroll-mt-4 break-words">
        {heading} {name}
      </h3>
      {shown.source === "template" && shown.problem && (
        <p role="alert" className="mt-1 font-medium break-words">
          {shown.problem}
          {shown.problem.startsWith(DRAFT_MESSAGES.rejected) && ` ${DRAFT_NEXT.rejected}`}
        </p>
      )}
      <p className="mt-1 text-muted">
        {shown.source === "ai" ? UI.draftAi : shown.source === "prepared" ? `${UI.draftPrepared} ${UI.draftReadIt}` : UI.draftTemplate}
        {shown.source === "template" && shown.why && (
          <>
            {" "}
            <Linked text={shown.why === "ai_off" ? UI.draftAiOff : UI.draftNoAccess} />
          </>
        )}
      </p>
      <div className="mt-2 rounded-control border border-subtle bg-raised p-3">
        <p className="break-words">
          <span className="font-medium">{UI.draftSubject}: </span>
          <span lang={language}>{draft.subject}</span>
        </p>
        <span className="sr-only">{UI.draftBody}</span>
        <p lang={language} className="mt-2 break-words whitespace-pre-wrap">
          {draft.body}
        </p>
      </div>
      <p className="mt-2 font-medium">{UI.draftFacts}</p>
      <ul aria-label={UI.draftFacts} className="text-xs text-muted">
        {draft.factsUsed.map((fact) => (
          <li key={fact.fieldPath} className="break-words">
            {fieldLabel(fact.fieldPath)}: {factShown(fact.fieldPath, fact.value)}
          </li>
        ))}
      </ul>
      {unsigned && (
        <p className="mt-2 text-muted">
          {UI.draftNoName}{" "}
          <Link href="/settings" className="text-link">
            {UI.draftNoNameLink}
          </Link>
        </p>
      )}
      <p className="consent mt-2">{UI.consentNote}</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" className="btn" onClick={() => void copyText()}>
          {UI.copy}
        </button>
        <p role="status">{copy?.of === text ? copy.message : ""}</p>
        {saved && <p className="text-muted">{UI.savedHere}</p>}
      </div>
      <ThisIsWrong preset={UI.wrongDraft} {...where} />
    </section>
  );
}
