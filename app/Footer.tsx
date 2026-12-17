"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CASE_STUDY_URL, UI } from "./wording";

// Under every page (app/Shell.tsx). The link to the page you are on is marked as such and drawn as plain words: pressing it would
// show nothing (PF-61; app/globals.css).

export function Footer() {
  const path = usePathname();
  const here = (href: string) => (path === href ? ("page" as const) : undefined);
  return (
    <footer className="mt-auto text-sm">
      <nav aria-label={UI.footerName} className="column flex flex-wrap gap-x-5 border-t border-subtle py-2">
        <Link href="/privacy" className="text-link" aria-current={here("/privacy")}>
          {UI.footerPrivacy}
        </Link>
        <Link href="/plans" className="text-link" aria-current={here("/plans")}>
          {UI.footerPlans}
        </Link>
      </nav>
      {/* PF-97: on every page. The case study is on the owner's own site, so it opens in a new tab. */}
      <p className="column text-muted">
        {UI.footerBuiltBy} ·{" "}
        <a href={CASE_STUDY_URL} target="_blank" rel="noopener noreferrer" className="text-link">
          {UI.footerCaseStudy}
        </a>
      </p>
      {/* PF-98: on every page too. */}
      <p className="column pb-2 text-muted">{UI.stillBuilding}</p>
    </footer>
  );
}
