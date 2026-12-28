import type { ChoosableField, Columns } from "@/lib/csv/import";
import { CHOOSABLE } from "@/lib/csv/columns";
import { fill } from "../fill";
import { UI } from "../wording";

// Which column of the file is read for each field, shown so that it can be checked and changed (PF-106).

const FIELD_WORD: Record<ChoosableField, string> = {
  fullName: UI.fieldFullName,
  firstName: UI.fieldFirstName,
  lastName: UI.fieldLastName,
  companyName: UI.fieldCompany,
  jobTitle: UI.fieldJobTitle,
  industry: UI.fieldIndustry,
  size: UI.fieldSize,
  hqCountry: UI.fieldCountry,
  domain: UI.fieldWebsite,
  email: UI.fieldEmail,
};

/** A long value or header must not widen the box. */
const short = (text: string) => (text.length > 40 ? `${text.slice(0, 39)}…` : text);

export function ColumnChoice({ columns, onChoose }: { columns: Columns; onChoose: (field: ChoosableField, column: number | null) => void }) {
  return (
    <div className="mt-2 grid gap-x-4 gap-y-2 sm:grid-cols-2">
      {CHOOSABLE.map((field) => (
        <label key={field} className="flex min-w-0 flex-col gap-1">
          <span className="font-semibold">{FIELD_WORD[field]}</span>
          <select className="input w-full min-w-0" value={columns.fields[field][0] ?? ""} onChange={(e) => onChoose(field, e.target.value === "" ? null : Number(e.target.value))}>
            <option value="">{UI.importNotInFile}</option>
            {columns.headers.map((header, column) => (
              <option key={column} value={column}>
                {columns.examples[column] ? fill(UI.importExample, { column: short(header), value: short(columns.examples[column]) }) : short(header)}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}
