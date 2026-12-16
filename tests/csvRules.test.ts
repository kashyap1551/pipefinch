import { describe, expect, it } from "vitest";
import { exportSaid } from "@/app/results/exportSaid";
import { UI } from "@/app/wording";
import { BOARD_HEADERS, EXPORT_HEADERS, EXPORT_TARGETS, exportBoardCsv, exportCsv, type ExportRow, type ExportTarget } from "@/lib/csv/export";
import { HUBSPOT_INDUSTRIES } from "@/lib/csv/hubspotIndustry";
import { DEMO_LEADS } from "@/lib/demo/leads";
import { EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import type { Lead } from "@/lib/leads/types";
import { withoutEmail } from "@/lib/results/rows";
import { exampleLead } from "./helpers";

// PF-87: our CSV files against the rules the CRMs' own help pages give for an import (read 16 December 2026). A rule that the
// pages do not state is a row marked "not stated": what is done instead, and why. Every record here is invented. The rule table
// is the record of the round (docs/rounds/PF-87.md); the report names each page.

const HUBSPOT_SETUP = "https://knowledge.hubspot.com/import-and-export/set-up-your-import-file";
const HUBSPOT_OBJECTS = "https://knowledge.hubspot.com/import-and-export/import-objects";
const PIPEDRIVE_SPREADSHEETS = "https://support.pipedrive.com/en/article/importing-data-into-pipedrive-with-spreadsheets";
const PIPEDRIVE_MANDATORY = "https://support.pipedrive.com/en/article/importing-mandatory-fields";
const DEFAULT_PROPERTIES = ["https://knowledge.hubspot.com/properties/hubspots-default-contact-properties", "https://knowledge.hubspot.com/properties/hubspot-crm-default-company-properties"];

/** What the pages say, or that they say nothing. Kept as data so that a rule without a source cannot be added. */
export const RULES = [
  { crm: "hubspot", rule: "Be UTF-8 encoded if the file includes foreign language characters", source: HUBSPOT_SETUP },
  { crm: "hubspot", rule: "A header row; each column header corresponds to a property", source: HUBSPOT_SETUP },
  { crm: "hubspot", rule: "Contacts: Email (First name and Last name are extras)", source: HUBSPOT_SETUP },
  { crm: "hubspot", rule: "Companies: at least one of Name or Company domain name", source: HUBSPOT_SETUP },
  { crm: "hubspot", rule: "Company domain name takes values up to the top-level domain only", source: HUBSPOT_SETUP },
  { crm: "hubspot", rule: "Dates are day-month-year, month-day-year or year-month-day; phone is +[country code][number]", source: HUBSPOT_SETUP },
  { crm: "hubspot", rule: "Fewer than 1,000 columns; free tools: 20 MB a file", source: HUBSPOT_SETUP },
  { crm: "hubspot", rule: "Several values in one cell are separated by semicolons", source: HUBSPOT_SETUP },
  { crm: "hubspot", rule: "Update or avoid duplicates by a unique identifier (Email for contacts, Company domain name for companies)", source: HUBSPOT_OBJECTS },
  { crm: "hubspot", rule: "Industry takes one of its fixed options", source: DEFAULT_PROPERTIES[1] },
  { crm: "pipedrive", rule: "People need a name (or first and last name); without it no item is created", source: PIPEDRIVE_MANDATORY },
  { crm: "pipedrive", rule: "Organizations need a name; without it no item is created", source: PIPEDRIVE_MANDATORY },
  { crm: "pipedrive", rule: "For people an email or a phone number is recommended", source: PIPEDRIVE_MANDATORY },
  { crm: "pipedrive", rule: "CSV with a header row, one tab; at most 200,000 rows and 50 MB", source: PIPEDRIVE_SPREADSHEETS },
] as const;

/** Not stated by either CRM's pages. What we do, and why, is the second field. */
export const NOT_STATED = [
  ["a byte order mark", "kept: Excel needs it to read umlauts; the manual import test in docs/MORNING.md shows each CRM's reading"],
  ["the delimiter, quoting and line breaks inside a value", "RFC 4180: comma, CRLF, a quoted cell for a comma, quote, line break or a space at either end, quotes doubled"],
  ["the header strings Pipedrive maps by itself, and the 'Person - ' / 'Organization - ' prefixes", "the prefix only on fields Pipedrive has: in the import of 16 December 2026 it put two other 'Person - ' columns into Email (Work) and Person label (PF-96)"],
  ["Pipedrive's date and phone formats", "no phone column is written, and our dates are ISO (YYYY-MM or YYYY-MM-DD)"],
  ["a cell that starts with = + - @", "an apostrophe is put before it (lib/csv/formulas.ts) so a spreadsheet does not run it as a formula"],
] as const;

describe("the rule table", () => {
  it("gives every rule a CRM, a sentence and an official page", () => {
    for (const { crm, rule, source } of RULES) {
      expect(["hubspot", "pipedrive"]).toContain(crm);
      expect(rule.length).toBeGreaterThan(10);
      expect(source, rule).toMatch(/^https:\/\/(knowledge\.hubspot\.com|support\.pipedrive\.com)\//);
    }
  });

  it("says what is done where the pages are silent", () => {
    for (const [what, done] of NOT_STATED) {
      expect(what.length).toBeGreaterThan(5);
      expect(done.length).toBeGreaterThan(20);
    }
  });
});

/**
 * A CSV reader of RFC 4180, written here and not taken from the app, so that the app's own reader is not what vouches for its writer.
 * Returns null when the text is not well formed.
 */
function readRfc4180(text: string): string[][] | null {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let wasQuoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') {
      if (cell !== "") return null; // a quote in the middle of an unquoted cell
      quoted = true;
      wasQuoted = true;
    } else if (c === ",") {
      row.push(cell);
      cell = "";
      wasQuoted = false;
    } else if (c === "\r" && text[i + 1] === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      wasQuoted = false;
      i++;
    } else if (c === "\n" || c === "\r") return null; // a bare line break outside quotes
    else if (wasQuoted) return null; // text after a closing quote
    else cell += c;
  }
  if (quoted || cell !== "" || row.length > 0) return null; // no final CRLF, or an unclosed quote
  return rows;
}

