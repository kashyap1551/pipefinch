import Link from "next/link";
import { UI } from "./wording";

// Under every page (app/layout.tsx).

export function Footer() {
  return (
    <footer className="mx-auto mt-auto w-full max-w-3xl px-4 pb-8 text-sm">
      <nav aria-label={UI.footerName} className="border-t border-ink/15 pt-3">
        <Link href="/privacy" className="inline-flex min-h-11 items-center font-semibold text-teal underline">
          {UI.footerPrivacy}
        </Link>
      </nav>
    </footer>
  );
}
