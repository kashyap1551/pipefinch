import type { Metadata } from "next";
import { TopBar } from "../TopBar";
import { CONTACT, PRIVACY } from "./text";

export const metadata: Metadata = { title: PRIVACY.title, description: PRIVACY.intro };

/** A sentence of the page; the contact address in it is a mail link. */
function Line({ text }: { text: string }) {
  const [before, after] = text.split(CONTACT);
  if (after === undefined) return text;
  return (
    <>
      {before}
      <a href={`mailto:${CONTACT}`} className="link">
        {CONTACT}
      </a>
      {after}
    </>
  );
}

export default function PrivacyPage() {
  return (
    <>
      <TopBar title={PRIVACY.heading} />
      <main className="page page-narrow">
        <p>{PRIVACY.intro}</p>
        {PRIVACY.sections.map((section, index) => (
          <section key={section.heading} aria-labelledby={`privacy-${index}`} className="mt-5">
            <h2 id={`privacy-${index}`} className="section-heading">
              {section.heading}
            </h2>
            <ul className="card mt-2 flex flex-col gap-2">
              {section.lines.map((line) => (
                <li key={line} className="break-words">
                  <Line text={line} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </>
  );
}
