import type { ReactNode } from "react";
import { emailLookupFor } from "@/lib/email/lookup";
import { departmentName } from "@/lib/icp/pickers";
import { countryName, industryShown, NOT_STATED, sizeName } from "@/lib/leads/display";
import type { LeadFieldPath, LeadFieldValue } from "@/lib/leads/types";
import { shownValue } from "@/lib/ranking/display";
import type { Fit, RankedLead, RankNote, Reason } from "@/lib/ranking/rank";
import type { JobLevel, JobRole } from "@/lib/leads/vocab";
import { readTitle } from "@/lib/ranking/titleRules";
import { levelName } from "./profile/buyerNames";
import { askedFor, noteFor, plainNote, plainReason, whySummary } from "./results/plainReason";
import type { Icp } from "@/lib/icp/types";
import { RecordFold } from "./results/RecordFold";
import { fieldLabel, UI } from "./wording";
import { Linked } from "./Linked";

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

/**
 * The field of the record a statement rests on, and what it says, in plain words ("Job title: Director of Operations"). `code`
 * (PF-97): inside "Show the record" only, the field's path in small type after it, so that the statement can be checked.
 */
export function Field({ path, value, code }: { path: LeadFieldPath; value: LeadFieldValue; code?: boolean }) {
  return (
    <span className="break-words">
      {fieldLabel(path)}: {shownValue(path, value)}
      {code && (
        <>
          {" "}
          <code className="font-mono text-xs">({path})</code>
        </>
      )}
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

/** What the record states, or else what its job title says, marked as read from the title; each written as people write it. */
function statedOrRead(stated: string[], fromTitle: string[], name: (value: string) => string): string {
  if (stated.length) return stated.map(name).join(", ");
  return fromTitle.length ? `${fromTitle.map(name).join(", ")} (${UI.fromJobTitle})` : NOT_STATED;
}

/**
 * The fields the sentences rest on, each once (PF-36): a role and a level read from the same job title name `person.jobTitle` twice,
 * and a line that says the same as the one above it adds nothing.
 */
export function recordFields(reasons: readonly Reason[], fresh?: RankNote): { fieldPath: LeadFieldPath; value: LeadFieldValue }[] {
  const seen = new Set<string>();
  return [...reasons, ...(fresh ? [fresh] : [])].filter(({ fieldPath, value }) => {
    const key = `${fieldPath}|${JSON.stringify(value)}`;
    return seen.has(key) ? false : (seen.add(key), true);
  });
}

type CardProps = {
  ranked: RankedLead;
  /** The confirmed profile: named beside each point the lead misses. */
  asked?: Icp;
  /** The panel's close button: it stays in sight with the name while the panel is scrolled (PF-106). */
  close?: ReactNode;
  children?: ReactNode;
};

export function LeadCard({ ranked: { lead, fit, reasons, notes }, asked, close, children }: CardProps) {
  const lookup = emailLookupFor(lead);
  const { person, company } = lead;
  const title = readTitle(person.jobTitle);
  const fresh = notes?.find((n) => n.kind === "newInRole");
  return (
    <div className="flex flex-col gap-4">
      <div className="lead-head sticky top-0 z-10 -mx-4 flex items-start justify-between gap-2 border-b border-subtle bg-surface px-4 py-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="section-heading min-w-0 break-words">{person.fullName}</h2>
            <FitBadge fit={fit} long />
          </div>
          <p className="break-words text-muted">{[person.jobTitle, company.name].filter(Boolean).join(" · ")}</p>
        </div>
        {close}
      </div>

      <Facts
        heading={UI.personHeading}
        rows={[
          [UI.criterionRole, statedOrRead(person.role ? [person.role] : [], title.role ? [title.role] : [], (role) => departmentName(role as JobRole))],
          [UI.criterionLevel, statedOrRead(person.levels, title.levels, (level) => levelName(level as JobLevel))],
        ]}
      />
      <Facts
        heading={UI.companyHeading}
        rows={[
          [UI.colName, company.name],
          [UI.criterionIndustry, industryShown(company.industry)],
          [UI.criterionSize, sizeName(company.sizeRange)],
          [UI.criterionHqCountry, countryName(company.hqCountry)],
        ]}
      />

      <section>
        <h3 className="card-heading">{UI.whyFit}</h3>
        {/* One short answer first; the reasons one by one are folded under it. A new start date is its own line: it orders the list. */}
        <div className="mt-1 flex flex-col gap-1">
          {whySummary(reasons).map((sentence) => (
            <p key={sentence} className="break-words">
              {sentence}
            </p>
          ))}
          {(asked ? askedFor(reasons, asked) : []).map((sentence) => (
            <p key={sentence} className="break-words text-muted">
              {sentence}
            </p>
          ))}
          {fresh && <p className="break-words">{plainNote(fresh, lead)}</p>}
          {fit !== "high" && <p className="text-xs text-muted">{UI.fitRule}</p>}
        </div>
        <RecordFold summary={UI.whyReasonsFold} label={UI.whyFit}>
          {reasons.map((reason) => {
            const note = noteFor(notes, reason.criterion);
            return (
              <li key={reason.criterion} className="border-t border-line pt-2">
                <p className="break-words">{note ? plainNote(note, lead) : plainReason(reason)}</p>
              </li>
            );
          })}
        </RecordFold>
        {/* The sentences above are for reading; the fields they rest on are here, to check them against the record. */}
        <RecordFold summary={UI.showRecord}>
          {recordFields(reasons, fresh).map(({ fieldPath, value }) => (
            <li key={`${fieldPath}|${String(value)}`}>
              <Field path={fieldPath} value={value} code />
            </li>
          ))}
        </RecordFold>
      </section>

      {/* With an address in the record there is nothing to look up, and nothing to explain. */}
      {!lookup.offered && !lead.email && (
        <p>
          <Linked text={lookup.message} />
        </p>
      )}
      {children}
    </div>
  );
}
