import { describe, expect, it } from "vitest";
import { importCsv } from "@/lib/csv/import";
import { IMPORT_MESSAGES } from "@/lib/csv/messages";
import { parseCsv } from "@/lib/csv/parse";
import { leadSchema, type Lead } from "@/lib/leads/types";
import { rankLeads } from "@/lib/ranking/rank";
import { exampleIcp } from "./helpers";

// Every CSV here is invented, with reserved example domains.

const cells = (text: string) => parseCsv(text).records.map((r) => r.cells);

function leadsOf(text: string): Lead[] {
  const result = importCsv(text);
  if (!result.ok) throw new Error(result.error.kind);
  expect(result.skipped).toEqual([]);
  return result.leads;
}

describe("reading CSV (RFC 4180)", () => {
  it("splits rows and cells, with either line ending and no empty row at the end", () => {
    expect(cells("a,b\r\n1,2\r\n")).toEqual([["a", "b"], ["1", "2"]]);
    expect(cells("a,b\n1,2")).toEqual([["a", "b"], ["1", "2"]]);
  });

  it("keeps commas, line breaks and doubled quotes inside quotes", () => {
    expect(cells('name,note\r\n"Sample, Jane","She said ""hello""\r\ntwice"\r\n')).toEqual([["name", "note"], ["Sample, Jane", 'She said "hello"\r\ntwice']]);
  });

  it("keeps empty cells", () => {
    expect(cells('a,b,c\r\n,"",\r\n')).toEqual([["a", "b", "c"], ["", "", ""]]);
  });

  it("drops the byte order mark", () => {
    expect(cells("﻿a,b\n1,2")[0]).toEqual(["a", "b"]);
  });

  it("finds the semicolon German Excel writes, from the header row", () => {
    expect(parseCsv('Vorname;Nachname;"Firma, GmbH"\nJane;Sample;x').delimiter).toBe(";");
    expect(parseCsv('First Name,Last Name,"a;b;c;d"\n').delimiter).toBe(",");
    expect(cells('a;b\n"1;5";2,5')).toEqual([["a", "b"], ["1;5", "2,5"]]);
  });

  it("marks a row with broken quoting", () => {
    const { records } = parseCsv('a,b\n"x"y,2\n3,4');
    expect(records.map((r) => r.problem)).toEqual([undefined, "broken_quotes", undefined]);
    expect(parseCsv('a,b\n1,"never closed\n3,4').records.map((r) => r.problem)).toEqual([undefined, "unclosed_quote"]);
  });
});

