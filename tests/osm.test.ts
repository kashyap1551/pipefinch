import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INDUSTRIES } from "@/lib/leads/vocab";
import { barResult, cityStats, mergeByName, pickSamples, type CityStats } from "@/lib/osm/day0";
import { BAR_GROUPS, INDUSTRY_TAGS, industriesWithoutTag } from "@/lib/osm/industryTags";
import { DAY0_CITIES, cityQuery, parseCityAnswer, type OsmEntry } from "@/lib/osm/overpass";

// Everything here is invented: no request is made, and the fixture only has the shape of an Overpass answer.
const answer = () => JSON.parse(readFileSync("fixtures/osm/overpass-city.json", "utf8")) as Record<string, unknown>;

const entry = (id: number, name: string, tags: string[], website?: string, hasContactWebsite = false): OsmEntry => ({
  type: "node",
  id,
  name,
  tags,
  ...(website ? { website } : {}),
  hasContactWebsite,
});

describe("the industry table", () => {
  it("has a line for every industry of Pipefinch's list and no other", () => {
    expect(Object.keys(INDUSTRY_TAGS).sort()).toEqual([...INDUSTRIES].sort());
  });

  it("uses only the three keys the query asks for", () => {
    for (const tag of [...Object.values(INDUSTRY_TAGS), ...BAR_GROUPS.map((g) => g.tags)].flat()) expect(tag).toMatch(/^(office|industrial|craft)=[a-z_]+$/);
  });

  it("marks the industries that have no fitting tag", () => {
    expect(industriesWithoutTag()).toContain("restaurants");
    expect(industriesWithoutTag()).not.toContain("insurance");
  });

  it("holds the three groups of the pass bar", () => {
    expect(BAR_GROUPS.map((g) => g.name)).toEqual(["transport and logistics", "software and IT", "manufacturing"]);
    for (const group of BAR_GROUPS) expect(group.tags.length, group.name).toBeGreaterThan(0);
  });
});

describe("the city query", () => {
  it("asks for the four cities of the first-day test, Berlin as a state", () => {
    expect(DAY0_CITIES.map((c) => [c.name, c.adminLevel])).toEqual([["Mannheim", "6"], ["Frankfurt am Main", "6"], ["Berlin", "4"], ["Worms", "6"]]);
  });

  it("asks for named features of the three keys inside the city's boundary, tags only", () => {
    const query = cityQuery({ name: "Sampletown", adminLevel: "6" });
    expect(query).toContain("[out:json]");
    expect(query).toContain('rel["boundary"="administrative"]["admin_level"="6"]["name"="Sampletown"];');
    expect(query).toContain("map_to_area->.city;");
    for (const key of ["office", "industrial", "craft"]) expect(query).toContain(`nwr["${key}"]["name"](area.city);`);
    expect(query.trim().endsWith("out tags;")).toBe(true);
  });
});

describe("reading an answer", () => {
  const { entries, dataAsOf } = parseCityAnswer(answer(), "Sampletown");

  it("says how old the data is", () => {
    expect(dataAsOf).toBe("2026-01-02T03:04:05Z");
  });

  it("keeps named businesses only: no boundary, no vacant office, no nameless feature", () => {
    expect(entries.map((e) => e.id)).toEqual([900000101, 900000102, 900000103, 900000104, 900000106]);
  });

  it("never keeps a phone number, an email address or a contact field", () => {
    const kept = JSON.stringify(entries);
    for (const forbidden of ["0000000", "jane.sample", "recruiter", "phone", "email", "contact:", "mailto", "software.example.net", "opening_hours"]) {
      expect(kept, forbidden).not.toContain(forbidden);
    }
  });

  it("keeps the website tag, and only says yes or no about a contact website", () => {
    expect(entries[0]).toEqual({ type: "node", id: 900000101, name: "Sample Freight GmbH", tags: ["office=logistics"], website: "https://freight.example.com", hasContactWebsite: false });
    expect(entries[2]).toEqual({ type: "node", id: 900000103, name: "Example Software AG", tags: ["office=it"], hasContactWebsite: true });
  });

  it("splits a tag with several values", () => {
    expect(entries[3].tags).toEqual(["craft=metal_construction", "craft=toolmaker"]);
  });

  it("refuses an answer without exactly the one boundary asked for", () => {
    expect(() => parseCityAnswer(answer(), "Elsewhere")).toThrow(/boundar/);
    const none = { ...answer(), elements: [] };
    expect(() => parseCityAnswer(none, "Sampletown")).toThrow(/boundar/);
  });

  it("refuses an answer that carries a remark, or none of the expected shape", () => {
    expect(() => parseCityAnswer({ ...answer(), remark: "invented: ran out of time" }, "Sampletown")).toThrow(/remark/);
    expect(() => parseCityAnswer({ hello: 1 }, "Sampletown")).toThrow();
  });
});

