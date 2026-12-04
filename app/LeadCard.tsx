import { Fragment, type ReactNode } from "react";
import { emailLookupFor } from "@/lib/email/lookup";
import { countryName, NOT_STATED, plainName, sizeName } from "@/lib/leads/display";
import type { LeadFieldPath, LeadFieldValue } from "@/lib/leads/types";
import { shownValue } from "@/lib/ranking/display";
import type { Fit, RankedLead } from "@/lib/ranking/rank";
import { plainReason } from "./results/plainReason";
import { UI } from "./wording";

// One ranked lead in full, as the panel beside the table shows it: the person, the company, and why this fit.

const FIT: Record<Fit, { short: string; long: string }> = {
  high: { short: UI.bandHigh, long: UI.fitHigh },
  medium: { short: UI.bandMedium, long: UI.fitMedium },
  low: { short: UI.bandLow, long: UI.fitLow },
};

/** Fit as a badge: always the word. */
export function FitBadge({ fit, long }: { fit: Fit; long?: boolean }) {
  return <span className={`badge badge-${fit}`}>{FIT[fit][long ? "long" : "short"]}</span>;
}

/** The field of the record a statement rests on, and what it says. */
export function Field({ path, value }: { path: LeadFieldPath; value: LeadFieldValue }) {
  return (
    <span className="break-words">
      <code className="font-mono">{path}</code> = {shownValue(path, value)}
    </span>
  );
}

/** A long name such as "transportation/trucking/railroad" may wrap after a slash, not in the middle of a word. The text stays as it is. */
export function Slashed({ text }: { text: string }) {
  return (
    <span className="[overflow-wrap:break-word]">
      {text.split("/").map((part, index) => (
        <Fragment key={index}>
          {index > 0 && (
            <>
              /<wbr />
            </>
          )}
          {part}
        </Fragment>
      ))}
    </span>
  );
}

function Facts({ heading, rows }: { heading: string; rows: [term: string, value: ReactNode][] }) {
  return (
    <section>
      <h3 className="card-heading">{heading}</h3>
      <dl className="mt-1 grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-1">
        {rows.map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="text-muted">{term}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function LeadCard({ ranked: { lead, fit, reasons }, children }: { ranked: RankedLead; children?: ReactNode }) {
  const lookup = emailLookupFor(lead);
  const { person, company } = lead;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="section-heading min-w-0 break-words">{person.fullName}</h2>
          <FitBadge fit={fit} long />
        </div>
        <p className="break-words text-muted">{[person.jobTitle, company.name].filter(Boolean).join(" · ")}</p>
      </div>

      <Facts
        heading={UI.personHeading}
        rows={[
          [UI.criterionRole, person.role ? plainName(person.role) : NOT_STATED],
          [UI.criterionLevel, person.levels.length ? person.levels.map(plainName).join(", ") : NOT_STATED],
        ]}
      />
      <Facts
        heading={UI.companyHeading}
        rows={[
          [UI.colName, company.name],
          [UI.criterionIndustry, <Slashed key="industry" text={company.industry ?? NOT_STATED} />],
          [UI.criterionSize, sizeName(company.sizeRange)],
          [UI.criterionHqCountry, countryName(company.hqCountry)],
        ]}
      />

      <section>
        <h3 className="card-heading">{UI.whyFit}</h3>
        <ul aria-label={UI.whyFit} className="mt-1 flex flex-col gap-2">
          {reasons.map((reason) => (
            <li key={reason.criterion} className="border-t border-line pt-2">
              <p className="break-words">{plainReason(reason)}</p>
              <p className="text-xs text-muted">
                <Field path={reason.fieldPath} value={reason.value} />
              </p>
            </li>
          ))}
        </ul>
      </section>

      {!lookup.offered && <p>{lookup.message}</p>}
      {children}
    </div>
  );
}
