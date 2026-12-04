import type { ReactNode } from "react";
import { emailLookupFor } from "@/lib/email/lookup";
import type { LeadFieldPath, LeadFieldValue } from "@/lib/leads/types";
import { shownValue } from "@/lib/ranking/display";
import type { Criterion, Fit, Outcome, RankedLead } from "@/lib/ranking/rank";
import { UI } from "./wording";

// One ranked lead with its reasons.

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

/** The field of the record a statement rests on, and what it says. */
export function Field({ path, value }: { path: LeadFieldPath; value: LeadFieldValue }) {
  return (
    <span className="break-words">
      <code className="font-mono text-xs">{path}</code> = {shownValue(path, value)}
    </span>
  );
}

export function LeadCard({ ranked: { lead, fit, reasons }, children }: { ranked: RankedLead; children?: ReactNode }) {
  const lookup = emailLookupFor(lead);
  return (
    <li className="bg-white px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">{lead.person.fullName}</h3>
        <span className={`rounded border px-2 py-0.5 text-sm font-semibold ${FIT[fit].style}`}>{FIT[fit].label}</span>
      </div>
      <p className="text-sm">
        {[lead.person.jobTitle, lead.company.name].filter(Boolean).join(" · ")}
      </p>
      <ul aria-label={UI.reasonsName} className="mt-2 border-t border-ink/15 pt-2 text-sm">
        {reasons.map((reason) => (
          <li key={reason.criterion} className="py-0.5">
            <span className="font-medium">
              {CRITERION[reason.criterion]}: {OUTCOME[reason.outcome]}
            </span>
            {" — "}
            <Field path={reason.fieldPath} value={reason.value} />
            {reason.inferred && <span className="italic"> ({UI.fromJobTitle})</span>}
            {reason.anyIndustry && <span className="italic"> ({UI.anyIndustryAccepted})</span>}
            {reason.anyRole && <span className="italic"> ({UI.anyRoleAccepted})</span>}
          </li>
        ))}
      </ul>
      {!lookup.offered && <p className="mt-2 text-sm">{lookup.message}</p>}
      {children}
    </li>
  );
}