const asRow = (lead: Lead): ExportRow => ({ lead });
const demo = [...DEMO_LEADS, ...Object.values(EXAMPLE_LEADS).flat()];
const awkwardName = 'Zoë "ZZ" Müller; Dr., née Böhm';
const awkward = exampleLead({
  person: { fullName: awkwardName, firstName: "Zoë", lastName: "Müller", jobTitle: "Head of Sales, DACH\r\nand Benelux", role: null, levels: ["director", "vp"] },
  company: { name: ' Café "Beispiel", Hof & Söhne ', domain: "hof.example.com", sizeRange: "1-10", industry: "food production", hqCountry: "germany" },
  email: { address: "zoe.sample@example.com", status: "verified", source: "demo" },
});

const text = (csv: string) => csv.replace(/^﻿/, "");

describe.each(EXPORT_TARGETS)("%s file: how it is written", (target) => {
  const rows = [...demo, awkward].map(asRow);
  const csv = exportCsv(rows, target);

  it("is UTF-8: a byte order mark first, and what the bytes say is what was written", () => {
    const bytes = new TextEncoder().encode(csv);
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const strict = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    expect(strict).toBe(csv);
    expect(strict).toContain("Müller");
    expect(strict).toContain("Café");
  });

  it("reads back, by an independent RFC 4180 reader, as a table with one header row and no blank line", () => {
    const table = readRfc4180(text(csv));
    expect(table).not.toBeNull();
    expect(table!.length).toBe(rows.length + 1);
    expect(table![0]).toEqual(EXPORT_HEADERS[target]);
    for (const row of table!) expect(row.length).toBe(EXPORT_HEADERS[target].length);
  });

  it("keeps a comma, a quote, a semicolon, a line break and spaces at the ends of a value exactly (after the formula guard)", () => {
    const table = readRfc4180(text(csv))!;
    const last = table.at(-1)!;
    const nameAt = EXPORT_HEADERS[target].indexOf(target === "hubspot" ? "Company name" : "Organization - Name");
    expect(last[nameAt]).toBe(' Café "Beispiel", Hof & Söhne ');
    const titleAt = EXPORT_HEADERS[target].indexOf(target === "hubspot" ? "Job title" : "Pipefinch job title");
    expect(last[titleAt]).toBe("Head of Sales, DACH\r\nand Benelux");
    const fullAt = EXPORT_HEADERS[target].indexOf(target === "hubspot" ? "Pipefinch full name" : "Person - Name");
    expect(last[fullAt]).toBe(awkwardName);
  });

  it("has no header twice and fewer than 1,000 columns", () => {
    const headers = EXPORT_HEADERS[target];
    expect(new Set(headers).size).toBe(headers.length);
    expect(headers.length).toBeLessThan(1000);
  });

  it("writes no phone column, so no phone format can be wrong", () => {
    expect(EXPORT_HEADERS[target].filter((h) => /phone|mobile/i.test(h))).toEqual([]);
  });

  it("writes our own dates as YYYY, YYYY-MM or YYYY-MM-DD only, which no day-month-year reading can take for another date", () => {
    const table = readRfc4180(text(csv))!;
    for (const header of ["Pipefinch job start date", "Pipefinch last verified"]) {
      const at = EXPORT_HEADERS[target].indexOf(header);
      for (const row of table.slice(1)) expect(row[at], header).toMatch(/^(\d{4}(-\d{2}(-\d{2})?)?)?$/);
    }
  });

  it("puts several values of one cell between semicolons, as HubSpot's page asks", () => {
    const table = readRfc4180(text(csv))!;
    const at = EXPORT_HEADERS[target].indexOf("Pipefinch levels");
    expect(table.at(-1)![at]).toBe("director; vp");
  });
});

