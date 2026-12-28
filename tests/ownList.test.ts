import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodeCsv, fileKind } from "@/lib/csv/decode";
import { importCsv, readColumns, type Choice } from "@/lib/csv/import";
import type { Icp } from "@/lib/icp/types";
import { rankLeads, type RankedLead } from "@/lib/ranking/rank";
import { exampleIcp } from "./helpers";

// PF-106: a list as people really have it. The three files in fixtures/walks/ are invented, written by a helper that had not seen the
// ranking rules, after an answer sheet (fixtures/walks/ANSWERS.md) that says who is best, worst and cannot be judged.

const file = (name: string) => decodeCsv(new Uint8Array(readFileSync(`fixtures/walks/${name}.csv`)));
const profile = (industries: Icp["industries"], sizeBands: Icp["sizeBands"], hqCountries: Icp["hqCountries"], buyers: Icp["buyers"]) =>
  exampleIcp({ industries, sizeBands, hqCountries, buyers });

/** The file ranked, after the one correction the page offers: "Land" or "Country/Region" is the company's country. */
function ranked(name: string, icp: Icp): RankedLead[] {
  const text = file(name);
  const ask = readColumns(text)!.ask.find((a) => a.field === "hqCountry");
  const result = importCsv(text, ask ? { hqCountry: ask.column } : {});
  if (!result.ok) throw new Error(result.error.kind);
  return rankLeads(result.leads, icp).ranked;
}
const find = (list: RankedLead[], who: string) => {
  const at = list.findIndex((r) => r.lead.person.fullName.includes(who));
  expect(at, who).toBeGreaterThanOrEqual(0);
  return { at, ...list[at] };
};
const missed = (lead: RankedLead) => lead.reasons.filter((r) => r.outcome !== "met").map((r) => r.criterion);

describe("the German trade-fair file (a title above the header, semicolons, German words)", () => {
  const list = () => ranked("p2-trade-fair", profile(["food production", "food & beverages", "cosmetics"], ["51-200", "201-500"], ["germany", "austria", "switzerland"], [{ role: "operations", levels: ["director", "manager"] }]));

  it("finds the column names on row 3 and reads them", () => {
    const columns = readColumns(file("p2-trade-fair"))!;
    expect(columns.headerRow).toBe(3);
    expect(columns.ask.map((a) => [columns.headers[a.column], a.field])).toEqual([["Land", "hqCountry"]]);
  });

  it("puts the answer sheet's best on top, and says why the fifth is not Strong", () => {
    const leads = list();
    for (const who of ["Vossbeck", "Kastenried", "Möhlenkamp", "Strußmann"]) expect(find(leads, who), who).toMatchObject({ fit: "high" });
    for (const who of ["Vossbeck", "Kastenried", "Möhlenkamp", "Strußmann"]) expect(find(leads, who).at, who).toBeLessThan(4);
    // "200-249" falls in two of our size groups, so the size is not counted.
    expect(missed(find(leads, "Amsteiner"))).toEqual(["size"]);
    expect(find(leads, "Amsteiner").fit).toBe("medium");
  });

  it("puts none of the worst above Low and none of the unjudgeable on Strong", () => {
    const leads = list();
    for (const who of ["Prötzel", "Ferranzetti", "Zwickelhuber", "Quastenberg", "Hollowbrook"]) expect(find(leads, who).fit, who).toBe("low");
    for (const who of ["Wiebking", "Aschendorf", "Pichlmoser", "Dornfelder", "Trautwein"]) expect(find(leads, who).fit, who).not.toBe("high");
  });
});

describe("the HubSpot export (2,000 rows)", () => {
  const list = () => ranked("p3-hubspot", profile(["facilities services", "construction", "utilities"], ["11-50", "51-200", "201-500"], ["united kingdom", "ireland"], [{ role: "operations", levels: ["vp", "director", "manager"] }]));

  it("goes in unchanged and puts three of the best on top", () => {
    const leads = list();
    expect(leads.length).toBeGreaterThan(1900);
    for (const who of ["Kettleworth", "Ramanvell", "Brannagh"]) expect(find(leads, who).at, who).toBeLessThan(3);
    // "Service Manager" and "Head of Service" are not read as a department: the words would catch customer service too.
    for (const who of ["O'Harrigan", "Pellingham"]) expect(missed(find(leads, who)), who).toEqual(["role"]);
    for (const who of ["Brockwell", "Zhouvan", "Ashgrovel", "Vauthrin", "Skelpher"]) expect(find(leads, who).fit, who).toBe("low");
  });
});

describe("the German HR list", () => {
  const list = () => ranked("p4-germany", profile(["hospital & health care", "logistics and supply chain"], ["51-200", "201-500", "501-1000"], ["germany"], [{ role: "human_resources", levels: ["director"] }]));

  it("agrees with the answer sheet", () => {
    const leads = list();
    for (const who of ["Reuschenbach", "Ellerkamp", "Falkenrath", "Grothues", "Kocabalkan"]) expect(find(leads, who).fit, who).toBe("high");
    for (const who of ["Pfeffinger", "Morcombe", "Käselau", "Brusatti", "Windischhaber"]) expect(find(leads, who).fit, who).toBe("low");
    for (const who of ["Lohmüller", "Ockenfels", "Wernsdorfer", "Aslankaya", "Deppermann"]) expect(find(leads, who).fit, who).not.toBe("high");
  });

  it("does not take a bare Land column for the company's country until the person says so", () => {
    const result = importCsv(file("p4-germany"));
    expect(result.ok && result.leads.every((l) => l.company.hqCountry === null)).toBe(true);
    expect(result.ok && result.columns.ignored).toContain("Land");
  });
});

