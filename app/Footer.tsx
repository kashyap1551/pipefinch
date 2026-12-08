import Link from "next/link";
import { UI } from "./wording";

// Under every page (app/Shell.tsx).

export function Footer() {
  return (
    <footer className="mt-auto text-sm">
      <nav aria-label={UI.footerName} className="column flex flex-wrap gap-x-5 border-t border-subtle py-2">
        <Link href="/privacy" className="text-link">
          {UI.footerPrivacy}
        </Link>
        <Link href="/plans" className="text-link">
          {UI.footerPlans}
        </Link>
      </nav>
    </footer>
  );
}
