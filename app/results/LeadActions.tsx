"use client";

import { useId } from "react";
import { LANGUAGES, type Language } from "@/lib/email/draftTypes";
import { emailLookupFor } from "@/lib/email/lookup";
import { openableLinkedIn } from "@/lib/leads/linkedin";
import type { EmailStatus, Lead, LeadEmail } from "@/lib/leads/types";
import { button } from "../profile/ChipField";
import { UI } from "../wording";
import { DraftPanel, type OpenDraft } from "./DraftPanel";

// Under a lead: the tick box that picks it and, once picked, what can be done with that one person.

const STATUS: Record<EmailStatus, string> = { verified: UI.emailVerified, guessed: UI.emailGuessed, unknown: UI.emailUnknown };
const LANGUAGE: Record<Language, string> = { en: UI.langEn, de: UI.langDe };

export type LookupState = { busy: boolean; email?: LeadEmail; message?: string; invented?: boolean };
export type DraftState = { language: Language; busy: boolean; open?: OpenDraft; saved?: boolean };

type Props = {
  lead: Lead;
  picked: boolean;
  onPick: (picked: boolean) => void;
  lookup: LookupState;
  onFindEmail: () => void;
  draft: DraftState;
  onLanguage: (language: Language) => void;
  onDraft: () => void;
};

function Email({ label, email }: { label: string; email: LeadEmail }) {
  return (
    <p className="mt-2 break-words">
      <span className="font-medium">{label}: </span>
      {email.address} ({STATUS[email.status]})
    </p>
  );
}

export function LeadActions({ lead, picked, onPick, lookup, onFindEmail, draft, onLanguage, onDraft }: Props) {
  const group = useId();
  const linkedIn = openableLinkedIn(lead);
  const canFind = !lead.email && !lookup.email && emailLookupFor(lead).offered;

  return (
    <div className="mt-2 border-t border-ink/15 pt-2 text-sm">
      <label className="flex min-h-11 items-center gap-2 font-semibold">
        <input type="checkbox" className="size-5" checked={picked} onChange={(e) => onPick(e.target.checked)} />
        <span>
          {UI.pick}
          <span className="sr-only"> {lead.person.fullName}</span>
        </span>
      </label>

      {picked && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            {canFind && (
              <button type="button" className={button} disabled={lookup.busy} onClick={onFindEmail}>
                {lookup.busy ? UI.findingEmail : UI.findEmail}
              </button>
            )}
            {linkedIn && (
              <a href={linkedIn} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-teal underline">
                {UI.linkedin}
              </a>
            )}
          </div>
          {lead.email && <Email label={UI.emailInRecord} email={lead.email} />}
          <div role="status">
            {lookup.email && <Email label={UI.emailFound} email={lookup.email} />}
            {lookup.message && <p className="mt-2 font-medium">{lookup.message}</p>}
            {lookup.invented && <p className="italic">{UI.emailInvented}</p>}
          </div>

          <div className="mt-2 flex flex-wrap items-end gap-3">
            <fieldset>
              <legend className="font-semibold">{UI.language}</legend>
              <div className="flex gap-4">
                {LANGUAGES.map((language) => (
                  <label key={language} className="flex min-h-11 items-center gap-2">
                    <input type="radio" name={group} className="size-5" checked={draft.language === language} onChange={() => onLanguage(language)} />
                    {LANGUAGE[language]}
                  </label>
                ))}
              </div>
            </fieldset>
            <button type="button" className={button} disabled={draft.busy} onClick={onDraft}>
              {draft.busy ? UI.drafting : UI.draftEmail}
            </button>
          </div>
          {draft.open && <DraftPanel name={lead.person.fullName} shown={draft.open} saved={draft.saved} />}
        </>
      )}
    </div>
  );
}