describe("importing leads", () => {
  it("reads a generic file", () => {
    const [lead] = leadsOf(
      "First Name,Last Name,Job Title,Company Name,Company Domain Name,Number of Employees,Industry,Company Country,Company City,LinkedIn URL,Email\r\n" +
        "Jane,Sample,Head of Sales,Kestrel Sample Robotics,https://www.kestrel.example.com/about,250,Industrial Automation,Germany,Berlin,linkedin.example.com/in/jane-sample,jane.sample@example.com\r\n",
    );
    expect(lead).toEqual({
      person: { fullName: "Jane Sample", firstName: "Jane", lastName: "Sample", jobTitle: "Head of Sales", role: null, levels: [], linkedinUrl: "https://linkedin.example.com/in/jane-sample" },
      company: { name: "Kestrel Sample Robotics", domain: "kestrel.example.com", sizeRange: "201-500", industry: "industrial automation", hqCountry: "germany", hqCity: "Berlin" },
      email: { address: "jane.sample@example.com", status: "unknown", source: "csv" },
      source: "csv",
    });
    expect(leadSchema.safeParse(lead).success).toBe(true);
  });

  it("reads the headers of an Apollo download", () => {
    const [lead] = leadsOf(
      "First Name,Last Name,Title,Company Name,Website,Industry,# Employees,Company Country,Person Linkedin Url\n" +
        'Max,Muster,Vertriebsleiter,Lumen Sample Logistics AG,http://lumen.example.net,logistics and supply chain,"1,200",Switzerland,http://linkedin.example.com/in/max-muster\n',
    );
    expect(lead.person).toMatchObject({ fullName: "Max Muster", jobTitle: "Vertriebsleiter", linkedinUrl: "https://linkedin.example.com/in/max-muster" });
    expect(lead.company).toMatchObject({ name: "Lumen Sample Logistics AG", domain: "lumen.example.net", sizeRange: "1001-5000", hqCountry: "switzerland" });
  });

  it("reads a German Excel file", () => {
    const [lead] = leadsOf("﻿Vorname;Nachname;Position;Firma;Firmenland;Mitarbeiter;E-Mail\r\nErika;Beispiel;Geschäftsführerin;Birke Sample Software;Österreich;1.200;erika.beispiel@example.org\r\n");
    expect(lead.person.jobTitle).toBe("Geschäftsführerin");
    expect(lead.company).toMatchObject({ name: "Birke Sample Software", hqCountry: "austria", sizeRange: "1001-5000" });
    expect(lead.email?.address).toBe("erika.beispiel@example.org");
  });

  it("never reads the person's own country or city as the company's headquarters", () => {
    const [lead] = leadsOf("First Name,Last Name,Company Name,Country,Country/Region,City\nJane,Sample,Kestrel Sample Robotics,Germany,Germany,Berlin\n");
    expect(lead.company.hqCountry).toBeNull();
    expect(lead.company.hqCity).toBeUndefined();
    const result = importCsv("First Name,Last Name,Company Name,Country\nJane,Sample,Kestrel Sample Robotics,Germany\n");
    expect(result.ok && result.columns.ignored).toEqual(["Country"]);
  });

  it("leaves out what it cannot read instead of guessing", () => {
    const [lead] = leadsOf("Full Name,Company,Company Size,Email,Website\nJane Sample,Kestrel Sample Robotics,50-200,not an address,not a domain\n");
    expect(lead.person).toMatchObject({ fullName: "Jane Sample", firstName: null, lastName: null });
    expect(lead.company).toMatchObject({ sizeRange: null, domain: null });
    expect(lead.email).toBeUndefined();
  });

  it.each([
    ["1", "1-10"],
    ["10", "1-10"],
    ["11", "11-50"],
    ["200", "51-200"],
    ["501", "501-1000"],
    ["5,000", "1001-5000"],
    ["10000", "5001-10000"],
    ["10001", "10001+"],
    ["201 - 500", "201-500"],
    ["1,001-5,000", "1001-5000"],
    ["10,001+", "10001+"],
    ["0", null],
    ["2.5", null],
    ["many", null],
  ])("reads a company size of %s", (written, band) => {
    expect(leadsOf(`Full Name,Company,Employees\nJane Sample,Kestrel Sample Robotics,"${written}"\n`)[0].company.sizeRange).toBe(band);
  });

  it("reports each skipped row with its number and why", () => {
    const result = importCsv(
      "First Name,Last Name,Company Name\n" + // row 1
        "Jane,Sample,Kestrel Sample Robotics\n" + // 2
        ",,Kestrel Sample Robotics\n" + // 3: no name
        "\n" + // 4: blank, not reported
        "Max,Muster,\n" + // 5: no company
        "Erika,Beispiel,Birke Sample Software,extra\n" + // 6: too many cells
        '"Tomas"x,Probe,Quarz Sample Consulting\n' + // 7: broken quotes
        'Ben,Sample,"Amsel Beispiel Studio\n', // 8: never closed
    );
    expect(result.ok && result.leads.map((l) => l.person.fullName)).toEqual(["Jane Sample"]);
    expect(result.ok && result.skipped).toEqual(
      (
        [
          [3, "no_name"],
          [5, "no_company"],
          [6, "too_many_cells"],
          [7, "broken_quotes"],
          [8, "unclosed_quote"],
        ] as const
      ).map(([row, reason]) => ({ row, reason, message: IMPORT_MESSAGES[reason] })),
    );
  });

  it("accepts a short row", () => {
    expect(leadsOf("Full Name,Company,Email\nJane Sample,Kestrel Sample Robotics\n")).toHaveLength(1);
  });

  it.each([
    ["empty_file", ""],
    ["empty_file", "\r\n"],
    ["no_name_column", "Company Name,Website\nKestrel Sample Robotics,kestrel.example.com\n"],
    ["no_company_column", "First Name,Last Name\nJane,Sample\n"],
  ] as const)("refuses a file with %s", (kind, text) => {
    expect(importCsv(text)).toEqual({ ok: false, error: { kind, message: IMPORT_MESSAGES[kind] } });
  });

  it("names the columns it used and those it ignored", () => {
    const result = importCsv("Full Name,Company,Shoe Size\nJane Sample,Kestrel Sample Robotics,40\n");
    expect(result.ok && result.columns).toEqual({ used: ["Full Name", "Company"], ignored: ["Shoe Size"] });
  });

  it("is ranked like any other lead, with no evidence for what the file does not say", () => {
    const leads = leadsOf("Full Name,Company,Company Size,Industry,Company Country\nJane Sample,Kestrel Sample Robotics,201-500,industrial automation,Deutschland\n");
    const [ranked] = rankLeads(leads, exampleIcp()).ranked;
    expect(ranked.reasons.map((r) => r.outcome)).toEqual(["met", "met", "met", "no evidence", "no evidence"]);
    expect(ranked.fit).toBe("low");
  });
});
