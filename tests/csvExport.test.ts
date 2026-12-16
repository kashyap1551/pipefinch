import { describe, expect, it } from "vitest";
import { EXPORT_HEADERS, EXPORT_TARGETS, exportCsv } from "@/lib/csv/export";
import { HUBSPOT_INDUSTRIES } from "@/lib/csv/hubspotIndustry";
import { importCsv } from "@/lib/csv/import";
import { parseCsv } from "@/lib/csv/parse";
import { DEMO_LEADS } from "@/lib/demo/leads";
import { cityName } from "@/lib/leads/display";
import type { Lead } from "@/lib/leads/types";
import { INDUSTRIES } from "@/lib/leads/vocab";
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

/**
 * What a file does not keep: where the data came from (it all says "csv" afterwards), and a city written all in small letters,
 * which the file writes with capitals (PF-15; the words themselves are pinned in tests/cityName.test.ts).
 */
const asImported = (lead: Lead): Lead => ({
  ...lead,
  company: { ...lead.company, ...(lead.company.hqCity ? { hqCity: cityName(lead.company.hqCity) } : {}) },
  source: "csv",
  ...(lead.email ? { email: { ...lead.email, source: "csv" as const } } : {}),
});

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
    expect(row["Pipefinch fit"]).toBe("Low"); // PF-51: the file writes the words shown, not the stored code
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

describe.each(EXPORT_TARGETS)("a lead with only a full name, in a %s file", (target) => {
  const [FIRST, LAST] = target === "hubspot" ? ["First name", "Last name"] : ["Person - First name", "Person - Last name"];
  const FULL = target === "hubspot" ? "Pipefinch full name" : "Person - Name";
  const named = (fullName: string, firstName: string | null = null, lastName: string | null = null) =>
    exampleLead({ person: { ...exampleLead().person, fullName, firstName, lastName } });
  const row = (lead: Lead) => table(exportCsv([{ lead }], target))[0];

  it.each([
    ["Jane Sample", "Jane", "Sample"],
    ["Solo", "Solo", ""],
    ["Ludwig van Beispiel", "Ludwig", "van Beispiel"],
    ["Marie de la Probe", "Marie", "de la Probe"],
    ["  Erika   Beispiel ", "Erika", "Beispiel"],
  ])("splits %j into the first word and the rest", (fullName, first, last) => {
    const written = row(named(fullName));
    expect([written[FIRST], written[LAST], written["Pipefinch name split"]]).toEqual([first, last, "from full name"]);
    expect(written[FULL]).toBe(fullName);
  });

  it.each([
    ["Jane Sample", "Jane", "Sample"],
    ["Jane Sample", "Jane", null],
    ["Jane Sample", null, "Sample"],
  ])("writes the names of a record that states any part of them, as they are (%j, %j, %j)", (fullName, first, last) => {
    const written = row(named(fullName, first, last));
    expect([written[FIRST], written[LAST], written["Pipefinch name split"]]).toEqual([first ?? "", last ?? "", ""]);
  });

  it("takes the split names out again on import", () => {
    for (const fullName of ["Jane Sample", "Solo", "Ludwig van Beispiel"]) {
      const back = importCsv(exportCsv([{ lead: named(fullName) }], target));
      expect(back.ok && back.leads[0].person).toMatchObject({ fullName, firstName: null, lastName: null });
    }
  });

  it("keeps names that were changed in the file after the download", () => {
    const edited = exportCsv([{ lead: named("Ludwig van Beispiel") }], target).replace(",van Beispiel,", ",Beispiel,");
    const back = importCsv(edited);
    expect(back.ok && back.leads[0].person).toMatchObject({ fullName: "Ludwig van Beispiel", firstName: "Ludwig", lastName: "Beispiel" });
  });
});

describe("HubSpot's fixed list of industries", () => {
  const inIndustry = (industry: string | null) => exampleLead({ company: { ...exampleLead().company, industry } });
  const row = (industry: string | null) => table(exportCsv([{ lead: inIndustry(industry) }], "hubspot"))[0];

  it("writes HubSpot's own value where there is an exact one", () => {
    expect(row("airlines/aviation")).toMatchObject({ Industry: "Airlines/Aviation", "Pipefinch industry": "airlines/aviation" });
  });

  it.each(["industrial automation", "computer software", "maschinenbau"])("leaves HubSpot's column empty for %s and keeps our value beside it", (industry) => {
    expect(row(industry)).toMatchObject({ Industry: "", "Pipefinch industry": industry });
  });

  it("leaves both empty when the record says nothing", () => {
    expect(row(null)).toMatchObject({ Industry: "", "Pipefinch industry": "" });
  });

  it("maps only values of ours, each to a value that reads back as the same one", () => {
    for (const [ours, theirs] of Object.entries(HUBSPOT_INDUSTRIES)) {
      expect(INDUSTRIES).toContain(ours);
      expect(theirs.toLowerCase()).toBe(ours);
    }
  });

  it("brings the industry back on import, whether HubSpot's column holds it or not", () => {
    for (const industry of ["airlines/aviation", "industrial automation", "maschinenbau"]) {
      const back = importCsv(exportCsv([{ lead: inIndustry(industry) }], "hubspot"));
      expect(back.ok && back.leads[0].company.industry).toBe(industry);
    }
  });

  it("changes nothing for Pipedrive", () => {
    expect(table(exportCsv([{ lead: inIndustry("industrial automation") }], "pipedrive"))[0]["Organization - Industry"]).toBe("industrial automation");
    expect(EXPORT_HEADERS.pipedrive).not.toContain("Pipefinch industry");
  });
});

describe("the company's LinkedIn page", () => {
  const lead = exampleLead({ company: { ...exampleLead().company, linkedinUrl: "https://linkedin.example.com/company/demo-kestrel" } });

  it("goes into HubSpot's own company property", () => {
    expect(table(exportCsv([{ lead }], "hubspot"))[0]["LinkedIn company page"]).toBe(lead.company.linkedinUrl);
    expect(EXPORT_HEADERS.hubspot).not.toContain("Pipefinch company LinkedIn URL");
  });

  it("is still read from a file written under the earlier column name", () => {
    const back = importCsv("Full Name,Company,Pipefinch company LinkedIn URL\nJane Sample,Kestrel Sample Robotics,linkedin.example.com/company/demo-kestrel\n");
    expect(back.ok && back.leads[0].company.linkedinUrl).toBe(lead.company.linkedinUrl);
  });
});

describe("the person's job title and LinkedIn address in a Pipedrive file (PF-96: their headers changed)", () => {
  const person = { jobTitle: "Head of Sales", linkedinUrl: "https://linkedin.example.com/in/jane-sample" };

  it.each([
    ["written now", "Pipefinch job title", "Pipefinch LinkedIn URL"],
    ["downloaded before PF-96", "Person - Job title", "Person - LinkedIn URL"],
  ])("are read from a file %s", (_when, titleHeader, linkedinHeader) => {
    const back = importCsv(`Person - Name,Organization - Name,${titleHeader},${linkedinHeader}\nJane Sample,Kestrel Sample Robotics,${person.jobTitle},${person.linkedinUrl}\n`);
    expect(back.ok && back.leads[0].person).toMatchObject(person);
    expect(back.ok && back.columns.ignored).toEqual([]);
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
