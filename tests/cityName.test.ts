import { describe, expect, it } from "vitest";
import { EXPORT_TARGETS, exportCsv } from "@/lib/csv/export";
import { importCsv } from "@/lib/csv/import";
import { parseCsv } from "@/lib/csv/parse";
import { ALL_EXAMPLE_LEADS, EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { cityName } from "@/lib/leads/display";
import { exampleLead } from "./helpers";

// People Data Labs gives a city in small letters and the record keeps it so; only the downloaded file writes it with capitals.

const CITY = "Pipefinch company HQ city";

const cities = (text: string) => {
  const [header, ...rows] = parseCsv(text).records.map((r) => r.cells);
  return rows.map((row) => row[header.indexOf(CITY)]);
};

describe("a city as a downloaded file writes it", () => {
  it.each([
    ["columbus", "Columbus"],
    ["new york", "New York"],
    ["frankfurt am main", "Frankfurt am Main"],
    ["münchen", "München"],
    ["umeå", "Umeå"],
    ["östersund", "Östersund"],
  ])("writes %j as %j", (record, file) => {
    expect(cityName(record)).toBe(file);
  });

  it.each([
    ["rothenburg ob der tauber", "Rothenburg ob der Tauber"],
    ["neustadt an der weinstraße", "Neustadt an der Weinstraße"],
    ["weil am rhein", "Weil am Rhein"],
    ["freiburg im breisgau", "Freiburg im Breisgau"],
    ["newcastle upon tyne", "Newcastle upon Tyne"],
    ["southend on sea", "Southend on Sea"],
    ["santiago de compostela", "Santiago de Compostela"],
    ["castellón de la plana", "Castellón de la Plana"],
    ["palma del río", "Palma del Río"],
    ["villeneuve le roi", "Villeneuve le Roi"],
    ["reggio di calabria", "Reggio di Calabria"],
    ["alphen van de example", "Alphen van de Example"],
    ["x die y das z von w", "X die Y das Z von W"],
  ])("keeps a joining word small: %j", (record, file) => {
    expect(cityName(record)).toBe(file);
  });

  it.each([
    ["la paz", "La Paz"],
    ["le mans", "Le Mans"],
    ["den haag", "Den Haag"],
    ["van", "Van"],
    ["de bilt", "De Bilt"],
  ])("starts the name with a capital, joining word or not: %j", (record, file) => {
    expect(cityName(record)).toBe(file);
  });

  it("takes a joining word only as a whole word", () => {
    expect(cityName("bad aibling an der mangfall")).toBe("Bad Aibling an der Mangfall");
    expect(cityName("port amelia")).toBe("Port Amelia");
  });

  it.each([
    ["castrop-rauxel", "Castrop-Rauxel"],
    ["stratford-upon-avon", "Stratford-upon-Avon"],
    ["halle (saale)", "Halle (Saale)"],
    ["biel/bienne", "Biel/Bienne"],
    ["king's lynn", "King's Lynn"],
  ])("starts a new word after a hyphen, a bracket or a slash, not after an apostrophe: %j", (record, file) => {
    expect(cityName(record)).toBe(file);
  });

  it.each(["Columbus", "McAllen", "Frankfurt Am Main", "san José", "NEW YORK", "Ōsaka", "'s-Hertogenbosch"])("leaves %j as the record writes it, since it has capitals", (record) => {
    expect(cityName(record)).toBe(record);
  });

  it("leaves an empty city empty", () => {
    expect(cityName("")).toBe("");
  });
});

describe.each(EXPORT_TARGETS)("the city column of a %s file", (target) => {
  const at = (hqCity?: string) => exampleLead({ company: { ...exampleLead().company, ...(hqCity === undefined ? {} : { hqCity }) } });

  it("writes capitals, and does not change the record", () => {
    const lead = at("frankfurt am main");
    expect(cities(exportCsv([{ lead }], target))).toEqual(["Frankfurt am Main"]);
    expect(lead.company.hqCity).toBe("frankfurt am main");
  });

  it("stays empty when the record names no city", () => {
    expect(cities(exportCsv([{ lead: at() }], target))).toEqual([""]);
  });

  it("writes the cities of the US demo leads with capitals", () => {
    expect(cities(exportCsv(EXAMPLE_LEADS.US.map((lead) => ({ lead })), target))).toEqual([
      "Columbus",
      "Memphis",
      "Dallas",
      "Winnipeg",
      "Columbus",
      "Memphis",
      "Columbus",
      "Austin",
    ]);
  });

  it("writes every city of all the demo leads with capitals", () => {
    const written = new Set(cities(exportCsv(ALL_EXAMPLE_LEADS.map((lead) => ({ lead })), target)));
    expect([...written].sort()).toEqual(
      [
        "Austin", "Bengaluru", "Bergen", "Bologna", "Bristol", "Columbus", "Cork", "Dallas", "Gothenburg", "Hyderabad", "Linz", "Mainz",
        "Malmö", "Manchester", "Memphis", "Mumbai", "Pune", "Rennes", "Singapore", "Stuttgart", "Turku", "Ulm", "Umeå", "Winnipeg", "York",
      ].sort(),
    );
  });

  it("gives the same leads back from import, the city as the file wrote it, and the same file when downloaded again", () => {
    const text = exportCsv(ALL_EXAMPLE_LEADS.map((lead) => ({ lead })), target);
    const back = importCsv(text);
    if (!back.ok) throw new Error(back.error.kind);
    expect(back.skipped).toEqual([]);
    // Letter case is the only difference in a city, and the demo leads write theirs in small letters.
    expect(back.leads.map((l) => l.company.hqCity?.toLowerCase())).toEqual(ALL_EXAMPLE_LEADS.map((l) => l.company.hqCity));
    expect(back.leads.map((l) => l.company.hqCity)).toEqual(cities(text));
    expect(exportCsv(back.leads.map((lead) => ({ lead })), target)).toBe(text);
  });
});
