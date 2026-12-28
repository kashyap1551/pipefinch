import { countryName } from "../leads/display";
import { SIZE_BANDS } from "../leads/vocab";
import { FITS, type Fit, type RankedLead } from "../ranking/rank";
import { leadId } from "./rows";

// The leads table: its rows, their order and its filters. Pure; safe to load in the browser. Nothing here ranks: the order "by fit"
// is the ranking's own (lib/ranking/rank.ts).

export type TableRow = { id: string; item: RankedLead; /** The place in the ranking, from 0. */ position: number };

export const tableRows = (ranked: readonly RankedLead[]): TableRow[] => ranked.map((item, position) => ({ id: leadId(item, position), item, position }));

export const SORT_KEYS = ["name", "company", "industry", "size", "country", "fit"] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type Sort = { key: SortKey; direction: "asc" | "desc" };

/** Ascending by fit is best first. */
export const DEFAULT_SORT: Sort = { key: "fit", direction: "asc" };

export const toggleSort = (sort: Sort, key: SortKey): Sort => ({ key, direction: sort.key === key && sort.direction === "asc" ? "desc" : "asc" });

/** What a column compares: text, or a number. Null: the record does not say. */
const VALUE: Record<SortKey, (row: TableRow) => string | number | null> = {
  name: ({ item }) => item.lead.person.fullName,
  company: ({ item }) => item.lead.company.name,
  industry: ({ item }) => item.lead.company.industry,
  size: ({ item }) => (item.lead.company.sizeRange ? SIZE_BANDS.indexOf(item.lead.company.sizeRange) : null),
  country: ({ item }) => (item.lead.company.hqCountry ? countryName(item.lead.company.hqCountry) : null),
  fit: ({ position }) => position,
};

const compare = (a: string | number, b: string | number) => (typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "en"));

/** A new list. What a record does not say comes last whichever way; equals keep the ranking's order. */
export function sortRows(rows: readonly TableRow[], { key, direction }: Sort): TableRow[] {
  const sign = direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const left = VALUE[key](a);
    const right = VALUE[key](b);
    if (left === null || right === null) return Number(left === null) - Number(right === null) || a.position - b.position;
    return sign * compare(left, right) || a.position - b.position;
  });
}

/** In a filter: every row. */
export const EVERY = "";
/** In a filter: the rows whose record does not say. No country and no industry is written like this. */
export const NOT_STATED_FILTER = "-";

export type Filters = { fit: Fit | typeof EVERY; country: string; industry: string; /** Part of a name or company. */ search?: string };
export const ALL_FILTER: Filters = { fit: EVERY, country: EVERY, industry: EVERY };

const passes = (wanted: string, value: string | null) => wanted === EVERY || (wanted === NOT_STATED_FILTER ? !value : value === wanted);

/** Without case and accents, so that "muller" finds "Müller". */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export const filterRows = (rows: readonly TableRow[], { fit, country, industry, search }: Filters): TableRow[] => {
  const sought = plain(search?.trim() ?? "");
  return rows.filter(
    ({ item }) =>
      (fit === EVERY || item.fit === fit) &&
      passes(country, item.lead.company.hqCountry) &&
      passes(industry, item.lead.company.industry) &&
      (!sought || plain(`${item.lead.person.fullName} ${item.lead.company.name}`).includes(sought)),
  );
};

export const FIT_CHOICES: readonly Fit[] = FITS;

function choices(values: readonly (string | null)[]): string[] {
  const stated = [...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b, "en"));
  return values.some((v) => !v) ? [...stated, NOT_STATED_FILTER] : stated;
}

/** What the filters offer: only what the list holds. */
export const filterChoices = (ranked: readonly RankedLead[]): { countries: string[]; industries: string[] } => ({
  countries: choices(ranked.map((r) => r.lead.company.hqCountry)),
  industries: choices(ranked.map((r) => r.lead.company.industry)),
});
