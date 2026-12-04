import type { Metadata } from "next";
import Link from "next/link";
import { EXAMPLE_IDS } from "@/lib/demo/examples";
import { UI } from "../wording";
import { ProfileBuilder } from "./ProfileBuilder";

export const metadata: Metadata = { title: UI.builderTitle };

/** `?example=T1` opens the builder with that example already chosen ("Try the demo" on the landing page). Nothing else is read. */
export default async function ProfilePage({ searchParams }: PageProps<"/profile">) {
  const { example } = await searchParams;
  const startWith = EXAMPLE_IDS.find((id) => id === example);
  return (
    <main className="page">
      <nav aria-label={UI.moreWays} className="flex flex-wrap gap-4 text-sm font-semibold text-teal">
        <Link href="/start" className="underline">
          {UI.homeLink}
        </Link>
        <Link href="/import" className="underline">
          {UI.importLink}
        </Link>
      </nav>
      <h1 className="mt-2 text-3xl font-bold">{UI.builderHeading}</h1>
      <ProfileBuilder key={startWith ?? ""} startWith={startWith} />
    </main>
  );
}
