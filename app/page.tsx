import { readSwitches } from "@/lib/config/switches";
import { countryName, sizeName } from "@/lib/leads/display";
import { loadLeads } from "@/lib/leads/source";
import { UI } from "./wording";

// Placeholder. There is no live search yet, so these are always the invented demo leads.
export default async function Home() {
  const { leads } = await loadLeads(readSwitches(process.env));

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-bold">{UI.title}</h1>
      <p className="mt-3 border-l-4 border-orange bg-white px-4 py-3">{UI.notice}</p>

      {/* The table scrolls sideways on a phone; it can take the focus so a keyboard can scroll it too. */}
      <div role="region" aria-labelledby="leads-caption" tabIndex={0} className="mt-6 overflow-x-auto bg-white">
        <table className="w-full min-w-2xl border-collapse text-left text-sm">
          <caption id="leads-caption" className="px-3 py-2 text-left font-semibold text-teal">
            {UI.tableName}
          </caption>
          <thead>
            <tr className="border-b-2 border-ink">
              {[UI.columnName, UI.columnTitle, UI.columnCompany, UI.columnSize, UI.columnCountry].map((column) => (
                <th key={column} scope="col" className="px-3 py-2">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={`${lead.person.fullName}|${lead.company.name}`} className="border-b border-ink/15">
                <th scope="row" className="px-3 py-2 font-medium">
                  {lead.person.fullName}
                </th>
                <td className="px-3 py-2">{lead.person.jobTitle}</td>
                <td className="px-3 py-2">{lead.company.name}</td>
                <td className="px-3 py-2">{sizeName(lead.company.sizeRange)}</td>
                <td className="px-3 py-2">{countryName(lead.company.hqCountry)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
