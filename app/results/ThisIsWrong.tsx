"use client";

import { useId, useState } from "react";
import { UI } from "../wording";
import { NOTE_MAX, WRONG_CHOICES, wrongMailto, type Where, type WrongChoice } from "./wrongMail";

// A small link that opens a short form; its button is a mailto: link. Nothing is kept and nothing goes to a server.

export function ThisIsWrong({ preset, ...where }: Where & { preset?: WrongChoice }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<WrongChoice | undefined>(preset);
  const [note, setNote] = useState("");

  return (
    <div>
      <button type="button" className="text-link cursor-pointer text-xs underline" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        {UI.thisIsWrong}
      </button>
      {open && (
        <div id={id} className="mt-1 flex flex-col items-start gap-2 rounded-control border border-line bg-surface p-3">
          <fieldset>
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