describe("HubSpot file: its own rules", () => {
  const rows = [...demo, awkward].map(asRow);
  const table = readRfc4180(text(exportCsv(rows, "hubspot")))!;
  const headers = table[0];
  const column = (name: string) => table.slice(1).map((row) => row[headers.indexOf(name)]);

  it("has only headers that are default properties HubSpot documents, or that start with 'Pipefinch '", () => {
    // The default properties recorded in docs/DECISIONS.md ("CSV columns: facts and sources"), with the pages they come from.
    const documented = ["First name", "Last name", "Email", "Job title", "LinkedIn URL", "Company name", "Company domain name", "Industry", "LinkedIn company page"];
    for (const header of headers) expect(documented.includes(header) || header.startsWith("Pipefinch "), header).toBe(true);
  });

  it("gives every row a Company name or a Company domain name (the companies' rule)", () => {
    const names = column("Company name");
    const domains = column("Company domain name");
    names.forEach((name, i) => expect(name !== "" || domains[i] !== "", `row ${i + 1}`).toBe(true));
  });

  it("holds in Company domain name nothing after the top-level domain: no scheme, path, query, fragment or space", () => {
    for (const domain of column("Company domain name")) expect(domain).not.toMatch(/[/?#\s:]/);
    const messy = readRfc4180(text(exportCsv([asRow(exampleLead({ company: { name: "Messy", domain: "https://www.messy.example.com/home?x=1", sizeRange: null, industry: null, hqCountry: null } }))], "hubspot")))!;
    expect(messy[1][headers.indexOf("Company domain name")]).not.toMatch(/[/?#\s:]/);
  });

  it("fills Industry only with an exact HubSpot option", () => {
    for (const industry of column("Industry")) expect(industry === "" || (HUBSPOT_INDUSTRIES as readonly string[]).includes(industry), industry).toBe(true);
  });
});

describe("Pipedrive file: its own rules", () => {
  const rows = [...demo, awkward].map(asRow);
  const table = readRfc4180(text(exportCsv(rows, "pipedrive")))!;
  const headers = table[0];
  const column = (name: string) => table.slice(1).map((row) => row[headers.indexOf(name)]);

  it("gives every row a person's name and an organization's name, the two the import cannot do without", () => {
    column("Person - Name").forEach((name, i) => expect(name, `person, row ${i + 1}`).not.toBe(""));
    column("Organization - Name").forEach((name, i) => expect(name, `organization, row ${i + 1}`).not.toBe(""));
  });

  // PF-96. Pipedrive maps columns by their names, and has no default job title or LinkedIn field for a person
  // (https://support.pipedrive.com/en/article/data-fields-in-pipedrive, https://support.pipedrive.com/en/article/import-fields).
  // In the real import of 16 December 2026, "Person - LinkedIn URL" went to Email (Work) and "Person - Job title" to Person label.
  it("puts 'Person - ' only on the four columns that are person fields in Pipedrive", () => {
    expect(headers.filter((h) => h.startsWith("Person - "))).toEqual(["Person - Name", "Person - First name", "Person - Last name", "Person - Email"]);
  });

  it("has these headers before Pipefinch's other columns, in this order", () => {
    expect(headers.slice(0, 10)).toEqual([
      "Person - Name",
      "Person - First name",
      "Person - Last name",
      "Person - Email",
      "Pipefinch job title",
      "Pipefinch LinkedIn URL",
      "Organization - Name",
      "Organization - Website",
      "Organization - Industry",
      "Organization - LinkedIn profile",
    ]);
  });

  it("writes the job title and the LinkedIn address under those two headers", () => {
    const lead = exampleLead({ person: { ...exampleLead().person, jobTitle: "Head of Sales", linkedinUrl: "https://linkedin.example.com/in/jane-sample" } });
    const [head, row] = readRfc4180(text(exportCsv([asRow(lead)], "pipedrive")))!;
    expect(row[head.indexOf("Pipefinch job title")]).toBe("Head of Sales");
    expect(row[head.indexOf("Pipefinch LinkedIn URL")]).toBe("https://linkedin.example.com/in/jane-sample");
  });
});

describe("the largest file the app can make stays inside the CRMs' limits", () => {
  // The import takes at most 2,000,000 bytes (app/import/ImportScreen.tsx). Its smallest useful row is about 30 bytes, so about
  // 66,000 leads is a generous ceiling for one list; the board and the search are far smaller.
  const many = Array.from({ length: 66_000 }, (_, i) => asRow(exampleLead({ person: { fullName: `Person Number${i} Sample`, firstName: null, lastName: null, jobTitle: "Head of Sales", role: "sales", levels: ["director"] }, company: { name: `Company ${i} Sample`, domain: `c${i}.example.com`, sizeRange: "11-50", industry: "logistics and supply chain", hqCountry: "germany" } })));

  it.each(EXPORT_TARGETS)("%s: under 20 MB (HubSpot free tools), 50 MB (Pipedrive) and 200,000 rows", (target: ExportTarget) => {
    const csv = exportCsv(many, target);
    const bytes = new TextEncoder().encode(csv).length;
    expect(bytes).toBeLessThan(20 * 1024 * 1024);
    expect(csv.split("\r\n").length - 2).toBe(many.length);
    expect(many.length).toBeLessThan(200_000);
  });
});

describe("the outreach board's file", () => {
  it.each(EXPORT_TARGETS)("%s: the same checks, with three more columns after the CRM's own", (target) => {
    const rows: ExportRow[] = [...demo.slice(0, 5), awkward].map((lead, i) => ({ lead, board: { status: "Contacted", nextStep: i % 2 ? "2026-12-20" : undefined, note: i === 5 ? 'He said "call in March", then left.\r\nNo email.' : undefined } }));
    const table = readRfc4180(text(exportBoardCsv(rows, target)));
    expect(table).not.toBeNull();
    expect(table![0]).toEqual([...EXPORT_HEADERS[target], ...BOARD_HEADERS]);
    expect(new Set(table![0]).size).toBe(table![0].length);
    for (const row of table!) expect(row.length).toBe(table![0].length);
    expect(table!.at(-1)!.at(-1)).toBe('He said "call in March", then left.\r\nNo email.');
  });
});

// HubSpot's set-up page lists Email for contacts, but the real import of 16 December 2026 created all 8 contacts without one (PF-96).
describe("a contact without an email address", () => {
  const withEmail = exampleLead({ email: { address: "jane.sample@example.com", status: "verified", source: "demo" } });
  const without = exampleLead({ email: undefined });

  it("is counted", () => {
    expect(withoutEmail([asRow(withEmail), asRow(without), asRow(without)])).toBe(2);
    expect(withoutEmail([asRow(withEmail)])).toBe(0);
    expect(withoutEmail([])).toBe(0);
  });

  it("is told to the seller after a HubSpot download: they are imported, and importing twice makes duplicates", () => {
    expect(exportSaid("hubspot", 3, 2)).toBe(
      "Downloaded pipefinch-hubspot.csv. Leads in it: 3. Leads without an email address: 2. HubSpot still imports them, but can't match them to contacts you already have, so importing the same file twice makes duplicates.",
    );
  });

  it("is told after a Pipedrive download as a recommendation, not a rule", () => {
    const said = exportSaid("pipedrive", 3, 2);
    expect(said).toContain("Leads without an email address: 2.");
    expect(said).toMatch(/Pipedrive suggests/);
    expect(said).not.toMatch(/needs an email/);
  });

  it("says nothing extra when every lead has one", () => {
    expect(exportSaid("hubspot", 3, 0)).toBe("Downloaded pipefinch-hubspot.csv. Leads in it: 3.");
    expect(exportSaid("pipedrive", 1)).toBe("Downloaded pipefinch-pipedrive.csv. Leads in it: 1.");
  });

  it.each([
    ["HubSpot", UI.exportNoEmailHubspot, "PF-96"],
    ["Pipedrive", UI.exportNoEmailPipedrive, "was DRAFT, PF-87"],
  ])("the %s sentence is in docs/WORDING.md, approved by the reviewer on 2026-12-16", async (_crm, sentence, round) => {
    const { readFileSync } = await import("node:fs");
    const row = readFileSync("docs/WORDING.md", "utf8").split("\n").find((line) => line.startsWith("|") && line.includes(`| ${sentence} |`));
    expect(row, sentence).toMatch(new RegExp(`^\\|\\s*APPROVED \\(2026-12-16, by the reviewer, an AI model, at the owner.s request; not the owner.s approval; ${round}\\)`));
  });
});
