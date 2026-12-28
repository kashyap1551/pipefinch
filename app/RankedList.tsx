"use client";

import { useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { countryName, industryName, industryShown, NOT_STATED, sizeName } from "@/lib/leads/display";
import type { ExcludedLead } from "@/lib/ranking/rank";
import { DEFAULT_SORT, EVERY, FIT_CHOICES, NOT_STATED_FILTER, SORT_KEYS, toggleSort, type Filters, type Sort, type SortKey, type TableRow } from "@/lib/results/table";
import { fill } from "./fill";
import { Field, FitBadge } from "./LeadCard";
import { rowReason } from "./results/plainReason";
import { useFocusNext } from "./useFocusNext";
import { useMedia } from "./useMedia";
import { UI } from "./wording";

// The ranked leads as a table, in one raised card with the list's heading, its filters and its note, and below it the leads the profile leaves out. What is sorted, filtered,
// picked or open is held by the screen around it (app/results/Results.tsx).

const COLUMN: Record<SortKey, string> = { name: UI.colName, company: UI.colCompany, industry: UI.colIndustry, size: UI.colSize, country: UI.colCountry, fit: UI.colFit };
const ROWS_AT_ONCE = 100;
/** A list longer than this gets the box to search it. */
const SEARCH_ABOVE = 30;
/** On a narrower screen these fold into a line under the company's name. */
const WIDE: ReadonlySet<SortKey> = new Set(["industry", "size", "country"]);
const BAND = { high: UI.bandHigh, medium: UI.bandMedium, low: UI.bandLow };

// On a phone (below Tailwind's `sm`) a row is compact: the tick box; the name, then job title and company, then the country; and the
// fit beside the name. Industry and size are in the lead's panel only. It stays a table, with the same header buttons to sort by.
const PHONE = "(width < 40rem)";
const phoneCell = "max-sm:py-1.5 max-sm:align-top";
const phoneLine = "text-xs text-muted max-sm:truncate";

const tick = "size-4 accent-accent";
const tickBox = "flex size-9 items-center justify-center";

function Filter({ label, value, choices, show, onChange }: { label: string; value: string; choices: readonly string[]; show: (choice: string) => string; onChange: (value: string) => void }) {
  return (
    <label className="flex min-w-0 flex-col gap-0.5 text-xs font-semibold text-muted sm:flex-row sm:items-center sm:gap-2">
      {label}
      <select aria-label={label} className="input min-h-10 w-full text-sm font-normal text-ink max-sm:pl-1 sm:w-auto sm:max-w-48" value={value} onChange={(e) => onChange(e.target.value)}>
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
  /** What is to be read about this list, under its heading and filters. */
  note?: ReactNode;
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

export function LeadTable({ listName, note, rows, total, sort, onSort, filters, onFilters, choices, picked, onPick, openId, onOpen }: Props) {
  const body = useRef<HTMLTableSectionElement>(null);
  const phone = useMedia(PHONE);
  // PF-107: a list of 2,000 rows is drawn a hundred at a time, so that a press is answered at once. Sorting, filtering, search,
  // "select all" and the export still take every row.
  const [limit, setLimit] = useState(ROWS_AT_ONCE);
  const drawn = rows.slice(0, limit);
  const focusNext = useFocusNext();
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
    <section aria-labelledby="leads-heading" className="card mt-2 p-0 max-sm:mt-1">
      <div className="relative mx-3 mt-1 sm:mx-5 sm:mt-2 sm:flex sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
      <h2 id="leads-heading" className="list-heading max-sm:pr-28">
        {listName}
      </h2>

      <div role="group" aria-label={UI.filtersName} className="grid grid-cols-3 items-end gap-x-2 gap-y-1 sm:flex sm:flex-1 sm:flex-wrap sm:gap-2">
        {/* PF-106: a long list, as from one's own file, can be searched. */}
        {total > SEARCH_ABOVE && (
          <label className="col-span-3 flex min-w-0 flex-col gap-0.5 text-xs font-semibold text-muted sm:flex-row sm:items-center sm:gap-2">
            {UI.searchList}
            <input type="search" className="input min-h-10 w-full text-sm font-normal text-ink sm:w-48" value={filters.search ?? ""} onChange={(e) => onFilters({ ...filters, search: e.target.value })} />
          </label>
        )}
        <Filter label={UI.filterFit} value={filters.fit} choices={FIT_CHOICES} show={(fit) => BAND[fit as keyof typeof BAND]} onChange={(fit) => onFilters({ ...filters, fit: fit as Filters["fit"] })} />
        <Filter label={UI.filterCountry} value={filters.country} choices={choices.countries} show={countryName} onChange={(country) => onFilters({ ...filters, country })} />
        <Filter label={UI.filterIndustry} value={filters.industry} choices={choices.industries} show={industryName} onChange={(industry) => onFilters({ ...filters, industry })} />
        {/* On a phone the count stands beside the list's name, so that it takes no line of its own. */}
        <p role="status" className="text-muted max-sm:absolute max-sm:top-0 max-sm:right-0 max-sm:text-xs max-sm:leading-6 sm:ml-auto sm:self-center">
          {fill(UI.shownOf, { shown: rows.length, total })}
        </p>
      </div>
      </div>

      {note && <div className="mx-3 mt-1 max-sm:mt-0.5 sm:mx-5">{note}</div>}

      <div className="table-inset">
        <table aria-labelledby="leads-heading" className="data-table max-sm:table-fixed">
          <thead>
            <tr>
              <th scope="col" className="w-px max-sm:w-14 max-sm:h-9 max-sm:py-0">
                <span className="sr-only">{UI.colSelect}</span>
                <label className={tickBox}>
                  <input type="checkbox" data-select-all className={tick} aria-label={UI.selectAll} checked={allPicked} disabled={shown.length === 0} onChange={(e) => onPick(shown, e.target.checked)} />
                </label>
              </th>
              {SORT_KEYS.map((key) => (
                <th key={key} scope="col" aria-sort={sort.key === key ? (sort.direction === "asc" ? "ascending" : "descending") : undefined} className={`max-sm:h-9 max-sm:py-0 ${WIDE.has(key) ? "hidden lg:table-cell" : key === "fit" ? "max-sm:w-22" : ""}`}>
                  <button type="button" className="inline-flex min-h-10 min-w-10 cursor-pointer items-center gap-1 font-semibold" onClick={() => onSort(toggleSort(sort, key))}>
                    {COLUMN[key]}
                    <span aria-hidden="true" className="inline-block w-3 text-accent">
                      {/* Best fit first is "ascending" by place in the ranking; the arrow shows the fit itself, so it points down then. */}
                      {sort.key === key ? ((sort.direction === "asc") !== (key === "fit") ? "↑" : "↓") : ""}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={body}>
            {drawn.map(({ id, item: { lead, fit, reasons, notes } }) => {
              const { person, company } = lead;
              const size = company.sizeRange ? sizeName(company.sizeRange) : NOT_STATED;
              const country = countryName(company.hqCountry);
              const why = rowReason(reasons, notes);
              return (
                <tr key={id} className="clickable" data-open={openId === id} data-picked={picked.has(id)} onClick={(e) => press(e, id)}>
                  <td className={phoneCell}>
                    <label className={`${tickBox} max-sm:-my-1.5`}>
                      <input type="checkbox" className={tick} aria-label={`${UI.pick} ${person.fullName}`} checked={picked.has(id)} onChange={(e) => onPick([id], e.target.checked)} />
                    </label>
                  </td>
                  {/* On a phone this one cell stands under "Name", "Company" and "Fit" and holds the badge too, so that its lines get the whole width. */}
                  <td className={`${phoneCell} lg:min-w-40`} colSpan={phone ? 3 : undefined}>
                    <div className="max-sm:flex max-sm:items-start max-sm:justify-between max-sm:gap-2">
                      <button type="button" data-name aria-haspopup="dialog" className="-my-0.5 cursor-pointer py-0.5 text-left font-medium hover:underline max-sm:min-w-0 max-sm:truncate" onClick={() => onOpen(id)} onKeyDown={move}>
                        {person.fullName}
                      </button>
                      {phone && (
                        <span className="w-18 shrink-0">
                          <FitBadge fit={fit} />
                        </span>
                      )}
                    </div>
                    <div data-line="who" className={`${phoneLine} ${person.jobTitle ? "" : "sm:hidden"}`}>
                      {person.jobTitle}
                      <span className="sm:hidden">
                        {person.jobTitle && " · "}
                        {company.name}
                      </span>
                    </div>
                    <div className="flex gap-1 text-xs text-muted sm:hidden">
                      <span data-line="where" className="shrink-0">
                        {company.hqCountry ? country : UI.countryNotStated}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span data-line="why" className="min-w-0 truncate">
                        {why}
                      </span>
                    </div>
                  </td>
                  <td className="hidden sm:table-cell">
                    {company.name}
                    <div className="text-xs text-muted lg:hidden">
                      {industryShown(company.industry)} · {size} · {country}
                    </div>
                    <div data-line="why" className="w-0 min-w-full text-xs text-muted">
                      {why}
                    </div>
                  </td>
                  <td className="hidden lg:table-cell">
                    {industryShown(company.industry)}
                  </td>
                  <td className="hidden whitespace-nowrap lg:table-cell">{size}</td>
                  <td className="hidden whitespace-nowrap lg:table-cell">{country}</td>
                  {!phone && (
                    <td className={phoneCell}>
                      <FitBadge fit={fit} />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <p className="border-t border-subtle px-3 py-3">{UI.noRows}</p>}
        {rows.length > drawn.length && (
          <p className="border-t border-subtle px-3 py-2">
            <button
              type="button"
              className="btn"
              onClick={() => {
                // The keyboard goes on with the first of the new rows.
                focusNext(() => body.current?.querySelectorAll<HTMLElement>("button[data-name]")[limit]);
                setLimit(limit + ROWS_AT_ONCE);
              }}
            >
              {fill(UI.showMore, { count: Math.min(ROWS_AT_ONCE, rows.length - drawn.length), left: rows.length - drawn.length })}
            </button>
          </p>
        )}
      </div>
      {/* Under the table, so that the leads start high. */}
      {sort.key === DEFAULT_SORT.key && sort.direction === DEFAULT_SORT.direction && rows.length > 1 && <p className="border-t border-subtle px-3 py-2 text-xs text-muted sm:px-5">{UI.orderNote}</p>}
    </section>
  );
}

const OWN_REASONS = [
  ["own", UI.reasonOwn],
  ["list", UI.reasonList],
] as const;

export function ExcludedList({ excluded, name }: { excluded: readonly ExcludedLead[]; name: string }) {
  if (excluded.length === 0) return null;
  return (
    <section aria-labelledby="excluded-heading" className="mt-4">
      <h2 id="excluded-heading" className="section-heading">
        {name}
      </h2>
      {/* PF-83: how many, for each of the two reasons the user gave; the other exclusions of the profile have their own words per lead. */}
      {OWN_REASONS.map(([why, words]) => {
        const n = excluded.filter((e) => e.why === why).length;
        return n > 0 ? (
          <p key={why} data-testid={`left-out-${why}`} className="mt-1">
            {fill(UI.leftOutCount, { n, reason: words })}
          </p>
        ) : null;
      })}
      <ul aria-labelledby="excluded-heading" className="card mt-2">
        {excluded.map((e, index) => (
          <li key={`${index}|${e.lead.person.fullName}|${e.lead.company.name}`} className="py-0.5">
            <span className="font-medium">{e.lead.person.fullName}</span>
            {" — "}
            {e.why && <span>{e.why === "own" ? UI.reasonOwn : UI.reasonList}: </span>}
            <span className="text-muted">
              <Field path={e.field} value={e.value} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
