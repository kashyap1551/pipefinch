import { z } from "zod";
import { knownIndustry } from "../leads/industryFamilies";
import { NAME_SPLIT_NOTE, splitFullName } from "../leads/names";
import { httpsUrl, normalizeDomain } from "../leads/normalize";
import { EMAIL_STATUSES, leadSchema, type EmailStatus, type Lead } from "../leads/types";
import { COUNTRIES, SIZE_BANDS, type SizeBand } from "../leads/vocab";
import { mapCountry, mapIndustry } from "../leads/vocabMap";
import { ASK_ABOUT, CHOOSABLE, COLUMN_ALIASES, headerKey, type ImportField } from "./columns";
import { restoreFormulas } from "./formulas";
import { IMPORT_MESSAGES } from "./messages";
import { parseCsv, type CsvRecord, type Delimiter } from "./parse";
import { COUNTRY_CODES, GERMAN_INDUSTRIES } from "./words";

// Turns a CSV file into leads with source "csv". Pure. What the file does not say stays "not stated": nothing is worked out from
// something else (no names split, no role guessed from a job title, no domain taken from an address). Names that Pipefinch itself
// split for a download are taken out again. Which column is read as what is matched by name, shown on the page, and the person can
// change it (`Choice`).

type Refusal = "empty_file" | "no_name_column" | "no_company_column";
export type SkipReason = "no_name" | "no_company" | "too_many_cells" | "broken_quotes" | "unclosed_quote" | "unreadable";

export type SkippedRow = {
  /** The row as a spreadsheet numbers it: the first row of the file is row 1. */
  row: number;
  reason: SkipReason;
  message: string;
};

export type ChoosableField = (typeof CHOOSABLE)[number];
/** What the person chose on the page for a field: a column (its place in the header, from 0), or null for "not in my file". */
export type Choice = Partial<Record<ImportField, number | null>>;

/** A word of the file that was read as a value of ours. */
export type ReadAs = { field: "industry" | "hqCountry"; from: string; to: string; count: number };
/** A word of the file that could not be judged: the lead counts as not saying it. */
export type NotRead = { field: "industry" | "size" | "hqCountry"; from: string; count: number };

/** The columns of a file and what each is read as, before any lead is made. */
export type Columns = {
  headers: string[];
  /** The row the column names were found on, numbered as a spreadsheet does. */
  headerRow: number;
  /** For each field the columns read for it, in the order they are tried. */
  fields: Record<ImportField, number[]>;
  /** The first value found in each column, to recognise it by. */
  examples: string[];
  /** Columns that may be a field but are not read without the person's word. */
  ask: { column: number; field: ImportField }[];
};

export type ImportResult =
  | { ok: true; leads: Lead[]; skipped: SkippedRow[]; columns: { used: string[]; ignored: string[] }; readAs: ReadAs[]; notRead: NotRead[]; repeats: number[][] }
  | { ok: false; error: { kind: Refusal; message: string } };

const refused = (kind: Refusal): ImportResult => ({ ok: false, error: { kind, message: IMPORT_MESSAGES[kind] } });

const SIZE_TOP: [number, SizeBand][] = [
  [10, "1-10"],
  [50, "11-50"],
  [200, "51-200"],
  [500, "201-500"],
  [1000, "501-1000"],
  [5000, "1001-5000"],
  [10000, "5001-10000"],
  [Infinity, "10001+"],
];

const bandOf = (count: number) => SIZE_TOP.find(([top]) => count <= top)![1];

/** A head count or one of our bands. A range that falls in two of our bands ("50-200") says nothing. */
function readSize(text: string): SizeBand | null {
  // "ca. 180" is 180. Thousands separators go, English or German; a decimal point stays and makes the number unreadable.
  const plain = text
    .trim()
    .replace(/^(ca\.?|circa|etwa|rund|approx\.?|about|~)(?=[\s\d])/i, "")
    .replace(/\s*(people|employees|mitarbeiter|mitarbeitende|ma)\.?$/i, "")
    .replace(/(?<=\d)\s*(bis|to)\s*(?=\d)/i, "-")
    .replace(/\s/g, "")
    .replace(/(?<=\d)[.,](?=\d{3}(?!\d))/g, "")
    .replace("–", "-");
  if ((SIZE_BANDS as readonly string[]).includes(plain)) return plain as SizeBand;
  const range = /^(\d+)-(\d+)$/.exec(plain);
  if (range) {
    const [low, high] = [Number(range[1]), Number(range[2])];
    return low >= 1 && low <= high && bandOf(low) === bandOf(high) ? bandOf(low) : null;
  }
  if (!/^\d+$/.test(plain) || Number(plain) < 1) return null;
  return bandOf(Number(plain));
}

