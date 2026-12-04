import Link from "next/link";
import { UI } from "./wording";

// Under every page (app/Shell.tsx).

export function Footer() {
  return (
    <footer className="mt-auto text-sm">
      <nav aria-label={UI.footerName} className="column border-t border-line py-2">
        <Link href="/privacy" className="text-link">
          {UI.footerPrivacy}
        </Link>
      </nav>
    </footer>
  );
}
