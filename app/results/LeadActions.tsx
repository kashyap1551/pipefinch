"use client";

import { useCallback, useId, useRef, useState, type ReactNode } from "react";
import { LANGUAGES, type Language } from "@/lib/email/draftTypes";
import { linkedInOf } from "@/lib/leads/linkedin";
import type { EmailStatus, Lead, LeadEmail } from "@/lib/leads/types";
import { leadKey } from "@/lib/workspace/store";
import { Consent } from "../Consent";
import { useShowResult } from "../useFocusNext";
import { UI } from "../wording";
import { DraftPanel, type OpenDraft } from "./DraftPanel";
import { offersLookup, type LookupState } from "./lookupState";
import type { Where } from "./wrongMail";
import { Linked } from "../Linked";
import { SlowNote } from "../SlowNote";

// In the panel of one lead: what can be done with that one person.

const STATUS: Record<EmailStatus, string> = { verified: UI.emailVerified, guessed: UI.emailGuessed, unknown: UI.emailUnknown };
const LANGUAGE: Record<Language, string> = { en: UI.langEn, de: UI.langDe };

export type DraftState = { language: Language; busy: boolean; open?: OpenDraft; saved?: boolean };

type Props = {
  lead: Lead;
  lookup: LookupState;
  onFindEmail: () => void;
  draft: DraftState;
  onLanguage: (language: Language) => void;
  onDraft: () => void;
  /** The draft saved in this browser for this lead in the chosen language. */
  kept?: OpenDraft;
  /** The lead's place in the list and its reason codes, for "This is wrong" under a draft. */
  where: Where;
  /** PF-106: a person from the user's own file, and no access code: the draft is made in the browser. */
  ownWithoutCode: boolean;
  /** The company research, which stands before the draft (PF-106). */
  research?: ReactNode;
};

function Email({ label, email }: { label: string; email: LeadEmail }) {
  return (
    <p className="break-words">
      <span className="font-medium">{label}: </span>
      {email.address} ({STATUS[email.status]})
    </p>
  );
}

/** Beside an address that was found (PF-60). */
function CopyAddress({ address }: { address: string }) {
  const [message, setMessage] = useState("");
  return (
    <>
      <button
        type="button"
        className="btn"
        onClick={() => {
          navigator.clipboard.writeText(address).then(
            () => setMessage(UI.copied),
            () => setMessage(UI.copyFailed),
          );
        }}
      >
        {UI.copy}
      </button>
      <p role="status">{message}</p>
    </>
  );
}

export function LeadActions({ lead, lookup, onFindEmail, draft, onLanguage, onDraft, kept, where, ownWithoutCode, research }: Props) {
  const group = useId();
  const linkedIn = linkedInOf(lead);
  const canFind = offersLookup(lead, lookup);
  // Each button's result is brought into view and given the keyboard (PF-60): the answer to "Find email", the draft's heading.
  const answer = useRef<HTMLDivElement>(null);
  const draftArea = useRef<HTMLDivElement>(null);
  const showAnswer = useShowResult(lookup.busy, () => answer.current);
  const showDraft = useShowResult(draft.busy, () => draftArea.current?.querySelector<HTMLElement>("h3"), "start");
  const showWaiting = useCallback((place: HTMLElement | null) => place?.scrollIntoView({ block: "nearest" }), []);
  const shown = draft.open ?? kept;

  return (
    <div className="flex flex-col gap-3 border-t border-line pt-3">
      {linkedIn?.kind === "link" && (
        <a href={linkedIn.href} target="_blank" rel="noopener noreferrer" className="text-link self-start">
          {UI.linkedin}
        </a>
      )}
      {linkedIn?.kind === "invented" && <p className="text-muted">{UI.linkedinInvented}</p>}
      {lead.email && <Email label={UI.emailInRecord} email={lead.email} />}

      {canFind && (
        <div>
          <button
            type="button"
            className="btn"
            aria-describedby={`${group}-lookup`}
            disabled={lookup.busy}
            onClick={(e) => {
              showAnswer(e.currentTarget);
              onFindEmail();
            }}
          >
            {lookup.busy ? UI.findingEmail : UI.findEmail}
          </button>
          <Consent id={`${group}-lookup`}>{UI.lookupNotice}</Consent>
        </div>
      )}
      <div ref={answer} data-lookup-answer tabIndex={-1} className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div role="status" className="min-w-0">
          {lookup.email && <Email label={UI.emailFound} email={lookup.email} />}
          {lookup.message && (
            <p className="font-medium">
              <Linked text={lookup.message} />
            </p>
          )}
          {lookup.invented && <p className="text-muted">{UI.emailInvented}</p>}
        </div>
        {lookup.email && <CopyAddress key={lookup.email.address} address={lookup.email.address} />}
      </div>

      {research}

      <div>
        <div className="flex flex-wrap items-center gap-3">
          <fieldset className="flex items-center gap-3">
            <legend className="sr-only">{UI.language}</legend>
            {LANGUAGES.map((language) => (
              <label key={language} className="flex min-h-9 cursor-pointer items-center gap-1">
                <input type="radio" name={group} className="size-4 accent-accent" checked={draft.language === language} onChange={() => onLanguage(language)} />
                {LANGUAGE[language]}
              </label>
            ))}
          </fieldset>
          <button
            type="button"
            className="btn-primary"
            aria-describedby={`${group}-draft`}
            disabled={draft.busy}
            onClick={(e) => {
              showDraft(e.currentTarget);
              onDraft();
            }}
          >
            {draft.busy ? UI.drafting : UI.draftEmail}
          </button>
        </div>
        <Consent id={`${group}-draft`}>{ownWithoutCode ? UI.draftNoticeOwn : UI.draftNotice}</Consent>
      </div>

      <SlowNote busy={draft.busy || lookup.busy} />

      {draft.busy ? (
        // Where the draft will stand, marked while it is on its way.
        <div ref={showWaiting} data-draft-area aria-busy="true" className="rounded-xl border border-dashed border-accent bg-sunken p-3 text-muted">
          {UI.drafting}
        </div>
      ) : (
        shown && (
          <div ref={draftArea} data-draft-area>
            <DraftPanel name={lead.person.fullName} shown={shown} saved={draft.open ? draft.saved : undefined} heading={draft.open ? undefined : UI.savedDraftFor} leadKey={leadKey(lead)} where={where} />
          </div>
        )
      )}
    </div>
  );
}
