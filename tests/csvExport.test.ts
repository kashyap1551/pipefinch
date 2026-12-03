import { describe, expect, it } from "vitest";
import { EXPORT_HEADERS, EXPORT_TARGETS, exportCsv } from "@/lib/csv/export";
import { importCsv } from "@/lib/csv/import";
import { parseCsv } from "@/lib/csv/parse";
import { DEMO_LEADS } from "@/lib/demo/leads";
import type { Lead } from "@/lib/leads/types";
import { parsePdlSearchResponse } from "@/lib/providers/pdl";
import { rankLeads } from "@/lib/ranking/rank";
import { exampleIcp, exampleLead, fixture } from "./helpers";

function fromFixture(path: string): Lead[] {
  const result = parsePdlSearchResponse(200, fixture(path));
  if (!result.ok) throw new Error("the fixture should parse");
  return result.leads;
}

const awkward = exampleLead({
  person: { fullName: 'Jane "JJ" Sample; Dr.', firstName: null, lastName: null, jobTitle: "Head of Sales, DACH\r\nand Benelux", role: null, levels: ["director", "vp"] },
  company: { name: "Kestrel Sample Robotics", domain: null, sizeRange: "1-10", industry: null, hqCountry: null },
  email: { address: "jane.sample@example.com", status: "verified", source: "hunter" },
});

const LEADS = [...DEMO_LEADS, ...fromFixture("pdl/search-200.json"), ...fromFixture("pdl/search-200-paid-email.json"), awkward];

/** What a file cannot keep: where the data came from. It all says "csv" afterwards. */
const asImported = (lead: Lead): Lead => ({ ...lead, source: "csv", ...(lead.email ? { email: { ...lead.email, source: "csv" as const } } : {}) });

function table(text: string) {
  const [header, ...rows] = parseCsv(text).records.map((r) => r.cells);
  return rows.map((row) => Object.fromEntries(header.map((name, i) => [name, row[i]])));
}

describe.each(EXPORT_TARGETS)("export for %s", (target) => {
  const ranked = rankLeads(LEADS, exampleIcp()).ranked;
  const text = exportCsv(ranked, target);

  it("starts with the byte order mark, uses commas and ends every row with CRLF", () => {
    expect(text.startsWith("﻿")).toBe(true);
    expect(text.endsWith("\r\n")).toBe(true);
    expect(parseCsv(text).delimiter).toBe(",");
    expect(parseCsv(text).records.map((r) => r.cells.length)).toEqual(Array(LEADS.length + 1).fill(EXPORT_HEADERS[target].length));
    expect(parseCsv(text).records[0].cells).toEqual(EXPORT_HEADERS[target]);
  });

  it("keeps every field through export and import again", () => {
    const back = importCsv(text);
    expect(back.ok && back.skipped).toEqual([]);
    expect(back.ok && back.columns.ignored).toEqual(["Pipefinch fit", "Pipefinch reasons"]);
    expect(back.ok && back.leads).toEqual(ranked.map((r) => asImported(r.lead)));
  });

  it("writes fit, reasons naming fields, and the email status", () => {
    const row = table(exportCsv(rankLeads([exampleLead({ email: { address: "jane.sample@example.com", status: "guessed", source: "hunter" }, company: { ...exampleLead().company, hqCountry: "austria", sizeRange: null } })], exampleIcp()).ranked, target))[0];
    expect(row["Pipefinch fit"]).toBe("low");
    expect(row["Pipefinch email status"]).toBe("guessed");
    expect(row["Pipefinch reasons"]).toBe(
      "company.industry: met (industrial automation); company.sizeRange: no evidence; company.hqCountry: not met (austria); person.role: met (sales); person.levels: met (director)",
    );
  });

  it("leaves fit, reasons and email status empty when there are none", () => {
    const row = table(exportCsv([{ lead: exampleLead() }], target))[0];
    expect([row["Pipefinch fit"], row["Pipefinch reasons"], row["Pipefinch email status"]]).toEqual(["", "", ""]);
  });
});

describe("columns", () => {
  const value = (target: "hubspot" | "pipedrive") => table(exportCsv([{ lead: fromFixture("pdl/search-200-paid-email.json")[0] }], target))[0];

  it("uses HubSpot's contact property names, and never its contact country for the company's headquarters", () => {
    expect(value("hubspot")).toMatchObject({
      "First name": "jane",
      "Last name": "sample",
      Email: "jane.sample@example.com",
      "Job title": "marketing manager",
      "Company name": "kestrel sample robotics",
      "Company domain name": "kestrel.example.com",
      "Pipefinch company HQ country": "Germany",
      "Pipefinch company size": "201-500 people",
    });
    expect(EXPORT_HEADERS.hubspot).not.toContain("Country/Region");
    expect(EXPORT_HEADERS.hubspot).not.toContain("City");
  });

  it("says for Pipedrive which columns belong to the person and which to the organization", () => {
    expect(value("pipedrive")).toMatchObject({
      "Person - Name": "jane sample",
      "Person - Email": "jane.sample@example.com",
      "Organization - Name": "kestrel sample robotics",
      "Organization - Website": "kestrel.example.com",
    });
  });
});

describe("spreadsheet formulas", () => {
  const attacks = ['=HYPERLINK("https://example.com","click")', "+1+1", "-2+3", "@SUM(A1)", "\t=1+1", "\r=1+1", "'=already quoted", "harmless;=1+1", "line\n@SUM(A1)"];

  it.each(attacks)("neutralises %j in any cell, and gives it back on import", (attack) => {
    const lead = exampleLead({ person: { ...exampleLead().person, jobTitle: attack }, company: { ...exampleLead().company, name: attack } });
    const text = exportCsv([{ lead }], "hubspot");
    // Read with either delimiter: German Excel splits on semicolons.
    for (const cell of parseCsv(text).records.flatMap((r) => r.cells)) expect(cell).not.toMatch(/^[=+\-@\t\r]/);
    for (const piece of text.split(/[;\t\r\n]/)) expect(piece).not.toMatch(/^[=+\-@]/);
    const back = importCsv(text);
    // Import trims the ends of a cell, as it does for every file.
    expect(back.ok && back.leads[0].person.jobTitle).toBe(attack.trim());
    expect(back.ok && back.leads[0].company.name).toBe(attack.trim());
  });

  it("puts an apostrophe in front of a dangerous cell", () => {
    const lead = exampleLead({ person: { ...exampleLead().person, jobTitle: "=1+1" } });
    expect(table(exportCsv([{ lead }], "hubspot"))[0]["Job title"]).toBe("'=1+1");
  });
});
