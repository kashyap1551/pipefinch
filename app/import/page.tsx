import type { Metadata } from "next";
import Link from "next/link";
import { UI } from "../wording";
import { ImportScreen } from "./ImportScreen";

export const metadata: Metadata = { title: UI.importTitle };

export default function ImportPage() {
  return (
    <main className="page">
      <nav aria-label={UI.moreWays} className="flex flex-wrap gap-4 text-sm font-semibold text-teal">
        <Link href="/start" className="underline">
          {UI.homeLink}
        </Link>
        <Link href="/profile" className="underline">
          {UI.profileLink}
        </Link>
      </nav>
      <h1 className="mt-2 text-3xl font-bold">{UI.importHeading}</h1>
      <ImportScreen />
    </main>
  );
}
