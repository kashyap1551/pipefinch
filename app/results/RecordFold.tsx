"use client";

import { useRef, type ReactNode } from "react";

// A fold in a lead's panel: "Show the record" and (PF-68) "The reasons, one by one". Opened low down, its lines would appear under the
// fold: they are brought into view and given the keyboard (PF-60). The record's lines are small and grey and carry `data-record`; the
// reasons are the list named by `label`, in the panel's own text size.

export function RecordFold({ summary, children, label }: { summary: string; children: ReactNode; label?: string }) {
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
      {label ? (
        <ul ref={fields} aria-label={label} tabIndex={-1} className="mt-1 flex flex-col gap-2">
          {children}
        </ul>
      ) : (
        <ul ref={fields} data-record tabIndex={-1} className="mt-1 flex flex-col gap-1 text-xs text-muted">
          {children}
        </ul>
      )}
    </details>
  );
}