const lower = (text: string) => text.toLowerCase() || null;

/** The industry as the record holds it: our name where the word is on our lists or one we know, else the file's own word. */
function readIndustry(text: string): string | null {
  const plain = lower(text);
  if (!plain || knownIndustry(plain)) return plain;
  return (Object.hasOwn(GERMAN_INDUSTRIES, plain) ? GERMAN_INDUSTRIES[plain] : null) ?? mapIndustry(plain) ?? plain;
}

function readCountry(text: string): string | null {
  const plain = lower(text);
  if (!plain) return plain;
  return mapCountry(plain) ?? (Object.hasOwn(COUNTRY_CODES, plain) ? COUNTRY_CODES[plain] : plain);
}

const date = (text: string) => (/^\d{4}(-\d{2}(-\d{2})?)?$/.test(text) ? text : undefined);
const optional = <K extends string, V>(key: K, value: V | null | undefined) => (value ? ({ [key]: value } as Record<K, V>) : {});

/** `ours` says that a field's value comes from a column Pipefinch itself wrote: it is taken as it stands, never read as another word. */
function readLead(value: (field: ImportField) => string, ours: (field: ImportField) => boolean): Lead | SkipReason {
  let firstName = value("firstName") || null;
  let lastName = value("lastName") || null;
  const fullName = value("fullName") || [firstName, lastName].filter(Boolean).join(" ");
  if (!fullName) return "no_name";
  // A row our own download marked as split goes back to a full name only, unless its names were changed since.
  if (value("nameSplit") === NAME_SPLIT_NOTE) {
    const split = splitFullName(fullName);
    if (firstName === split.firstName && lastName === split.lastName) firstName = lastName = null;
  }
  const companyName = value("companyName");
  if (!companyName) return "no_company";

  const email = z.email().safeParse(value("email"));
  const status = value("emailStatus").toLowerCase();
  const levels = value("levels").toLowerCase().split(/[;|,]/).map((l) => l.trim()).filter(Boolean);

  const lead = leadSchema.safeParse({
    person: {
      fullName,
      firstName,
      lastName,
      jobTitle: value("jobTitle") || null,
      role: lower(value("role")),
      levels: [...new Set(levels)],
      ...optional("linkedinUrl", httpsUrl(value("linkedinUrl"))),
    },
    company: {
      name: companyName,
      domain: normalizeDomain(value("domain")),
      sizeRange: readSize(value("size")),
      industry: ours("industry") ? lower(value("industry")) : readIndustry(value("industry")),
      hqCountry: ours("hqCountry") ? lower(value("hqCountry")) : readCountry(value("hqCountry")),
      ...optional("hqCity", value("hqCity")),
      ...optional("linkedinUrl", httpsUrl(value("companyLinkedinUrl"))),
    },
    ...optional("jobStartDate", date(value("jobStartDate"))),
    ...optional("lastVerified", date(value("lastVerified"))),
    // A file proves nothing about an address, unless it carries a status Pipefinch itself wrote.
    ...(email.success
      ? { email: { address: email.data, status: (EMAIL_STATUSES as readonly string[]).includes(status) ? (status as EmailStatus) : "unknown", source: "csv" } }
      : {}),
    source: "csv",
  });
  return lead.success ? lead.data : "unreadable";
}

const KNOWN_HEADERS = new Set<string>([...Object.values(COLUMN_ALIASES).flat(), ...Object.keys(ASK_ABOUT)]);
const blank = (record: CsvRecord) => record.cells.every((c) => !c.trim());

/**
 * Where the column names are. An export often has a title above them: the first of the first ten rows that holds at least two
 * names we know; if none does, the first row. Each delimiter is tried, the one that finds the most names wins.
 */
function findHeader(text: string): { records: CsvRecord[]; header: number } {
  const tries = [undefined, ";", ",", "\t"] as (Delimiter | undefined)[];
  let best = { records: parseCsv(text).records, header: 0, score: 0 };
  for (const delimiter of tries) {
    const records = parseCsv(text, delimiter).records;
    for (let header = 0; header < Math.min(10, records.length); header++) {
      const score = records[header].cells.filter((c) => KNOWN_HEADERS.has(headerKey(c))).length;
      if (score < 2) continue;
      if (score > best.score) best = { records, header, score };
      break;
    }
  }
  return best;
}

