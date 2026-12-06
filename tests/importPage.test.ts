import { describe, expect, it } from "vitest";
import { importCsv } from "@/lib/csv/import";
import { SAMPLE_FILE_NAME, sampleCsv } from "@/lib/csv/sample";
import { profileOf } from "@/lib/eval/rankingSet";
import { cityName, countryName, factShown } from "@/lib/leads/display";
import { COUNTRIES } from "@/lib/leads/vocab";
import { rankLeads } from "@/lib/ranking/rank";
import { DEMO_DAY } from "@/lib/ranking/rank";
import { emptyWorkspace, IMPORT_NAME_PREFIX, importSlot, profileIdOf, realProfiles, saveRanking } from "@/lib/workspace/store";
import { addToBoard, boardRows } from "@/lib/workspace/board";

// The import page and the polish of PF-35. Every person here is invented.

describe("the sample file", () => {
  const read = importCsv(sampleCsv());

  it("is a CSV that Pipefinch reads whole: five rows, nothing skipped, no column left out", () => {
    expect(SAMPLE_FILE_NAME).toBe("pipefinch-sample.csv");
    if (!read.ok) throw new Error("the sample should be read");
    expect(read.leads).toHaveLength(5);
    expect(read.skipped).toEqual([]);
    expect(read.columns.ignored).toEqual([]);
  });

  it("uses Apollo-style headers", () => {
    expect(sampleCsv().split("\r\n")[0]).toBe("First Name,Last Name,Title,Company,Website,# Employees,Industry,Company Country");
  });

  it("holds only invented people on reserved example domains", () => {
    if (!read.ok) throw new Error("the sample should be read");
    for (const lead of read.leads) {
      expect(lead.company.domain).toMatch(/(^|\.)example\.(com|org|net)$/);
      expect(lead.source).toBe("csv");
      expect(lead.email).toBeUndefined();
    }
  });

  it("is ranked against the United Kingdom example as three High, one Medium and one Low", () => {
    if (!read.ok) throw new Error("the sample should be read");
    const { ranked } = rankLeads(read.leads, profileOf("UK"), { now: new Date(`${DEMO_DAY}T12:00:00Z`) });
    expect(ranked.map((r) => [r.lead.person.fullName, r.fit])).toEqual([
      ["Alex Demo", "high"],
      ["Jamie Sample", "high"],
      ["Sam Example", "high"],
      ["Robin Test", "medium"],
      ["Kim Sample", "low"],
    ]);
  });
});