describe("files as they really are", () => {
  const read = (text: string, choice: Choice = {}) => {
    const result = importCsv(text, choice);
    if (!result.ok) throw new Error(result.error.kind);
    return result;
  };
  const bytes = (...parts: (number[] | string)[]) => new Uint8Array(parts.flatMap((p) => (typeof p === "string" ? [...Buffer.from(p, "utf16le")] : p)));

  it("reads Excel's Unicode text: UTF-16 with tabs", () => {
    const text = decodeCsv(bytes([0xff, 0xfe], "Vorname\tNachname\tFirma\r\nJürgen\tBeispiel\tBäckerei Muster\r\n"));
    expect(read(text).leads[0]).toMatchObject({ person: { fullName: "Jürgen Beispiel" }, company: { name: "Bäckerei Muster" } });
  });

  it("reads German column names, with Name beside Vorname as the last name", () => {
    const [lead] = read("Vorname;Name;Funktion;Firmenname;Anzahl Mitarbeiter;Branche;E-Mail-Adresse\nErika;Beispiel;Werksleiterin;Birke Sample GmbH;ca. 180;Lebensmittel;erika.beispiel@example.org\n").leads;
    expect(lead.person).toMatchObject({ fullName: "Erika Beispiel", firstName: "Erika", lastName: "Beispiel", jobTitle: "Werksleiterin" });
    expect(lead.company).toMatchObject({ sizeRange: "51-200", industry: "food production" });
    expect(lead.email?.address).toBe("erika.beispiel@example.org");
  });

  it.each([
    ["ca. 180", "51-200"],
    ["rund 1.200", "1001-5000"],
    ["250 bis 500", "201-500"],
    ["300-450 Mitarbeiter", "201-500"],
    ["200-249", null],
    ["über 1.000", null],
  ])("reads a size written as %s", (written, band) => {
    expect(read(`Full Name,Company,Employees\nJane Sample,Kestrel Sample Robotics,${written}\n`).leads[0].company.sizeRange).toBe(band);
  });

  it("says which words were read as another and which were not read", () => {
    const result = read("Full Name;Company;Industry;Company Country;Employees\nJane Sample;A Sample;Logistik;Deutschland;200-249\nMax Muster;B Sample;Logistik;DE;80\nErika Beispiel;C Sample;Metallbau;Narnia;80\n");
    expect(result.readAs).toContainEqual({ field: "industry", from: "Logistik", to: "logistics and supply chain", count: 2 });
    expect(result.readAs).toContainEqual({ field: "hqCountry", from: "DE", to: "germany", count: 1 });
    expect(result.notRead).toEqual(
      expect.arrayContaining([
        { field: "industry", from: "Metallbau", count: 1 },
        { field: "size", from: "200-249", count: 1 },
        { field: "hqCountry", from: "Narnia", count: 1 },
      ]),
    );
  });

  it("points out the same person twice and keeps both rows", () => {
    const result = read("Full Name,Company,Email\nJane Sample,Kestrel Sample,jane.sample@example.com\nMax Muster,Kestrel Sample,\nJane Sample,Kestrel Sample,Jane.Sample@example.com\n");
    expect(result.leads).toHaveLength(3);
    expect(result.repeats).toEqual([[2, 4]]);
  });

  it("reads a column the way the person says, or not at all", () => {
    const text = "Kontakt;Kunde;Staat\nJane Sample;Kestrel Sample;Austria\n";
    expect(importCsv(text).ok).toBe(false);
    const [lead] = read(text, { fullName: 0, companyName: 1, hqCountry: 2 }).leads;
    expect(lead).toMatchObject({ person: { fullName: "Jane Sample" }, company: { name: "Kestrel Sample", hqCountry: "austria" } });
    expect(read("Full Name,Company,Title\nJane Sample,Kestrel Sample,Head of Sales\n", { jobTitle: null }).leads[0].person.jobTitle).toBeNull();
  });

  it("takes a cell that begins with = as text", () => {
    expect(read('Full Name,Company\n"=HYPERLINK(""https://example.com"")",Kestrel Sample\n').leads[0].person.fullName).toBe('=HYPERLINK("https://example.com")');
  });
});

describe("what was chosen", () => {
  it.each([
    ["excel", [0x50, 0x4b, 0x03, 0x04, 0x14]],
    ["excel", [0xd0, 0xcf, 0x11, 0xe0]],
    ["other", [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]],
    ["other", [...Buffer.from("%PDF-1.7\n")]],
    ["text", [...Buffer.from("Full Name,Company\n")]],
    ["text", [0xff, 0xfe, 0x41, 0]],
  ])("is %s", (kind, start) => {
    expect(fileKind(new Uint8Array(start))).toBe(kind);
  });
});
