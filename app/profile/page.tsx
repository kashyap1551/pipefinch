import type { Metadata } from "next";
import Link from "next/link";
import { UI } from "../wording";
import { ProfileBuilder } from "./ProfileBuilder";

export const metadata: Metadata = { title: UI.builderTitle };

export default function ProfilePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <p>
        <Link href="/" className="text-sm font-semibold text-teal underline">
          {UI.homeLink}
        </Link>
      </p>
      <h1 className="mt-2 text-3xl font-bold">{UI.builderHeading}</h1>
      <ProfileBuilder />
    </main>
  );
}
