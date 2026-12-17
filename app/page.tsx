import type { Metadata } from "next";
import Link from "next/link";
import { FIT_NAMES } from "@/lib/ranking/fitNames";
import { exampleRanking } from "./exampleRanking";
import { homePeople, initials } from "./home/people";
import { Rings } from "./home/Rings";
import { Icon } from "./icons";
import { Field, FitBadge } from "./LeadCard";
import { PLANS } from "./plans/text";
import { noteFor, plainNote, plainReason } from "./results/plainReason";
import { CONTACT_EMAIL, UI } from "./wording";

export const metadata: Metadata = { title: UI.landingTitle };

const STEPS: [title: string, text: string][] = [
  [UI.stepDescribe, UI.stepDescribeText],
  [UI.stepCheck, UI.stepCheckText],
  [UI.stepRank, UI.stepRankText],
];

/** The facts in the navy band: sentences already approved (docs/WORDING.md). */
const FACTS = [PLANS.plans[0].items[1], UI.ruleEvidence, UI.outreachNote];

/** "Try the demo" opens the tool with this example filled in (lib/demo/examples.ts). */
const DEMO_EXAMPLE = "US";
const REPOSITORY = "https://github.com/kashyap1551/pipefinch";

/** The faces stand inside the headline, after its fifth word. */
const HEADLINE = UI.landingPromise.split(" ");
const BEFORE_FACES = HEADLINE.slice(0, 5).join(" ");
const AFTER_FACES = HEADLINE.slice(5).join(" ");

