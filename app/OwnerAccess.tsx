"use client";

import { useEffect, useRef } from "react";
import { useSession } from "./session";
import { CONTACT_EMAIL, UI } from "./wording";

// The owner's access code. Not in a form, so no browser offers to save it; kept in page memory only (session.tsx).
// An address that ends in "#access-code" (the home page's "Enter access code") opens the box and puts the keyboard in it.

export function OwnerAccess() {
  const { accessCode, setAccessCode } = useSession();
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (window.location.hash !== "#access-code" || !box.current) return;
    box.current.open = true;
    box.current.querySelector("input")?.focus();
  }, []);
  return (
    <details ref={box} className="card card-fold py-0 md:py-1">
      <summary data-qa-small="on a phone the folded lines are 32px, so that what is under them starts high" className="min-h-8 cursor-pointer content-center font-semibold md:min-h-10">{UI.ownerHeading}</summary>
      <label htmlFor="access-code" className="mt-1 block font-semibold">
        {UI.ownerLabel}
      </label>
      <input
        id="access-code"
        type="password"
        autoComplete="off"
        spellCheck={false}
        className="input mt-1 w-full"
        aria-describedby="access-note"
        value={accessCode}
        onChange={(e) => setAccessCode(e.target.value)}
      />
      <p id="access-note" className="mt-1 text-muted">
        {UI.ownerNote}
      </p>
      {/* PF-97: where the code is to be had; the address is a link. */}
      <p className="pb-2 text-muted wrap-anywhere">
        {UI.ownerWhere.split(CONTACT_EMAIL)[0]}
        <a href={`mailto:${CONTACT_EMAIL}`} className="text-link">
          {CONTACT_EMAIL}
        </a>
        {UI.ownerWhere.split(CONTACT_EMAIL)[1]}
      </p>
    </details>
  );
}
