import { z } from "zod";
import { NAME_SPLIT_NOTE, splitFullName } from "../leads/names";
import { httpsUrl, normalizeDomain } from "../leads/normalize";
import { EMAIL_STATUSES, leadSchema, type EmailStatus, type Lead } from "../leads/types";
import { SIZE_BANDS, type SizeBand } from "../leads/vocab";
import { COLUMN_ALIASES, headerKey, type ImportField } from "./columns";
import { restoreFormulas } from "./formulas";
import { IMPORT_MESSAGES } from "./messages";
import { parseCsv } from "./parse";

// Turns a CSV file into leads with source "csv". Pure. What the file does not say stays "not stated": nothing is worked out from
// something else (no names split, no role guessed from a job title, no domain taken from an address). Names that Pipefinch itself
// split for a download are taken out again.

type Refusal = "empty_file" | "no_name_column" | "no_company_column";
export type SkipReason = "no_name" | "no_company" | "too_many_cells" | "broken_quotes" | "unclosed_quote" | "unreadable";

export type SkippedRow = {
  /** The row as a spreadsheet numbers it: the header is row 1. */
  row: number;
  reason: SkipReason;
  message: string;
};

export type ImportResult =
  | { ok: true; leads: Lead[]; skipped: SkippedRow[]; columns: { used: string[]; ignored: string[] } }
  | { ok: false; error: { kind: Refusal; message: string } };

const refused = (kind: Refusal): ImportResult => ({ ok: false, error: { kind, message: IMPORT_MESSAGES[kind] } });

const COUNTRY_NAMES: Record<string, string> = { deutschland: "germany", österreich: "austria", schweiz: "switzerland", niederlande: "netherlands" };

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

/** A head count or one of our bands. A different range ("50-200") could fall in two bands, so it says nothing. */
function readSize(text: string): SizeBand | null {
  // Thousands separators go, English or German; a decimal point stays and makes the number unreadable.
  const plain = text.replace(/\s*(people|employees|mitarbeiter)$/i, "").replace(/\s/g, "").replace(/(?<=\d)[.,](?=\d{3}(?!\d))/g, "").replace("–", "-");
  if ((SIZE_BANDS as readonly string[]).includes(plain)) return plain as SizeBand;
  if (!/^\d+$/.test(plain) || Number(plain) < 1) return null;
  return SIZE_TOP.find(([top]) => Number(plain) <= top)![1];
}

const lower = (text: string) => text.toLowerCase() || null;
const date = (text: string) => (/^\d{4}(-\d{2}(-\d{2})?)?$/.test(text) ? text : undefined);
const optional = <K extends string, V>(key: K, value: V | null | undefined) => (value ? ({ [key]: value } as Record<K, V>) : {});

function readLead(value: (field: ImportField) => string): Lead | SkipReason {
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

  const country = lower(value("hqCountry"));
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
      industry: lower(value("industry")),
      hqCountry: country && (COUNTRY_NAMES[country] ?? country),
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

export function importCsv(text: string): ImportResult {
  const [header, ...rows] = parseCsv(text).records;
  if (!header || header.cells.every((c) => !c.trim())) return refused("empty_file");

  const keys = header.cells.map(headerKey);
  const columns = Object.fromEntries(
    Object.entries(COLUMN_ALIASES).map(([field, aliases]) => [
      field,
      (aliases as readonly string[]).flatMap((alias) => keys.flatMap((key, i) => (key === alias ? [i] : []))),
    ]),
  ) as Record<ImportField, number[]>;

  if (!(columns.fullName.length || columns.firstName.length || columns.lastName.length)) return refused("no_name_column");
  if (!columns.companyName.length) return refused("no_company_column");

  const leads: Lead[] = [];
  const skipped: SkippedRow[] = [];
  rows.forEach(({ cells, problem }, index) => {
    if (!problem && cells.every((c) => !c.trim())) return; // a blank line
    const value = (field: ImportField) => columns[field].map((i) => restoreFormulas(cells[i] ?? "").trim()).find(Boolean) ?? "";
    const tooMany = cells.slice(keys.length).some((c) => c.trim());
    const read = problem ?? (tooMany ? "too_many_cells" : readLead(value));
    if (typeof read === "string") skipped.push({ row: index + 2, reason: read, message: IMPORT_MESSAGES[read] });
    else leads.push(read);
  });

  const known = new Set(Object.values(columns).flat());
  return {
    ok: true,
    leads,
    skipped,
    columns: { used: header.cells.filter((_, i) => known.has(i)), ignored: header.cells.filter((_, i) => !known.has(i)) },
  };
}
