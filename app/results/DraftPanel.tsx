"use client";

import { useState } from "react";
import type { Language } from "@/lib/email/draftTypes";
import type { DraftView } from "@/lib/email/draftView";
import { button } from "../profile/ChipField";
import { UI } from "../wording";

// One email draft: where it came from, the text, the facts of the record it rests on, the consent note, and Copy. Nothing is sent.

export type OpenDraft = DraftView & { language: Language };

type Props = {
  name: string;
  shown: OpenDraft;
  /** Says that the draft is kept in this browser. */
  saved?: boolean;
  /** Words before the name; a saved draft is not headed like a fresh one. */
  heading?: string;
  /** Under a lead card the panel's heading is a level below the lead's name; elsewhere one level higher. */
  level?: 3 | 4;
};

export function DraftPanel({ name, shown, saved, heading = UI.draftHeading, level = 4 }: Props) {
  const Heading = level === 3 ? "h3" : "h4";
  const [copy, setCopy] = useState<{ of: string; message: string } | null>(null);
  const { draft, language } = shown;
  const text = `${draft.subject}\n\n${draft.body}`;

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setCopy({ of: text, message: UI.copied });
    } catch {
      setCopy({ of: text, message: UI.copyFailed });
    }
  }

  return (
    <section aria-label={`${heading} ${name}`} className="mt-3 rounded border border-teal bg-paper px-3 py-3">
      <Heading className="font-semibold">
        {heading} {name}
      </Heading>
      {shown.source === "template" && shown.problem && (
        <p role="alert" className="mt-1 font-medium break-words">
          {shown.problem}
        </p>
      )}
      <p className="mt-1">
        {shown.source === "ai" ? UI.draftAi : UI.draftTemplate}
        {shown.source === "template" && shown.why && ` ${shown.why === "ai_off" ? UI.draftAiOff : UI.draftNoAccess}`}
      </p>
      <div className="mt-2 rounded bg-white px-3 py-2">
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
      <ul aria-label={UI.draftFacts}>
        {draft.factsUsed.map((fact) => (
          <li key={fact.fieldPath} className="break-words">
            <code className="font-mono text-xs">{fact.fieldPath}</code> = {fact.value}
          </li>
        ))}
      </ul>
      <p className="mt-2 border-l-4 border-orange bg-white px-3 py-2">{UI.consentNote}</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" className={button} onClick={() => void copyText()}>
          {UI.copy}
        </button>
        <p role="status">{copy?.of === text ? copy.message : ""}</p>
        {saved && <p>{UI.savedHere}</p>}
      </div>
    </section>
  );
}
