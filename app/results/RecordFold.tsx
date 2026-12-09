"use client";

import { useRef, type ReactNode } from "react";

// "Show the record" in a lead's panel. Opened low down, its lines would appear under the fold: they are brought into view and given
// the keyboard (PF-60).

export function RecordFold({ summary, children }: { summary: string; children: ReactNode }) {
  const fields = useRef<HTMLUListElement>(null);
  return (
    <details
      className="mt-2"
      onToggle={(e) => {
        if (!e.currentTarget.open) return;
        fields.current?.scrollIntoView({ block: "nearest" });
        fields.current?.focus({ preventScroll: true });
      }}
    >
      <summary className="min-h-10 cursor-pointer content-center font-medium">{summary}</summary>
      <ul ref={fields} data-record tabIndex={-1} className="mt-1 flex flex-col gap-1 text-xs text-muted">
        {children}
      </ul>
    </details>
  );
}
