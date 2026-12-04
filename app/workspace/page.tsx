import type { Metadata } from "next";
import Link from "next/link";
import { UI } from "../wording";
import { WorkspaceScreen } from "./WorkspaceScreen";

export const metadata: Metadata = { title: UI.workspaceTitle };

export default function WorkspacePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <nav className="flex flex-wrap gap-4 text-sm font-semibold text-teal">
        <Link href="/" className="underline">
          {UI.homeLink}
        </Link>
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
