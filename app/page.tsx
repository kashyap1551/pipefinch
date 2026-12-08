import type { Metadata } from "next";
import Link from "next/link";
import { exampleRanking } from "./exampleRanking";
import { Icon } from "./icons";
import { Field, FitBadge } from "./LeadCard";
import { leadNumbers } from "./results/numbers";
import { noteFor, plainNote, plainReason } from "./results/plainReason";
import { Ribbons } from "./Ribbons";
import { UI } from "./wording";

export const metadata: Metadata = { title: UI.landingTitle };

const STEPS: [title: string, text: string][] = [
  [UI.stepDescribe, UI.stepDescribeText],
  [UI.stepCheck, UI.stepCheckText],
  [UI.stepRank, UI.stepRankText],
];

/** "Try the demo" opens the tool with this example filled in (lib/demo/examples.ts). */
const DEMO_EXAMPLE = "US";
const REPOSITORY = "https://github.com/kashyap1551/pipefinch";

// The first page, outside the app's frame: what it is in one line, the way in, a picture of the Leads page, and three steps. The
// tool itself starts at /start. The picture is a screenshot of this app with its invented demo leads, made by
// e2e/homePicture.e2e.ts ("npm run picture:home"). It is a website, dark whatever the visitor's setting (PF-54; app/globals.css,
// ".site"), so it offers no choice of theme.
export default function Landing() {
  // The two floating cards say what the picture shows: the best lead with one reason from its record, and a count.
  const { ranked } = exampleRanking();
  const { lead, fit, reasons, notes } = ranked[0];
  const reason = reasons[0];
  const note = noteFor(notes, reason.criterion);
  const strong = leadNumbers(ranked, new Set())[0];

  return (
    <>
      <div aria-hidden="true" className="site-light">
        <div className="site-glow" />
        <div className="site-grid" />
        <Ribbons />
      </div>

      <header className="px-3 md:px-6">
        <div className="site-nav">
          <p className="inline-flex items-center gap-2.5 text-base font-semibold tracking-tight">
            <span className="logo">
              <Icon name="mark" />
            </span>
            {UI.brand}
          </p>
          <nav className="hidden gap-7 font-medium text-muted md:flex">
            <a href="#how-it-works" className="inline-flex min-h-9 items-center hover:text-ink">
              {UI.stepsHeading}
            </a>
            <Link href="/plans" className="inline-flex min-h-9 items-center hover:text-ink">
              {UI.footerPlans}
            </Link>
            <Link href="/privacy" className="inline-flex min-h-9 items-center hover:text-ink">
              {UI.footerPrivacy}
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {/* The start screen's own access-code box, opened and ready (app/OwnerAccess.tsx). */}
            <Link href="/start#access-code" className="inline-flex min-h-10 items-center rounded-full px-3 font-medium hover:bg-hover">
              {UI.landingAccess}
            </Link>
            <Link href="/start" className="btn max-sm:hidden">
              {UI.navFind}
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="column flex flex-col items-center pt-12 text-center md:pt-20">
          <h1 className="site-title rise max-w-4xl">{UI.landingPromise}</h1>
          <p className="hero-line rise rise-2 mt-4 max-w-2xl">{UI.landingLine}</p>
          <div className="rise rise-3 flex flex-col items-center">
            <div className="mt-8 flex flex-wrap items-start justify-center gap-3">
              <Link href={`/start?example=${DEMO_EXAMPLE}`} className="btn-primary btn-large">
                {UI.tryDemo}
              </Link>
              <div className="flex flex-col items-center">
                <a href={REPOSITORY} rel="noreferrer" className="btn btn-large">
                  {UI.viewGitHub}
                </a>
                <Link href="/plans" className="text-link text-ink underline underline-offset-4">
                  {UI.landingPlans}
                </Link>
              </div>
            </div>
            <p className="mt-1 max-w-xl text-xs text-muted">{UI.landingNote}</p>
          </div>
        </section>

        <figure aria-label={UI.previewName} className="column rise rise-4 mt-10 max-w-5xl md:mt-14">
          <figcaption className="mb-3 text-center text-xs text-muted">{UI.previewNote}</figcaption>
          <div className="site-shot">
            <div aria-hidden="true" className="site-shot-glow" />
            <div className="site-frame">
              <picture>
                <source media="(max-width: 639px)" srcSet="/home/leads-phone.png" width={390} height={720} />
                <img src="/home/leads.png" width={1280} height={900} alt={UI.previewAlt} />
              </picture>
            </div>
            <div aria-hidden="true" className="site-float top-1/2 -left-16 w-72">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{lead.person.fullName}</span>
                <FitBadge fit={fit} />
              </div>
              <p className="mt-2">{note ? plainNote(note, lead) : plainReason(reason)}</p>
              <p className="mt-2 text-xs text-muted">
                <Field path={reason.fieldPath} value={reason.value} />
              </p>
            </div>
            <div aria-hidden="true" className="site-float -top-8 -right-10 w-52">
              <div className="flex items-center gap-3">
                <span className="tile">
                  <Icon name={strong.icon} />
                </span>
                <p>
                  <span className="number">{strong.value}</span> <span className="number-label">{strong.label}</span>
                </p>
              </div>
            </div>
          </div>
        </figure>

        <section id="how-it-works" aria-labelledby="steps-heading" className="column relative py-24">
          <div aria-hidden="true" className="site-side-glow top-0 -left-52" />
          <div aria-hidden="true" className="site-side-glow -right-52 -bottom-20" />
          <h2 id="steps-heading" className="site-heading text-center">
            {UI.stepsHeading}
          </h2>
          <ol aria-labelledby="steps-heading" className="mt-10 grid gap-4 sm:grid-cols-3">
            {STEPS.map(([title, text], index) => (
              <li key={title} className="card">
                <span aria-hidden="true" className="tile font-semibold">
                  {index + 1}
                </span>
                <h3 className="mt-5 text-lg font-medium">{title}</h3>
                <p className="mt-2 text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  );
}
