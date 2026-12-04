"use client";

import { useRef, type KeyboardEvent, type MouseEvent } from "react";
import { countryName, NOT_STATED, sizeName } from "@/lib/leads/display";
import type { ExcludedLead } from "@/lib/ranking/rank";
import { EVERY, FIT_CHOICES, NOT_STATED_FILTER, SORT_KEYS, toggleSort, type Filters, type Sort, type SortKey, type TableRow } from "@/lib/results/table";
import { fill } from "./fill";
import { Field, FitBadge, Slashed } from "./LeadCard";
import { UI } from "./wording";

// The ranked leads as a table, with filters above it, and below it the leads the profile leaves out. What is sorted, filtered,
// picked or open is held by the screen around it (app/results/Results.tsx).

const COLUMN: Record<SortKey, string> = { name: UI.colName, company: UI.colCompany, industry: UI.colIndustry, size: UI.colSize, country: UI.colCountry, fit: UI.colFit };
/** On a narrow screen these fold into a line under the company's name. */
const WIDE: ReadonlySet<SortKey> = new Set(["industry", "size", "country"]);
const BAND = { high: UI.bandHigh, medium: UI.bandMedium, low: UI.bandLow };

const tick = "size-4 accent-accent";
const tickBox = "flex size-9 items-center justify-center";

function Filter({ label, value, choices, show, onChange }: { label: string; value: string; choices: readonly string[]; show: (choice: string) => string; onChange: (value: string) => void }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-muted">
      {label}
      <select aria-label={label} className="input max-w-56 text-sm font-normal text-ink" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value={EVERY}>{UI.filterAll}</option>
        {choices.map((choice) => (
          <option key={choice} value={choice}>
            {choice === NOT_STATED_FILTER ? NOT_STATED : show(choice)}
          </option>
        ))}
      </select>
    </label>
  );
}

type Props = {
  listName: string;
  /** The rows to show: filtered and sorted. */
  rows: readonly TableRow[];
  total: number;
  sort: Sort;
  onSort: (sort: Sort) => void;
  filters: Filters;
  onFilters: (filters: Filters) => void;
  choices: { countries: string[]; industries: string[] };
  picked: ReadonlySet<string>;
  onPick: (ids: string[], on: boolean) => void;
  openId: string | null;
  onOpen: (id: string) => void;
};

export function LeadTable({ listName, rows, total, sort, onSort, filters, onFilters, choices, picked, onPick, openId, onOpen }: Props) {
  const body = useRef<HTMLTableSectionElement>(null);
  const shown = rows.map((r) => r.id);
  const allPicked = shown.length > 0 && shown.every((id) => picked.has(id));

  /** Arrow up and down move from name to name; Tab still goes through everything. */
  function move(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const names = [...(body.current?.querySelectorAll<HTMLButtonElement>("button[data-name]") ?? [])];
    const next = names[names.indexOf(e.currentTarget) + (e.key === "ArrowDown" ? 1 : -1)];
    e.preventDefault();
    next?.focus();
  }

  /** A press anywhere on the row opens the lead, except on a thing that does something of its own. */
  function press(e: MouseEvent<HTMLTableRowElement>, id: string) {
    if (!(e.target as HTMLElement).closest("input, button, a, label")) onOpen(id);
  }

  return (
    <section aria-labelledby="leads-heading" className="mt-4">
      <h2 id="leads-heading" className="section-heading">
        {listName}
      </h2>

      <div role="group" aria-label={UI.filtersName} className="mt-2 flex flex-wrap items-end gap-2">
        <Filter label={UI.filterFit} value={filters.fit} choices={FIT_CHOICES} show={(fit) => BAND[fit as keyof typeof BAND]} onChange={(fit) => onFilters({ ...filters, fit: fit as Filters["fit"] })} />
        <Filter label={UI.filterCountry} value={filters.country} choices={choices.countries} show={countryName} onChange={(country) => onFilters({ ...filters, country })} />
        <Filter label={UI.filterIndustry} value={filters.industry} choices={choices.industries} show={(industry) => industry} onChange={(industry) => onFilters({ ...filters, industry })} />
        <p role="status" className="ml-auto self-center text-muted">
          {fill(UI.shownOf, { shown: rows.length, total })}
        </p>
      </div>

      <div className="table-box mt-2">
        <table aria-labelledby="leads-heading" className="data-table">
          <thead>
            <tr>
              <th scope="col" className="w-px">
                <span className="sr-only">{UI.colSelect}</span>
                <label className={tickBox}>
                  <input type="checkbox" className={tick} aria-label={UI.selectAll} checked={allPicked} disabled={shown.length === 0} onChange={(e) => onPick(shown, e.target.checked)} />
                </label>
              </th>
              {SORT_KEYS.map((key) => (
                <th key={key} scope="col" aria-sort={sort.key === key ? (sort.direction === "asc" ? "ascending" : "descending") : undefined} className={WIDE.has(key) ? "hidden lg:table-cell" : undefined}>
                  <button type="button" className="inline-flex min-h-9 cursor-pointer items-center gap-1 font-semibold" onClick={() => onSort(toggleSort(sort, key))}>
                    {COLUMN[key]}
                    <span aria-hidden="true" className="inline-block w-3 text-accent">
                      {sort.key === key ? (sort.direction === "asc" ? "↑" : "↓") : ""}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={body}>
            {rows.map(({ id, item: { lead, fit } }) => {
              const { person, company } = lead;
              const size = company.sizeRange ? sizeName(company.sizeRange) : NOT_STATED;
              const country = countryName(company.hqCountry);
              return (
                <tr key={id} className="clickable" data-open={openId === id} data-picked={picked.has(id)} onClick={(e) => press(e, id)}>
                  <td>
                    <label className={tickBox}>
                      <input type="checkbox" className={tick} aria-label={`${UI.pick} ${person.fullName}`} checked={picked.has(id)} onChange={(e) => onPick([id], e.target.checked)} />
                    </label>
                  </td>
                  <td>
                    <button type="button" data-name aria-haspopup="dialog" className="cursor-pointer text-left font-medium hover:text-accent hover:underline" onClick={() => onOpen(id)} onKeyDown={move}>
                      {person.fullName}
                    </button>
                    {person.jobTitle && <div className="text-xs text-muted">{person.jobTitle}</div>}
                  </td>
                  <td>
                    {company.name}
                    <div className="text-xs text-muted lg:hidden">
                      <Slashed text={company.industry ?? NOT_STATED} /> · {size} · {country}
                    </div>
                  </td>
                  <td className="hidden lg:table-cell">
                    <Slashed text={company.industry ?? NOT_STATED} />
                  </td>
                  <td className="hidden whitespace-nowrap lg:table-cell">{size}</td>
                  <td className="hidden whitespace-nowrap lg:table-cell">{country}</td>
                  <td>
                    <FitBadge fit={fit} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <p className="border-t border-line px-3 py-3">{UI.noRows}</p>}
      </div>
    </section>
  );
}

export function ExcludedList({ excluded, name }: { excluded: readonly ExcludedLead[]; name: string }) {
  if (excluded.length === 0) return null;
  return (
    <section aria-labelledby="excluded-heading" className="mt-4">
      <h2 id="excluded-heading" className="section-heading">
        {name}
      </h2>
      <ul aria-labelledby="excluded-heading" className="card mt-2">
        {excluded.map((e, index) => (
          <li key={`${index}|${e.lead.person.fullName}|${e.lead.company.name}`} className="py-0.5">
            <span className="font-medium">{e.lead.person.fullName}</span>
            {" — "}
            <span className="text-muted">
              <Field path={e.field} value={e.value} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
