import type { Ranking } from "@/lib/ranking/rank";
import { Field, LeadCard } from "./LeadCard";

// The ranked leads with their reasons, and below them the leads the profile leaves out.

export function RankedList({ ranked, excluded, listName, excludedName }: Ranking & { listName: string; excludedName: string }) {
  return (
    <>
      <section aria-labelledby="leads-heading" className="mt-6">
        <h2 id="leads-heading" className="text-lg font-semibold text-teal">
          {listName}
        </h2>
        <ol aria-labelledby="leads-heading" className="mt-2 flex flex-col gap-3">
          {ranked.map((r) => (
            <LeadCard key={`${r.lead.person.fullName}|${r.lead.company.name}`} ranked={r} />
          ))}
        </ol>
      </section>

      {excluded.length > 0 && (
        <section aria-labelledby="excluded-heading" className="mt-6">
          <h2 id="excluded-heading" className="text-lg font-semibold text-teal">
            {excludedName}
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
      )}
    </>
  );
}
