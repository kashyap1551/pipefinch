import type { Metadata } from "next";
import Link from "next/link";
import { UI } from "./wording";

export const metadata: Metadata = { title: UI.landingTitle };

const STEPS: [title: string, text: string][] = [
  [UI.stepDescribe, UI.stepDescribeText],
  [UI.stepCheck, UI.stepCheckText],
  [UI.stepRank, UI.stepRankText],
];

/** "Try the demo" opens the tool with this example filled in (lib/demo/examples.ts). */
const DEMO_EXAMPLE = "US";

// The landing page: what it is, in one line and three steps. The tool itself is at /start and /profile.
export default function Landing() {
  return (
    <main className="page">
      <h1 className="text-4xl font-bold text-balance sm:text-5xl">{UI.landingPromise}</h1>

      <section aria-labelledby="steps-heading" className="mt-8">
        <h2 id="steps-heading" className="section-heading">
          {UI.stepsHeading}
        </h2>
        <ol aria-labelledby="steps-heading" className="mt-2 grid gap-3 sm:grid-cols-3">
          {STEPS.map(([title, text], index) => (
            <li key={title} className="card">
              <span aria-hidden="true" className="inline-flex size-8 items-center justify-center rounded-full bg-teal font-bold text-on-teal">
                {index + 1}
              </span>
              <h3 className="mt-2 font-semibold">{title}</h3>
              <p className="mt-1 text-sm">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-8">
        <Link href={`/profile?example=${DEMO_EXAMPLE}`} className="inline-flex min-h-12 items-center rounded-control border border-teal bg-teal px-6 font-semibold text-on-teal">
          {UI.tryDemo}
        </Link>
      </p>
      <p className="notice mt-4 text-sm">{UI.landingNote}</p>
    </main>
  );
}
