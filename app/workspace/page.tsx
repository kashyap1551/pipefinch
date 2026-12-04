import type { Metadata } from "next";
import Link from "next/link";
import { UI } from "../wording";
import { WorkspaceScreen } from "./WorkspaceScreen";

export const metadata: Metadata = { title: UI.workspaceTitle };

export default function WorkspacePage() {
  return (
    <main className="page">
      <nav aria-label={UI.moreWays} className="flex flex-wrap gap-4 text-sm font-semibold text-teal">
        <Link href="/profile" className="underline">
          {UI.profileLink}
        </Link>
        <Link href="/import" className="underline">
          {UI.importLink}
        </Link>
      </nav>
      <h1 className="mt-2 text-3xl font-bold">{UI.workspaceHeading}</h1>
      <WorkspaceScreen />
    </main>
  );
}
