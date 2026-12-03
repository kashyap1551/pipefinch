import { readSwitches } from "@/lib/config/switches";
import { DEMO_ICP } from "@/lib/demo/icp";
import { countryName, sizeName } from "@/lib/leads/display";
import { loadLeads } from "@/lib/leads/source";
import type { LeadFieldPath, LeadFieldValue } from "@/lib/leads/types";
import { shownValue } from "@/lib/ranking/display";
import { rankLeads, type Criterion, type Fit, type Outcome, type RankedLead } from "@/lib/ranking/rank";
import { UI } from "./wording";

const FIT: Record<Fit, { label: string; style: string }> = {
  high: { label: UI.fitHigh, style: "border-teal bg-teal text-white" },
  medium: { label: UI.fitMedium, style: "border-orange text-orange" },
  low: { label: UI.fitLow, style: "border-ink/40 text-ink" },
};

const CRITERION: Record<Criterion, string> = {
  industry: UI.criterionIndustry,
  size: UI.criterionSize,
  hqCountry: UI.criterionHqCountry,
  role: UI.criterionRole,
  level: UI.criterionLevel,
};

const OUTCOME: Record<Outcome, string> = { met: UI.outcomeMet, "not met": UI.outcomeNotMet, "no evidence": UI.outcomeNoEvidence };

const PROFILE: [string, string][] = [
  [UI.profileIndustries, DEMO_ICP.industries.join(", ")],
  [UI.profileSizes, DEMO_ICP.sizeBands.map(sizeName).join(", ")],
  [UI.profileCountries, DEMO_ICP.hqCountries.map(countryName).join(", ")],
  [UI.profileBuyers, DEMO_ICP.buyers.map((b) => `${b.role}: ${b.levels.join(", ")}`).join(" · ")],
  [UI.profileLeftOut, DEMO_ICP.exclusions.titleKeywords.join(", ")],
];

/** The field of the record a statement rests on, and what it says. */
function Field({ path, value }: { path: LeadFieldPath; value: LeadFieldValue }) {
  return (
    <span className="break-words">
      <code className="font-mono text-xs">{path}</code> = {shownValue(path, value)}
    </span>
  );
}

function LeadCard({ ranked: { lead, fit, reasons } }: { ranked: RankedLead }) {
  return (
    <li className="bg-white px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">{lead.person.fullName}</h3>
        <span className={`rounded border px-2 py-0.5 text-sm font-semibold ${FIT[fit].style}`}>{FIT[fit].label}</span>
      </div>
      <p className="text-sm">
        {lead.person.jobTitle} · {lead.company.name}
      </p>
      <ul aria-label={UI.reasonsName} className="mt-2 border-t border-ink/15 pt-2 text-sm">
        {reasons.map((reason) => (
          <li key={reason.criterion} className="py-0.5">
            <span className="font-medium">
              {CRITERION[reason.criterion]}: {OUTCOME[reason.outcome]}
            </span>
            {" — "}
            <Field path={reason.fieldPath} value={reason.value} />
          </li>
        ))}
      </ul>
    </li>
  );
}

// There is no live search on this page yet, so these are always the invented demo leads, ranked against one invented profile.
export default async function Home() {
  const { leads } = await loadLeads(readSwitches(process.env));
  const { ranked, excluded } = rankLeads(leads, DEMO_ICP);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-bold">{UI.title}</h1>
      <p className="mt-3 border-l-4 border-orange bg-white px-4 py-3">{UI.notice}</p>

      <section aria-labelledby="profile-heading" className="mt-6">
        <h2 id="profile-heading" className="text-lg font-semibold text-teal">
          {UI.profileHeading}
        </h2>
        <dl className="mt-2 bg-white px-4 py-3 text-sm">
          {PROFILE.map(([term, value]) => (
            <div key={term} className="py-0.5">
              <dt className="inline font-medium">{term}: </dt>
              <dd className="inline">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="rule-heading" className="mt-6">
        <h2 id="rule-heading" className="text-lg font-semibold text-teal">
          {UI.ruleHeading}
        </h2>
        <div className="mt-2 bg-white px-4 py-3 text-sm">
          {[UI.ruleHigh, UI.ruleMedium, UI.ruleLow, UI.ruleEvidence].map((rule) => (
            <p key={rule} className="py-0.5">
              {rule}
            </p>
          ))}
        </div>
      </section>

      <section aria-labelledby="leads-heading" className="mt-6">
        <h2 id="leads-heading" className="text-lg font-semibold text-teal">
          {UI.listName}
        </h2>
        <ol aria-labelledby="leads-heading" className="mt-2 flex flex-col gap-3">
          {ranked.map((r) => (
            <LeadCard key={`${r.lead.person.fullName}|${r.lead.company.name}`} ranked={r} />
          ))}
        </ol>
      </section>

      <section aria-labelledby="excluded-heading" className="mt-6">
        <h2 id="excluded-heading" className="text-lg font-semibold text-teal">
          {UI.excludedHeading}
        </h2>
        <ul aria-labelledby="excluded-heading" className="mt-2 bg-white px-4 py-3 text-sm">
          {excluded.map((e) => (
            <li key={`${e.lead.person.fullName}|${e.lead.company.name}`} className="py-0.5">
              <span className="font-medium">{e.lead.person.fullName}</span>
              {" — "}
              <Field path={e.field} value={e.value} />
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
