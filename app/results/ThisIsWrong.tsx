"use client";

import { useEffect, useId, useRef, useState } from "react";
import { UI } from "../wording";
import { NOTE_MAX, WRONG_CHOICES, wrongMailto, type Where, type WrongChoice } from "./wrongMail";

// A small link ("Report a wrong lead" or "Report a wrong draft") that opens a short form; its button is a mailto: link. Nothing is kept and nothing goes to a server.

export function ThisIsWrong({ preset, ...where }: Where & { preset?: WrongChoice }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<WrongChoice | undefined>(preset);
  const [note, setNote] = useState("");
  const form = useRef<HTMLDivElement>(null);
  const question = useRef<HTMLFieldSetElement>(null);
  // The form opens under its link, often below the fold: bring it into view, with the keyboard on its question (PF-60).
  useEffect(() => {
    if (!open) return;
    form.current?.scrollIntoView({ block: "nearest" });
    question.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <div>
      <button type="button" className="text-link cursor-pointer text-xs underline" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        {/* Only the link under a draft comes with a choice made. */}
        {preset ? UI.reportDraft : UI.reportLead}
      </button>
      {open && (
        <div ref={form} id={id} className="mt-1 flex flex-col items-start gap-2 rounded-xl bg-sunken p-3">
          <fieldset ref={question} tabIndex={-1}>
            <legend className="font-medium">{UI.wrongWhat}</legend>
            {WRONG_CHOICES.map((value) => (
              <label key={value} className="flex min-h-9 cursor-pointer items-center gap-2">
                <input type="radio" name={`${id}-what`} className="size-4 shrink-0 accent-accent" checked={choice === value} onChange={() => setChoice(value)} />
                {value}
              </label>
            ))}
          </fieldset>
          <label className="flex w-full flex-col gap-1">
            <span className="font-medium">{UI.wrongNote}</span>
            <textarea className="input w-full py-1" rows={3} maxLength={NOTE_MAX} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          {choice ? (
            <a className="btn" href={wrongMailto({ choice, note, ...where })}>
              {UI.wrongOpen}
            </a>
          ) : (
            <button type="button" className="btn" disabled>
              {UI.wrongOpen}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
