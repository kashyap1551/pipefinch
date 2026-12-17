"use client";

import { useRef } from "react";
import { EXPORT_TARGETS, type ExportTarget } from "@/lib/csv/export";
import { fill } from "../fill";
import { UI } from "../wording";

// "Export" in the top bar: the picked leads or, with none picked, the leads shown, as a file for one of the two CRMs.

export const TARGET_NAME: Record<ExportTarget, string> = { hubspot: UI.hubspot, pipedrive: UI.pipedrive };
const TARGET_HELP: Record<ExportTarget, string> = { hubspot: UI.exportHelpHubspot, pipedrive: UI.exportHelpPipedrive };

type Props = { count: number; picked: boolean; onExport: (target: ExportTarget) => void; /** False where another button is the view's main one. */ primary?: boolean };

export function ExportMenu({ count, picked, onExport, primary = true }: Props) {
  const box = useRef<HTMLDetailsElement>(null);

  function close(refocus: boolean) {
    if (!box.current) return;
    box.current.open = false;
    if (refocus) box.current.querySelector("summary")?.focus();
  }

  return (
    <details
      ref={box}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape") close(true);
      }}
      // Closed when the keyboard goes elsewhere, so that it covers nothing it goes to. With no new place (a press on a part that
      // takes no keyboard) it stays, as before.
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(false);
      }}
    >
      <summary className={primary ? "btn-primary" : "btn"}>{UI.exportTop}</summary>
      <div className="card absolute right-0 z-30 mt-1 flex w-72 flex-col gap-2 p-3 shadow-lg">
        <p className="text-muted">{fill(picked ? UI.exportTicked : UI.exportAllShown, { count })}</p>
        {EXPORT_TARGETS.map((target) => (
          <button
            key={target}
            type="button"
            className="btn"
            disabled={count === 0}
            onClick={() => {
              onExport(target);
              close(true);
            }}
          >
            {TARGET_NAME[target]}
          </button>
        ))}
        {/* PF-96: text only, after the buttons, so that Tab from the last button still leaves the menu. */}
        {EXPORT_TARGETS.map((target) => (
          <p key={target} className="text-sm text-muted">
            {TARGET_HELP[target]}
          </p>
        ))}
      </div>
    </details>
  );
}
