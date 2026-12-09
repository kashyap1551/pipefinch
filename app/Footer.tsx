"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UI } from "./wording";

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
    </footer>
  );
}