describe("an imported file's own list", () => {
  const icp = profileOf("UK");
  const description = "We sell invented cold-room sensors.";
  const read = importCsv(sampleCsv());
  if (!read.ok) throw new Error("the sample should be read");
  const imported = rankLeads(read.leads, icp);
  const now = new Date("2026-12-06T08:00:00Z");
  const searched = rankLeads(read.leads.slice(0, 2), icp);

  it("is named 'Imported: {file name}' and has an entry of its own", () => {
    const slot = importSlot(icp, description, "customers.csv");
    expect(slot.name).toBe(`${IMPORT_NAME_PREFIX}customers.csv`);
    expect(IMPORT_NAME_PREFIX).toBe("Imported: ");
    expect(slot.id).not.toBe(profileIdOf(icp, description));
    expect(importSlot(icp, description, "customers.csv")).toEqual(slot);
    expect(importSlot(icp, description, "other.csv").id).not.toBe(slot.id);
    expect(importSlot(icp, "Another business.", "customers.csv").id).not.toBe(slot.id);
  });

  it("never replaces the list a search of the same profile saved", () => {
    const withSearch = saveRanking(emptyWorkspace(), { icp, description, source: "demo", ...searched }, now);
    const slot = importSlot(icp, description, "customers.csv");
    const both = saveRanking(withSearch, { icp, description, source: "import", ...imported, slot }, now);
    const id = profileIdOf(icp, description);
    expect(both.lists[id].ranked).toEqual(searched.ranked);
    expect(both.lists[id].source).toBe("demo");
    expect(both.lists[slot.id].ranked).toHaveLength(5);
    expect(both.lists[slot.id].source).toBe("import");
    expect(both.profiles.map((p) => p.name)).toContain(slot.name);
  });

  it("is replaced by a later import of the same file name, and kept beside one of another", () => {
    const first = importSlot(icp, description, "a.csv");
    const second = importSlot(icp, description, "b.csv");
    let ws = saveRanking(emptyWorkspace(), { icp, description, source: "import", ...imported, slot: first }, now);
    ws = saveRanking(ws, { icp, description, source: "import", ...rankLeads(read.leads.slice(0, 2), icp), slot: first }, now);
    ws = saveRanking(ws, { icp, description, source: "import", ...imported, slot: second }, now);
    expect(ws.lists[first.id].ranked).toHaveLength(2);
    expect(ws.lists[second.id].ranked).toHaveLength(5);
  });

  it("keeps its ranking notes, and its leads are put on the board only when added", () => {
    const slot = importSlot(icp, description, "customers.csv");
    const ws = saveRanking(emptyWorkspace(), { icp, description, source: "import", ...imported, slot }, now);
    expect(boardRows(ws)).toEqual([]);
    expect(ws.lists[slot.id].ranked.some((r) => r.notes?.some((n) => n.kind === "sameFamily"))).toBe(true);
    expect(boardRows(addToBoard(ws, [imported.ranked[0].lead])).map((r) => r.key)).toEqual([`${imported.ranked[0].lead.person.fullName}|${imported.ranked[0].lead.company.name}`]);
  });

  it("is left out of the saved profiles that 'Use a saved profile' offers", () => {
    const slot = importSlot(icp, description, "customers.csv");
    const ws = saveRanking(saveRanking(emptyWorkspace(), { icp, description, source: "demo", ...searched }, now), { icp, description, source: "import", ...imported, slot }, now);
    expect(ws.profiles).toHaveLength(2);
    expect(realProfiles(ws).map((p) => p.id)).toEqual([profileIdOf(icp, description)]);
  });

  it("cuts a long file name so that the name still fits", () => {
    expect(importSlot(icp, description, `${"x".repeat(200)}.csv`).name.length).toBeLessThanOrEqual(80);
  });
});

describe("country names", () => {
  it.each([
    ["côte d'ivoire", "Côte d'Ivoire"],
    ["u.s. virgin islands", "U.S. Virgin Islands"],
    ["isle of man", "Isle of Man"],
    ["cocos (keeling) islands", "Cocos (Keeling) Islands"],
    ["bosnia and herzegovina", "Bosnia and Herzegovina"],
    ["trinidad and tobago", "Trinidad and Tobago"],
    ["democratic republic of the congo", "Democratic Republic of the Congo"],
    ["saint vincent and the grenadines", "Saint Vincent and the Grenadines"],
    ["são tomé and príncipe", "São Tomé and Príncipe"],
    ["heard island and mcdonald islands", "Heard Island and McDonald Islands"],
    ["the gambia", "The Gambia"],
    ["timor-leste", "Timor-Leste"],
    ["guinea-bissau", "Guinea-Bissau"],
    ["united kingdom", "United Kingdom"],
    ["åland islands", "Åland Islands"],
    ["curaçao", "Curaçao"],
  ])("writes %s as %s", (country, written) => {
    expect(countryName(country)).toBe(written);
  });

  it("writes every country of our list with a capital at its start, and no small 'and', 'of' or 'the' at the start or in capitals", () => {
    for (const country of COUNTRIES) {
      const written = countryName(country);
      expect(written.charAt(0), country).toBe(written.charAt(0).toUpperCase());
      expect(written, country).not.toMatch(/ (And|Of|The) /);
      expect(written.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""), country).toBe(country.replace(/[^\p{L}\p{N}]/gu, ""));
    }
  });

  it("still writes what is not on our list, and a missing country", () => {
    expect(countryName("narnia")).toBe("Narnia");
    expect(countryName(null)).toBe("Not stated");
  });
});

describe("facts shown beside a draft", () => {
  it("write a country and a city in the way they are written, and leave every other value as it is", () => {
    expect(factShown("company.hqCountry", "united kingdom")).toBe("United Kingdom");
    expect(factShown("company.hqCity", "stuttgart")).toBe("Stuttgart");
    expect(factShown("company.hqCity", "Stuttgart")).toBe("Stuttgart");
    expect(factShown("person.jobTitle", "Head of operations")).toBe("Head of operations");
    expect(cityName("sheffield")).toBe("Sheffield");
  });
});
