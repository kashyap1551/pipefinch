import type { Metadata } from "next";
import { PRIVACY } from "./text";

export const metadata: Metadata = { title: PRIVACY.title };

export default function PrivacyPage() {
  return (
    <main className="page">
      <h1 className="text-3xl font-bold">{PRIVACY.heading}</h1>
      <p className="mt-3">{PRIVACY.intro}</p>
      {PRIVACY.sections.map((section, index) => (
        <section key={section.heading} aria-labelledby={`privacy-${index}`} className="mt-6">
          <h2 id={`privacy-${index}`} className="section-heading">
            {section.heading}
          </h2>
          <ul className="card mt-2 flex flex-col gap-2">
            {section.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
