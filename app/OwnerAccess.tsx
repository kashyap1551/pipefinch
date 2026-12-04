"use client";

import { useSession } from "./session";
import { control } from "./profile/ChipField";
import { UI } from "./wording";

// The owner's access code. Not in a form, so no browser offers to save it; kept in page memory only (session.tsx).

export function OwnerAccess() {
  const { accessCode, setAccessCode } = useSession();
  return (
    <details className="mt-4 bg-white px-4 py-2">
      <summary className="min-h-11 cursor-pointer content-center font-semibold">{UI.ownerHeading}</summary>
      <label htmlFor="access-code" className="block text-sm font-semibold">
        {UI.ownerLabel}
      </label>
      <input
        id="access-code"
        type="password"
        autoComplete="off"
        spellCheck={false}
        className={`${control} mt-1 w-full`}
        aria-describedby="access-note"
        value={accessCode}
        onChange={(e) => setAccessCode(e.target.value)}
      />
      <p id="access-note" className="mt-1 pb-2 text-sm">
        {UI.ownerNote}
      </p>
    </details>
  );
}