function columnsOf(records: CsvRecord[], at: number, chosen: Choice): Columns {
  const headers = records[at]?.cells ?? [];
  const keys = headers.map(headerKey);
  const fields = Object.fromEntries(
    Object.entries(COLUMN_ALIASES).map(([field, aliases]) => [
      field,
      (aliases as readonly string[]).flatMap((alias) => keys.flatMap((key, i) => (key === alias ? [i] : []))),
    ]),
  ) as Record<ImportField, number[]>;

  // "Vorname" beside "Name" (German): "Name" is the last name there, not the whole one.
  if (fields.firstName.length && !fields.lastName.length && fields.fullName.length && keys[fields.fullName[0]] === "name") {
    fields.lastName = fields.fullName;
    fields.fullName = [];
  }

  // What the person chose comes over what the names say; a column given to one field is taken from the others.
  const given = new Set(Object.values(chosen).filter((column) => typeof column === "number"));
  for (const field of Object.keys(fields) as ImportField[]) {
    const column = chosen[field];
    if (column === undefined) fields[field] = fields[field].filter((i) => !given.has(i));
    else fields[field] = column === null || column >= headers.length ? [] : [column];
  }

  const used = new Set(Object.values(fields).flat());
  return {
    headers,
    headerRow: at + 1,
    fields,
    examples: headers.map((_, i) => records.slice(at + 1).map((r) => r.cells[i]?.trim()).find(Boolean) ?? ""),
    ask: keys.flatMap((key, column) => {
      const field = Object.hasOwn(ASK_ABOUT, key) ? ASK_ABOUT[key] : undefined;
      return field && !used.has(column) && !fields[field].length && chosen[field] === undefined ? [{ column, field }] : [];
    }),
  };
}

/** The file's columns and what each is read as. Null for a file with nothing in it. */
export function readColumns(text: string, chosen: Choice = {}): Columns | null {
  const { records, header } = findHeader(text);
  if (!records[header] || blank(records[header])) return null;
  return columnsOf(records, header, chosen);
}

/** Rows that look like the same person: the same address, or the same name at the same company. */
function repeatsOf(found: { lead: Lead; row: number }[]): number[][] {
  const groups = new Map<string, number[]>();
  for (const { lead, row } of found) {
    const key = lead.email?.address.toLowerCase() ?? `${lead.person.fullName}|${lead.company.name}`.toLowerCase();
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return [...groups.values()].filter((rows) => rows.length > 1);
}

export function importCsv(text: string, chosen: Choice = {}): ImportResult {
  const { records, header } = findHeader(text);
  if (!records[header] || blank(records[header])) return refused("empty_file");

  const { headers, fields } = columnsOf(records, header, chosen);
  if (!(fields.fullName.length || fields.firstName.length || fields.lastName.length)) return refused("no_name_column");
  if (!fields.companyName.length) return refused("no_company_column");

  const found: { lead: Lead; row: number }[] = [];
  const skipped: SkippedRow[] = [];
  const readAs = new Map<string, ReadAs>();
  const notRead = new Map<string, NotRead>();
  records.slice(header + 1).forEach((record, index) => {
    const { cells, problem } = record;
    if (!problem && blank(record)) return; // a blank line
    const row = header + index + 2;
    const cell = (i: number) => restoreFormulas(cells[i] ?? "").trim();
    const columnOf = (field: ImportField) => fields[field].find((i) => cell(i));
    const value = (field: ImportField) => {
      const i = columnOf(field);
      return i === undefined ? "" : cell(i);
    };
    const ours = (field: ImportField) => headerKey(headers[columnOf(field) ?? -1] ?? "").startsWith("pipefinch ");
    const tooMany = cells.slice(headers.length).some((c) => c.trim());
    const read = problem ?? (tooMany ? "too_many_cells" : readLead(value, ours));
    if (typeof read === "string") return void skipped.push({ row, reason: read, message: IMPORT_MESSAGES[read] });
    found.push({ lead: read, row });
    const { industry, sizeRange, hqCountry } = read.company;
    for (const [field, to, known] of [
      ["industry", industry, Boolean(knownIndustry(industry))],
      ["size", sizeRange, Boolean(sizeRange)],
      ["hqCountry", hqCountry, (COUNTRIES as readonly string[]).includes(hqCountry ?? "")],
    ] as const) {
      const from = value(field);
      if (!from) continue;
      if (!known) {
        const key = `${field}|${from}`;
        notRead.set(key, { field, from, count: (notRead.get(key)?.count ?? 0) + 1 });
      } else if (field !== "size" && to && from.toLowerCase() !== to) {
        const key = `${field}|${from}|${to}`;
        readAs.set(key, { field, from, to, count: (readAs.get(key)?.count ?? 0) + 1 });
      }
    }
  });

  const known = new Set(Object.values(fields).flat());
  return {
    ok: true,
    leads: found.map((f) => f.lead),
    skipped,
    columns: { used: headers.filter((_, i) => known.has(i)), ignored: headers.filter((_, i) => !known.has(i)) },
    readAs: [...readAs.values()],
    notRead: [...notRead.values()].sort((a, b) => b.count - a.count),
    repeats: repeatsOf(found),
  };
}
