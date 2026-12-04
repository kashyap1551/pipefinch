import Link from "next/link";
import { UI } from "./wording";

// Under every page (app/layout.tsx).

export function Footer() {
  return (
    <footer className="column mt-auto pb-8 text-sm">
      <nav aria-label={UI.footerName} className="border-t border-line pt-3">
        <Link href="/privacy" className="text-link">
          {UI.footerPrivacy}
        </Link>
      </nav>
    </footer>
  );
}
