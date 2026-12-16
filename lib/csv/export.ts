import { cityName, countryName } from "../leads/display";
import { normalizeDomain } from "../leads/normalize";
import { NAME_SPLIT_NOTE, namesForExport } from "../leads/names";
import type { Lead } from "../leads/types";
import { FIT_NAMES } from "../ranking/fitNames";
import type { Fit, RankNote, Reason } from "../ranking/rank";
import { neutralizeFormulas } from "./formulas";
import { hubspotIndustry } from "./hubspotIndustry";

// Leads as a CSV file for HubSpot or Pipedrive: UTF-8 with a byte order mark (so Excel reads umlauts), commas, CRLF.
// Pure. What a record does not say stays an empty cell. Column names and their sources: docs/DECISIONS.md, "CSV columns".

export type ExportRow = {
  lead: Lead;
  fit?: Fit;
  reasons?: Reason[];
  /** How some points were met, and "new in role" (lib/ranking/rank.ts). */
  notes?: RankNote[];
  /** Only in a download of the outreach board. */
  board?: { status: string; nextStep?: string; note?: string };
};

type Column = [header: string, value: (row: ExportRow) => string | null | undefined];

/** How a note reads inside a reason's brackets. */
function noteText(note: RankNote): string {
  if (note.kind === "levelAbove") return `above ${note.with}, which counts as a match`;
  if (note.kind === "muchMoreSenior") return "much more senior than the levels chosen";
  if (note.kind === "sameFamily") return `same family as ${note.with}`;
  return "";
}

/** One reason as a line of text, in a download and in what is sent to a webhook. A note on the same point adds how it was met. */
export function reasonText({ criterion, fieldPath, outcome, value, inferred, byAi, anyIndustry, anyRole }: Reason, note?: RankNote): string {
  const stated = Array.isArray(value) ? value.join(", ") : (value ?? "");
  // Role and level read from a title both name person.jobTitle, so the note says which of the two it is (and whether the AI read it: PF-84).
  const notes = [inferred && `${criterion} ${byAi ? "read by AI from" : "from"} job title`, anyIndustry && "any industry accepted", anyRole && "any role accepted at this level", note && noteText(note)];
  const shown = [stated, ...notes].filter(Boolean).join(", ");
  return `${fieldPath}: ${outcome}${shown ? ` (${shown})` : ""}`;
}

/** Every reason of a lead as lines of text: the points, each with its note, and "new in role" when the record says so. */
export function reasonLines(reasons: readonly Reason[], notes: readonly RankNote[] = []): string[] {
  const fresh = notes.find((n) => n.kind === "newInRole");
  return [
    ...reasons.map((reason) => reasonText(reason, notes.find((n) => n.criterion === reason.criterion))),
    ...(fresh ? [`jobStartDate: new in role (${fresh.value}${fresh.asOf ? `, as of ${fresh.asOf}` : ""})`] : []),
  ];
}

/** What neither CRM has a standard column for. The same in both files, and import reads them back. */
const OWN_COLUMNS: Column[] = [
  ["Pipefinch role", ({ lead }) => lead.person.role],
  ["Pipefinch levels", ({ lead }) => lead.person.levels.join("; ")],
  // "people" after the band, or a spreadsheet reads "1-10" as a date.
  ["Pipefinch company size", ({ lead }) => lead.company.sizeRange && `${lead.company.sizeRange} people`],
  // Not "Country/Region": on a contact that means where the person lives.
  ["Pipefinch company HQ country", ({ lead }) => lead.company.hqCountry && countryName(lead.company.hqCountry)],
  ["Pipefinch company HQ city", ({ lead }) => lead.company.hqCity && cityName(lead.company.hqCity)],
  ["Pipefinch job start date", ({ lead }) => lead.jobStartDate],
  ["Pipefinch last verified", ({ lead }) => lead.lastVerified],
  ["Pipefinch fit", ({ fit }) => fit && FIT_NAMES[fit]],
  ["Pipefinch reasons", ({ reasons, notes }) => reasons && reasonLines(reasons, notes).join("; ")],
  ["Pipefinch email status", ({ lead }) => lead.email?.status],
  // Says that the first and last name in this row were not in the record: they were split off the full name (lib/leads/names.ts).
  ["Pipefinch name split", ({ lead }) => (namesForExport(lead.person).split ? NAME_SPLIT_NOTE : null)],
];

