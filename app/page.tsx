import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "./icons";
import { ThemeButton } from "./ThemeSwitch";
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
// e2e/homePicture.e2e.ts ("npm run picture:home").
export default function Landing() {
  return (
    <>
      <header>
        <div className="column flex h-20 items-center gap-3 md:gap-8">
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
            <ThemeButton />
            {/* The start screen's own access-code box, opened and ready (app/OwnerAccess.tsx). */}
            <Link href="/start#access-code" className="inline-flex min-h-10 items-center rounded-control px-2 font-medium hover:bg-hover">
              {UI.landingAccess}
            </Link>
            <Link href="/start" className="btn max-sm:hidden">
              {UI.navFind}
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="first-screen border-b border-subtle">
          <div className="column flex flex-col items-center pt-6 text-center md:pt-10">
            <h1 className="hero-title max-w-4xl">{UI.landingPromise}</h1>
            <p className="hero-line mt-4 max-w-2xl">{UI.landingLine}</p>
            <div className="mt-6 flex flex-wrap items-start justify-center gap-3">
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

          <figure aria-label={UI.previewName} className="column mt-6 max-w-5xl">
            <figcaption className="mb-2 text-center text-xs text-muted">{UI.previewNote}</figcaption>
            <div className="relative">
              <div aria-hidden="true" className="glow" />
              <div className="frame">
                <picture>
                  <source media="(max-width: 639px)" srcSet="/home/leads-phone.png" width={390} height={720} />
                  <img src="/home/leads.png" width={1280} height={900} alt={UI.previewAlt} />
                </picture>
              </div>
            </div>
          </figure>
        </section>

        <section id="how-it-works" aria-labelledby="steps-heading" className="column py-14">
          <h2 id="steps-heading" className="headline text-center">
            {UI.stepsHeading}
          </h2>
          <ol aria-labelledby="steps-heading" className="mt-6 grid gap-4 sm:grid-cols-3">
            {STEPS.map(([title, text], index) => (
              <li key={title} className="card">
                <span aria-hidden="true" className="tile font-semibold">
                  {index + 1}
                </span>
                <h3 className="mt-3 text-base font-semibold">{title}</h3>
                <p className="mt-1 text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  );
}