describe("counting", () => {
  it("counts a name once per city, with all its tags and any website", () => {
    const merged = mergeByName(parseCityAnswer(answer(), "Sampletown").entries);
    expect(merged.map((e) => e.name)).toEqual(["Sample Freight GmbH", "Example Software AG", "Invented Metal Works", "Plain Office"]);
    expect(merged[0].tags).toEqual(["office=logistics", "industrial=warehouse"]);
    expect(merged[0].website).toBe("https://freight.example.com");
  });

  it("counts per industry and per pass-bar group, with websites", () => {
    const stats = cityStats("Sampletown", parseCityAnswer(answer(), "Sampletown").entries);
    expect(stats.total).toEqual({ count: 4, withWebsite: 2, withAnyWebsite: 3 });
    expect(stats.industries["logistics and supply chain"]).toEqual({ count: 1, withWebsite: 1, withAnyWebsite: 1 });
    expect(stats.industries.warehousing).toEqual({ count: 1, withWebsite: 1, withAnyWebsite: 1 });
    expect(stats.groups["transport and logistics"]).toEqual({ count: 1, withWebsite: 1, withAnyWebsite: 1 });
    expect(stats.groups["software and IT"]).toEqual({ count: 1, withWebsite: 0, withAnyWebsite: 1 });
    expect(stats.groups.manufacturing).toEqual({ count: 1, withWebsite: 1, withAnyWebsite: 1 });
    expect(stats.withoutIndustry).toBe(1);
    expect(stats.unmapped).toEqual([["office=yes", 1]]);
  });
});

describe("the pass bar", () => {
  const city = (name: string, count: number, withWebsite: number, withAnyWebsite = withWebsite): CityStats => {
    const group = { count, withWebsite, withAnyWebsite };
    return { ...cityStats(name, []), groups: { "transport and logistics": group, "software and IT": group, manufacturing: group } };
  };
  const good = (name: string) => city(name, 10, 4);

  it("is met when three of the four cities hold all three groups with ten names and 40% websites", () => {
    expect(barResult([good("a"), good("b"), good("c"), city("d", 0, 0)])).toMatchObject({ met: true, passing: ["a", "b", "c"] });
  });

  it("is not met with only two such cities", () => {
    expect(barResult([good("a"), good("b"), city("c", 9, 9), city("d", 100, 39)])).toMatchObject({ met: false, passing: ["a", "b"] });
  });

  it("needs all three groups in the same city", () => {
    const weak = good("c");
    weak.groups = { ...weak.groups, "software and IT": { count: 9, withWebsite: 9, withAnyWebsite: 9 } };
    expect(barResult([good("a"), good("b"), weak, city("d", 0, 0)]).met).toBe(false);
  });

  it("counts the website tag only, not a contact website", () => {
    expect(barResult([city("a", 10, 3, 10), city("b", 10, 3, 10), city("c", 10, 3, 10)]).met).toBe(false);
  });
});

describe("sample names", () => {
  const entries = [
    entry(1, "Jane Sample", ["office=it"]),
    entry(2, "Alpha Sample GmbH", ["office=it"]),
    entry(3, "Beta Sample AG", ["office=it"]),
    entry(4, "Gamma Sample e.K.", ["office=it"]),
    entry(5, "Delta Sample GmbH & Co. KG", ["office=it"]),
    entry(6, "Epsilon Sample GmbH", ["office=lawyer"]),
  ];

  it("takes only names with a company's legal form, from the group asked for, and leaves out names held back", () => {
    const names = pickSamples(entries, ["office=it"], { heldBack: ["Beta Sample AG"], limit: 10 });
    expect([...names].sort()).toEqual(["Alpha Sample GmbH", "Delta Sample GmbH & Co. KG"]);
  });

  it("picks the same names every time, in an order that does not follow the alphabet or the input", () => {
    const first = pickSamples(entries, ["office=it"], { limit: 2 });
    expect(pickSamples([...entries].reverse(), ["office=it"], { limit: 2 })).toEqual(first);
    expect(first).toHaveLength(2);
  });
});