// The first page, outside the app's frame, in Pipefinch's own look, "Signal" (PF-55; docs/design/own-look/): a navy hero with rings,
// the picture of the Leads page in a laptop, the three steps on a timeline, lead cards, a navy band of facts and a last button. The
// tool itself starts at /start. The picture is a screenshot of this app with its invented demo leads, made by
// e2e/homePicture.e2e.ts ("npm run picture:home"). Every person on this page is a lead of the example list (app/home/people.ts).
export default function Landing() {
  const { faces, chips, cards } = homePeople(exampleRanking().ranked);

  return (
    <>
      <header className="navy home-header">
        <div className="home-nav">
          <p className="inline-flex items-center gap-2.5 text-base font-semibold tracking-tight">
            <span className="logo">
              <Icon name="mark" />
            </span>
            {UI.brand}
          </p>
          <nav aria-label={UI.brand} className="hidden gap-7 font-medium text-muted md:flex">
            <a href="#how-it-works" className="inline-flex min-h-10 min-w-10 items-center hover:text-ink">
              {UI.stepsHeading}
            </a>
            <Link href="/plans" className="inline-flex min-h-10 min-w-10 items-center hover:text-ink">
              {UI.footerPlans}
            </Link>
            <Link href="/privacy" className="inline-flex min-h-10 min-w-10 items-center hover:text-ink">
              {UI.footerPrivacy}
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {/* The start screen's own access-code box, opened and ready (app/OwnerAccess.tsx). */}
            <Link href="/start#access-code" className="inline-flex min-h-10 items-center rounded-full px-3 font-medium hover:bg-hover">
              {UI.landingAccess}
            </Link>
            <Link href="/start" className="home-white max-sm:hidden">
              {UI.navFind}
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="navy home-hero">
          <Rings />
          <div className="column flex flex-col items-center text-center">
            <h1 className="home-title rise">
              {BEFORE_FACES}{" "}
              <span aria-hidden="true" className="home-faces">
                {faces.map(({ lead }) => (
                  <span data-face key={lead.person.fullName}>
                    {initials(lead.person.fullName)}
                  </span>
                ))}
              </span>{" "}
              {AFTER_FACES}
            </h1>
            <p className="home-line rise rise-2 mt-5 max-w-2xl">{UI.landingLine}</p>
            <div className="rise rise-3 flex flex-col items-center">
              {/* PF-98: two paths, side by side, on a phone as well: the demo (no code, invented leads) and a real search (needs the code). */}
              <div className="mt-8 flex flex-wrap items-start justify-center gap-3">
                <Link href={`/start?example=${DEMO_EXAMPLE}`} className="home-white home-large">
                  {UI.tryDemo}
                </Link>
                <div className="flex flex-col items-center gap-1">
                  <Link href="/start" className="home-ghost home-large">
                    {UI.navFind}
                  </Link>
                  <span className="text-xs text-muted">{UI.needsAccessCode}</span>
                  {/* PF-100: where the code is to be had; the address is a link (same sentence as the access-code box). */}
                  <span className="max-w-xs text-center text-xs text-muted wrap-anywhere">
                    {UI.ownerWhere.split(CONTACT_EMAIL)[0]}
                    <a href={`mailto:${CONTACT_EMAIL}`} className="text-link underline underline-offset-2">
                      {CONTACT_EMAIL}
                    </a>
                    {UI.ownerWhere.split(CONTACT_EMAIL)[1]}
                  </span>
                </div>
              </div>
              <p className="mt-3 flex flex-wrap justify-center gap-x-5">
                <a href={REPOSITORY} rel="noreferrer" className="text-link text-ink underline underline-offset-4">
                  {UI.viewGitHub}
                </a>
                <Link href="/plans" className="text-link text-ink underline underline-offset-4">
                  {UI.landingPlans}
                </Link>
              </p>
              <p className="mt-1 max-w-xl text-xs text-muted">
                {UI.landingNote} {UI.landingDemoStep}
              </p>
              <p className="mt-1 max-w-xl text-xs text-muted">{UI.stillBuilding}</p>
            </div>
          </div>
          {/* Two people on the rings. Decoration: the cards further down say the same, to everyone. */}
          <div aria-hidden="true" className="home-chips">
            {chips.map(({ lead, fit }) => (
              <p data-chip key={lead.person.fullName} className="home-chip">
                <span className="home-face">{initials(lead.person.fullName)}</span>
                <span className="min-w-0">
                  <span className="block font-semibold">{lead.person.fullName}</span>
                  <span className="block text-xs">{lead.person.jobTitle}</span>
                </span>
                <span className={`home-tag home-tag-${fit}`}>{FIT_NAMES[fit]}</span>
              </p>
            ))}
          </div>
        </section>

        <figure aria-label={UI.previewName} className="home-device rise rise-4">
          {/* PF-68: the picture looks like the tool, so the whole of it opens the demo, and a label on it says so. The link is the label
              (a small thing that can show a focus ring); its ::after covers the picture, so that a click anywhere on it is the same link. */}
          <div className="home-preview">
            <div className="home-bezel">
              <picture>
                <source media="(max-width: 639px)" srcSet="/home/leads-phone.png" width={390} height={720} />
                <img src="/home/leads.png" width={1280} height={800} alt={UI.previewAlt} />
              </picture>
            </div>
            <Link href={`/start?example=${DEMO_EXAMPLE}`} className="navy home-white home-open">
              {UI.openDemo}
            </Link>
          </div>
          <div aria-hidden="true" className="home-base" />
          <figcaption className="mt-4 text-center text-xs text-muted">{UI.previewNote}</figcaption>
        </figure>

        <section id="how-it-works" aria-labelledby="steps-heading" className="column home-section">
          <h2 id="steps-heading" className="home-heading">
            {UI.stepsHeading}
          </h2>
          <ol aria-labelledby="steps-heading" className="home-timeline">
            {STEPS.map(([title, text], index) => (
              <li key={title}>
                <span aria-hidden="true" className="home-node">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-site-ink md:text-xl">{title}</h3>
                  <p className="home-text mt-2">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="fit-heading" className="column home-section grid items-center gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <div>
            <h2 id="fit-heading" className="home-heading">
              {UI.ruleHeading}
            </h2>
            {[UI.ruleHigh, UI.ruleMedium, UI.ruleLow].map((rule) => (
              <p key={rule} className="home-text mt-3 max-w-md">
                {rule}
              </p>
            ))}
          </div>
          <ul className="home-leads">
            {cards.map(({ item: { lead, fit, notes }, reason }) => {
              const note = noteFor(notes, reason.criterion);
              return (
                <li data-lead-card key={lead.person.fullName} className="card home-lead">
                  <span aria-hidden="true" className="home-face">
                    {initials(lead.person.fullName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="home-name">{lead.person.fullName}</span>
                      <FitBadge fit={fit} />
                    </div>
                    <span className="home-who">{[lead.person.jobTitle, lead.company.name].filter(Boolean).join(", ")}</span>
                    <p className="mt-2">{note ? plainNote(note, lead) : plainReason(reason)}</p>
                    <p className="mt-1 text-xs text-muted">
                      <Field path={reason.fieldPath} value={reason.value} />
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section data-band className="column home-section">
          <div className="navy home-band">
            {FACTS.map((fact) => (
              <p key={fact}>{fact}</p>
            ))}
          </div>
        </section>

        <div className="column flex justify-center py-16 md:py-20">
          <Link href="/start" className="btn-primary btn-large">
            {UI.navFind}
          </Link>
        </div>
      </main>
    </>
  );
}
