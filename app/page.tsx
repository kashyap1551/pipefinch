import type { Metadata } from "next";
import Link from "next/link";
import { EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { EXAMPLES } from "@/lib/demo/examples";
import { formToIcp, proposalToForm } from "@/lib/icp/form";
import { rankLeads, type RankedLead } from "@/lib/ranking/rank";
import { FitBadge } from "./LeadCard";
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

/** A few rows of the example list, two of each fit at most: invented leads, ranked by the same rule as everywhere. */
function previewRows(): RankedLead[] {
  const example = EXAMPLES[0];
  const read = formToIcp(proposalToForm(example.proposal));
  if (!read.ok) throw new Error(`the example ${example.id} has an incomplete profile`);
  const { ranked } = rankLeads(EXAMPLE_LEADS[example.id], read.icp);
  return (["high", "medium", "low"] as const).flatMap((fit) => ranked.filter((r) => r.fit === fit).slice(0, 2));
}

// The first page, outside the app's frame: what it is in one line, the way in, a picture of the leads table built in HTML, and three
// steps. The tool itself starts at /start.
export default function Landing() {
  const rows = previewRows();
  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="column flex h-topbar items-center justify-between gap-2">
          <p className="text-base font-semibold">{UI.brand}</p>
          <ThemeButton />
        </div>
      </header>

      <main className="column pt-8 pb-10">
        <div className="grid gap-6 lg:grid-cols-2 lg:items-center">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold text-balance">{UI.landingPromise}</h1>
            <p className="mt-3 text-muted">{UI.landingLine}</p>
            <div className="mt-4 flex flex-wrap items-start gap-2">
              <Link href={`/start?example=${DEMO_EXAMPLE}`} className="btn-primary">
                {UI.tryDemo}
              </Link>
              <div className="flex flex-col items-center">
                <a href={REPOSITORY} rel="noreferrer" className="btn">
                  {UI.viewGitHub}
                </a>
                <Link href="/plans" className="text-link">
                  {UI.landingPlans}
                </Link>
              </div>
            </div>
            <p className="notice mt-2">{UI.landingNote}</p>
          </div>

          <figure aria-label={UI.previewName} className="min-w-0">
            <div className="table-box">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">{UI.colName}</th>
                    <th scope="col">{UI.colCompany}</th>
                    <th scope="col">{UI.colFit}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ lead, fit }) => (
                    <tr key={lead.person.fullName}>
                      <td>
                        <span className="font-medium">{lead.person.fullName}</span>
                        <div className="text-xs text-muted">{lead.person.jobTitle}</div>
                      </td>
                      <td>{lead.company.name}</td>
                      <td>
                        <FitBadge fit={fit} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <figcaption className="mt-1 text-xs text-muted">{UI.previewNote}</figcaption>
          </figure>
        </div>

        <section aria-labelledby="steps-heading" className="mt-10">
          <h2 id="steps-heading" className="section-heading">
            {UI.stepsHeading}
          </h2>
          <ol aria-labelledby="steps-heading" className="mt-3 grid gap-3 sm:grid-cols-3">
            {STEPS.map(([title, text], index) => (
              <li key={title} className="card">
                <span aria-hidden="true" className="inline-flex size-6 items-center justify-center rounded-full bg-accent text-xs font-semibold text-on-accent">
                  {index + 1}
                </span>
                <h3 className="mt-2 font-semibold">{title}</h3>
                <p className="mt-1 text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  );
}
