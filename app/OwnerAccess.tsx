"use client";

import { useSession } from "./session";
import { UI } from "./wording";

// The owner's access code. Not in a form, so no browser offers to save it; kept in page memory only (session.tsx).

export function OwnerAccess() {
  const { accessCode, setAccessCode } = useSession();
  return (
    <details className="card py-0 md:py-1">
      <summary className="min-h-8 cursor-pointer content-center font-semibold md:min-h-9">{UI.ownerHeading}</summary>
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
      <p id="access-note" className="mt-1 pb-2 text-muted">
        {UI.ownerNote}
      </p>
    </details>
  );
}
