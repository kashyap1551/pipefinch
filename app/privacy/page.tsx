import type { Metadata } from "next";
import Link from "next/link";
import { UI } from "../wording";
import { PRIVACY } from "./text";

export const metadata: Metadata = { title: PRIVACY.title };

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <nav className="flex flex-wrap gap-4 text-sm font-semibold text-teal">
        <Link href="/" className="underline">
          {UI.homeLink}
        </Link>
      </nav>
      <h1 className="mt-2 text-3xl font-bold">{PRIVACY.heading}</h1>
      <p className="mt-3">{PRIVACY.intro}</p>
      {PRIVACY.sections.map((section, index) => (
        <section key={section.heading} aria-labelledby={`privacy-${index}`} className="mt-6">
          <h2 id={`privacy-${index}`} className="text-lg font-semibold text-teal">
            {section.heading}
          </h2>
          <ul className="mt-2 flex flex-col gap-2 bg-white px-4 py-3">
            {section.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
