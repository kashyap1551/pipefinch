import type { Metadata } from "next";
import Link from "next/link";
import { UI } from "../wording";
import { ProfileBuilder } from "./ProfileBuilder";

export const metadata: Metadata = { title: UI.builderTitle };

export default function ProfilePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <nav className="flex flex-wrap gap-4 text-sm font-semibold text-teal">
        <Link href="/" className="underline">
          {UI.homeLink}
        </Link>
        <Link href="/import" className="underline">
          {UI.importLink}
        </Link>
        <Link href="/workspace" className="underline">
          {UI.workspaceLink}
        </Link>
      </nav>
      <h1 className="mt-2 text-3xl font-bold">{UI.builderHeading}</h1>
      <ProfileBuilder />
    </main>
  );
}