const COLUMNS = {
  hubspot: [
    // A record with only a full name is split for these two columns: first word, then the rest (lib/leads/names.ts).
    ["First name", ({ lead }) => namesForExport(lead.person).firstName],
    ["Last name", ({ lead }) => namesForExport(lead.person).lastName],
    ["Email", ({ lead }) => lead.email?.address],
    ["Job title", ({ lead }) => lead.person.jobTitle],
    ["LinkedIn URL", ({ lead }) => lead.person.linkedinUrl],
    ["Company name", ({ lead }) => lead.company.name],
    // HubSpot keeps a domain up to the top-level domain and drops what follows (set-up page, PF-87): so nothing else is written.
    ["Company domain name", ({ lead }) => normalizeDomain(lead.company.domain)],
    // A fixed list in HubSpot: empty unless there is an exact value there (hubspotIndustry.ts). Ours is kept beside it.
    ["Industry", ({ lead }) => hubspotIndustry(lead.company.industry)],
    ["LinkedIn company page", ({ lead }) => lead.company.linkedinUrl],
    ["Pipefinch industry", ({ lead }) => lead.company.industry],
    ["Pipefinch full name", ({ lead }) => lead.person.fullName],
    ...OWN_COLUMNS,
  ],
  // One row holds a person and their organization; the prefix says which "Name" is which.
  pipedrive: [
    ["Person - Name", ({ lead }) => lead.person.fullName],
    ["Person - First name", ({ lead }) => namesForExport(lead.person).firstName],
    ["Person - Last name", ({ lead }) => namesForExport(lead.person).lastName],
    ["Person - Email", ({ lead }) => lead.email?.address],
    // Not "Person - ": Pipedrive has no default field for these two, and with that prefix its import put them into Email (Work) and Person label (PF-96).
    ["Pipefinch job title", ({ lead }) => lead.person.jobTitle],
    ["Pipefinch LinkedIn URL", ({ lead }) => lead.person.linkedinUrl],
    ["Organization - Name", ({ lead }) => lead.company.name],
    ["Organization - Website", ({ lead }) => normalizeDomain(lead.company.domain)],
    ["Organization - Industry", ({ lead }) => lead.company.industry],
    ["Organization - LinkedIn profile", ({ lead }) => lead.company.linkedinUrl],
    ...OWN_COLUMNS,
  ],
} satisfies Record<string, Column[]>;

export type ExportTarget = keyof typeof COLUMNS;
export const EXPORT_TARGETS = Object.keys(COLUMNS) as ExportTarget[];

export const EXPORT_HEADERS = Object.fromEntries(EXPORT_TARGETS.map((t) => [t, COLUMNS[t].map(([header]) => header)])) as Record<ExportTarget, string[]>;

function cell(text: string): string {
  const safe = neutralizeFormulas(text);
  return /[",;\t\r\n]|^\s|\s$/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** What the outreach board adds after a CRM's columns. */
const BOARD_COLUMNS: Column[] = [
  ["Pipefinch status", ({ board }) => board?.status],
  ["Pipefinch next step date", ({ board }) => board?.nextStep],
  ["Pipefinch note", ({ board }) => board?.note],
];

export const BOARD_HEADERS = BOARD_COLUMNS.map(([header]) => header);

function csvOf(rows: readonly ExportRow[], columns: Column[]): string {
  const lines = [columns.map(([header]) => header), ...rows.map((row) => columns.map(([, value]) => value(row) ?? ""))];
  return `﻿${lines.map((line) => line.map(cell).join(",")).join("\r\n")}\r\n`;
}

export const exportCsv = (rows: readonly ExportRow[], target: ExportTarget): string => csvOf(rows, COLUMNS[target]);

export const exportBoardCsv = (rows: readonly ExportRow[], target: ExportTarget): string => csvOf(rows, [...COLUMNS[target], ...BOARD_COLUMNS]);
