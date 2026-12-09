"use client";

import { useState } from "react";
import type { Icp } from "@/lib/icp/types";
import { ProfileFacts } from "../ProfileSummary";
import { useMedia } from "../useMedia";

// The profile a list is ranked against, as one line that opens on a press: open on a computer, closed on a phone, until the user
// chooses. What shows before the browser takes over is set by the style sheet, so nothing jumps.

export function ProfileFold({ icp, heading }: { icp: Icp; heading: string }) {
  const [chosen, setChosen] = useState<boolean | null>(null);
  const wide = useMedia("(width >= 48rem)"); // Tailwind's `md`, from where the sidebar shows
  const open = chosen ?? wide;
  return (
    <section aria-labelledby="summary-heading" className="card card-fold min-w-0 py-0 md:py-1">
      <h2 id="summary-heading" className="card-heading">
        <button data-qa-small="on a phone the folded lines are 32px, so that what is under them starts high" type="button" aria-expanded={open} aria-controls="summary-facts" className="flex min-h-8 w-full cursor-pointer items-center gap-1.5 text-left md:min-h-10" onClick={() => setChosen(!open)}>
          <span aria-hidden="true" className={`inline-block w-3 shrink-0 text-center text-xs ${chosen === null ? "md:rotate-90" : chosen ? "rotate-90" : ""}`}>
            ▶
          </span>
          <span className="min-w-0 truncate">{heading}</span>
        </button>
      </h2>
      <div id="summary-facts" className={`pb-2 ${chosen === null ? "hidden md:block" : chosen ? "" : "hidden"}`}>
        <ProfileFacts icp={icp} className="flex flex-wrap gap-x-4 text-xs leading-[1.125rem]" />
      </div>
    </section>
  );
}
