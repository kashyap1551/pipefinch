"use client";

import { useId, useRef } from "react";
import { LANGUAGES, type Language } from "@/lib/email/draftTypes";
import { emailLookupFor } from "@/lib/email/lookup";
import { linkedInOf } from "@/lib/leads/linkedin";
import type { EmailStatus, Lead, LeadEmail } from "@/lib/leads/types";
import { leadKey } from "@/lib/workspace/store";
import { Consent } from "../Consent";
import { useFocusAfterWork } from "../useFocusNext";
import { UI } from "../wording";
import { DraftPanel, type OpenDraft } from "./DraftPanel";
import type { Where } from "./wrongMail";

// In the panel of one lead: what can be done with that one person.

const STATUS: Record<EmailStatus, string> = { verified: UI.emailVerified, guessed: UI.emailGuessed, unknown: UI.emailUnknown };
const LANGUAGE: Record<Language, string> = { en: UI.langEn, de: UI.langDe };

export type LookupState = { busy: boolean; email?: LeadEmail; message?: string; invented?: boolean };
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
};

function Email({ label, email }: { label: string; email: LeadEmail }) {
  return (
    <p className="break-words">
      <span className="font-medium">{label}: </span>
      {email.address} ({STATUS[email.status]})
    </p>
  );
}

export function LeadActions({ lead, lookup, onFindEmail, draft, onLanguage, onDraft, kept, where }: Props) {
  const group = useId();
  const linkedIn = linkedInOf(lead);
  const canFind = !lead.email && !lookup.email && emailLookupFor(lead).offered;
  // "Find email" goes when an address is found: the keyboard goes to the answer. "Draft email" is only off for a moment.
  const answer = useRef<HTMLDivElement>(null);
  const draftButton = useRef<HTMLButtonElement>(null);
  const toAnswer = useFocusAfterWork(lookup.busy, () => answer.current);
  const toDraft = useFocusAfterWork(draft.busy, () => draftButton.current);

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
            onClick={() => {
              toAnswer();
              onFindEmail();
            }}
          >
            {lookup.busy ? UI.findingEmail : UI.findEmail}
          </button>
          <Consent id={`${group}-lookup`}>{UI.lookupNotice}</Consent>
        </div>
      )}
      <div ref={answer} role="status" tabIndex={-1}>
        {lookup.email && <Email label={UI.emailFound} email={lookup.email} />}
        {lookup.message && <p className="font-medium">{lookup.message}</p>}
        {lookup.invented && <p className="text-muted">{UI.emailInvented}</p>}
      </div>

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
            ref={draftButton}
            type="button"
            className="btn-primary"
            aria-describedby={`${group}-draft`}
            disabled={draft.busy}
            onClick={() => {
              toDraft();
              onDraft();
            }}
          >
            {draft.busy ? UI.drafting : UI.draftEmail}
          </button>
        </div>
        <Consent id={`${group}-draft`}>{UI.draftNotice}</Consent>
      </div>

      {draft.open ? <DraftPanel name={lead.person.fullName} shown={draft.open} saved={draft.saved} leadKey={leadKey(lead)} where={where} /> : kept && <DraftPanel name={lead.person.fullName} shown={kept} heading={UI.savedDraftFor} leadKey={leadKey(lead)} where={where} />}
    </div>
  );
}
