import { describe, expect, it } from "vitest";
import { ALL_FILTER, DEFAULT_SORT, filterChoices, filterRows, NOT_STATED_FILTER, sortRows, tableRows, toggleSort, type Filters, type SortKey } from "@/lib/results/table";
import { leadId } from "@/lib/results/rows";
import type { Fit, RankedLead } from "@/lib/ranking/rank";
import type { SizeBand } from "@/lib/leads/vocab";

// The leads table: what it shows, in which order. Nothing here ranks: the order "by fit" is the ranking's own. Every record is invented.

function ranked(name: string, fit: Fit, company: string, industry: string | null, size: SizeBand | null, country: string | null): RankedLead {
  return {
    fit,
    metCount: 0,
    reasons: [],
    lead: {
      source: "demo",
      person: { fullName: name, firstName: null, lastName: null, jobTitle: null, role: null, levels: [] },
      company: { name: company, domain: null, sizeRange: size, industry, hqCountry: country },
    },
  };
}

// In the order a ranking gives them: best fit first.
const LIST = [
  ranked("Carla Sample", "high", "Beta Example", "utilities", "201-500", "sweden"),
  ranked("Anna Sample", "high", "Gamma Example", "banking", "11-50", "india"),
  ranked("Doro Sample", "medium", "Alpha Example", "machinery", "10001+", null),
  ranked("Bert Sample", "low", "Delta Example", null, null, "germany"),
];

const names = (rows: ReturnType<typeof tableRows>) => rows.map((r) => r.item.lead.person.fullName.split(" ")[0]);
const sorted = (key: SortKey, direction: "asc" | "desc") => names(sortRows(tableRows(LIST), { key, direction }));
const filtered = (change: Partial<Filters>) => names(filterRows(tableRows(LIST), { ...ALL_FILTER, ...change }));

describe("the rows of the table", () => {
  it("keep each lead's own id and its place in the ranking", () => {
    const rows = tableRows(LIST);
    expect(rows.map((r) => r.id)).toEqual(LIST.map(leadId));
    expect(rows.map((r) => r.position)).toEqual([0, 1, 2, 3]);
  });
});

describe("sorting", () => {
  it("is by fit at first, best first: the ranking's own order", () => {
    expect(DEFAULT_SORT).toEqual({ key: "fit", direction: "asc" });
    expect(sorted("fit", "asc")).toEqual(["Carla", "Anna", "Doro", "Bert"]);
    expect(sorted("fit", "desc")).toEqual(["Bert", "Doro", "Anna", "Carla"]);
  });

  it("goes by name, company, industry and country as shown", () => {
    expect(sorted("name", "asc")).toEqual(["Anna", "Bert", "Carla", "Doro"]);
    expect(sorted("name", "desc")).toEqual(["Doro", "Carla", "Bert", "Anna"]);
    expect(sorted("company", "asc")).toEqual(["Doro", "Carla", "Bert", "Anna"]);
    expect(sorted("industry", "asc")).toEqual(["Anna", "Doro", "Carla", "Bert"]);
    expect(sorted("country", "asc")).toEqual(["Bert", "Anna", "Carla", "Doro"]);
  });

  it("goes by size from small to large, not by the letters", () => {
    expect(sorted("size", "asc")).toEqual(["Anna", "Carla", "Doro", "Bert"]);
    expect(sorted("size", "desc")).toEqual(["Doro", "Carla", "Anna", "Bert"]);
  });

  it("puts what the record does not say last, whichever way", () => {
    expect(sorted("industry", "desc").at(-1)).toBe("Bert");
    expect(sorted("country", "desc").at(-1)).toBe("Doro");
    expect(sorted("size", "desc").at(-1)).toBe("Bert");
  });

  it("keeps the ranking's order between equals", () => {
    const twins = [ranked("Zed Sample", "high", "Same Example", "banking", "11-50", "india"), ranked("Amy Sample", "high", "Same Example", "banking", "11-50", "india")];
    expect(names(sortRows(tableRows(twins), { key: "company", direction: "desc" }))).toEqual(["Zed", "Amy"]);
  });

  it("turns round on a second click of the same column, and starts ascending on another", () => {
    expect(toggleSort(DEFAULT_SORT, "name")).toEqual({ key: "name", direction: "asc" });
    expect(toggleSort({ key: "name", direction: "asc" }, "name")).toEqual({ key: "name", direction: "desc" });
    expect(toggleSort({ key: "name", direction: "desc" }, "name")).toEqual({ key: "name", direction: "asc" });
    expect(toggleSort(DEFAULT_SORT, "fit")).toEqual({ key: "fit", direction: "desc" });
  });

  it("leaves the list it was given as it was", () => {
    const rows = tableRows(LIST);
    sortRows(rows, { key: "name", direction: "desc" });
    expect(names(rows)).toEqual(["Carla", "Anna", "Doro", "Bert"]);
  });
});

describe("filtering", () => {
  it("shows everything with no filter", () => {
    expect(filtered({})).toEqual(["Carla", "Anna", "Doro", "Bert"]);
  });

  it("goes by fit, country and industry, and all of them at once", () => {
    expect(filtered({ fit: "high" })).toEqual(["Carla", "Anna"]);
    expect(filtered({ country: "india" })).toEqual(["Anna"]);
    expect(filtered({ industry: "machinery" })).toEqual(["Doro"]);
    expect(filtered({ fit: "high", country: "sweden", industry: "utilities" })).toEqual(["Carla"]);
    expect(filtered({ fit: "low", country: "sweden" })).toEqual([]);
  });

  it("can ask for the leads whose record does not say", () => {
    expect(filtered({ country: NOT_STATED_FILTER })).toEqual(["Doro"]);
    expect(filtered({ industry: NOT_STATED_FILTER })).toEqual(["Bert"]);
  });

  it("offers the countries and industries the list holds, each once, in the order of their names", () => {
    expect(filterChoices([...LIST, LIST[0]])).toEqual({
      countries: ["germany", "india", "sweden", NOT_STATED_FILTER],
      industries: ["banking", "machinery", "utilities", NOT_STATED_FILTER],
    });
    expect(filterChoices(LIST.slice(0, 2)).countries).toEqual(["india", "sweden"]);
  });
});
