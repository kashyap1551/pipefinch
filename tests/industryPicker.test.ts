import { describe, expect, it } from "vitest";
import { INDUSTRY_GROUPS } from "@/lib/leads/industryGroups";
import { industrySections, moveActive } from "@/lib/leads/industrySearch";
import { INDUSTRIES, type Industry } from "@/lib/leads/vocab";

// The searchable industry picker (PF-6a): our own groups over the provider's 147 names, and the filter.

const grouped = INDUSTRY_GROUPS.flatMap((g) => g.industries);
const names = (query: string, chosen: Industry[] = []) => industrySections(query, chosen).flatMap((s) => s.industries);

describe("our industry groups", () => {
  it("hold all 147 names, each in exactly one group", () => {
    expect(grouped).toHaveLength(147);
    expect(new Set(grouped).size).toBe(147);
    expect([...grouped].sort()).toEqual([...INDUSTRIES].sort());
  });

  it("are about ten, each with its own name and something in it", () => {
    expect(INDUSTRY_GROUPS.length).toBeGreaterThanOrEqual(10);
    expect(INDUSTRY_GROUPS.length).toBeLessThanOrEqual(12);
    expect(new Set(INDUSTRY_GROUPS.map((g) => g.name)).size).toBe(INDUSTRY_GROUPS.length);
    for (const group of INDUSTRY_GROUPS) expect(group.industries.length, group.name).toBeGreaterThan(0);
  });

  it("list the names inside a group in the list's own order", () => {
    for (const group of INDUSTRY_GROUPS) expect(group.industries, group.name).toEqual(INDUSTRIES.filter((i) => group.industries.includes(i)));
  });

  it.each([
    ["hospital & health care", "Health"],
    ["banking", "Finance and insurance"],
    ["machinery", "Industry and manufacturing"],
    ["warehousing", "Transport and logistics"],
    ["restaurants", "Food, drink and hospitality"],
    ["computer software", "Technology and media"],
    ["retail", "Retail and consumer"],
    ["higher education", "Public sector and education"],
    ["management consulting", "Professional services"],
    ["farming", "Energy, farming and materials"],
    ["museums and institutions", "Arts, sport and leisure"],
  ])("put %s under %s", (industry, group) => {
    expect(INDUSTRY_GROUPS.find((g) => (g.industries as readonly string[]).includes(industry))?.name).toBe(group);
  });
});

describe("the picker's list with an empty search box", () => {
  it("is the groups with their names", () => {
    const sections = industrySections("", []);
    expect(sections.map((s) => s.label)).toEqual(INDUSTRY_GROUPS.map((g) => g.name));
    expect(sections.flatMap((s) => s.industries)).toEqual(grouped);
  });

  it("treats spaces alone as empty", () => {
    expect(industrySections("   ", [])).toEqual(industrySections("", []));
  });

  it("leaves out what is chosen, and a group with nothing left", () => {
    expect(names("", ["banking"])).not.toContain("banking");
    const health = INDUSTRY_GROUPS[0];
    expect(industrySections("", [...health.industries]).map((s) => s.label)).not.toContain(health.name);
  });
});

describe("the picker's filter", () => {
  it("gives one flat list, without group names", () => {
    const sections = industrySections("bank", []);
    expect(sections).toEqual([{ label: null, industries: ["banking", "investment banking"] }]);
  });

  it("matches anywhere in the name, whatever the capitals", () => {
    expect(names("CARE")).toEqual(["hospital & health care", "mental health care"]);
    expect(names("  Logist ")).toEqual(["logistics and supply chain"]);
    expect(names("& gas")).toEqual([]);
    expect(names("ceramics & c")).toEqual(["glass, ceramics & concrete"]);
  });

  it("keeps the list's own order", () => {
    const found = names("computer");
    expect(found).toEqual(INDUSTRIES.filter((i) => i.includes("computer")));
    expect(found.length).toBeGreaterThan(3);
  });

  it("leaves out what is chosen", () => {
    expect(names("bank", ["banking"])).toEqual(["investment banking"]);
  });

  it("is empty when nothing matches", () => {
    expect(industrySections("zzz", [])).toEqual([]);
  });
});

describe("moving through the list with the arrow keys", () => {
  it("starts at the first going down and at the last going up", () => {
    expect(moveActive(-1, 1, 3)).toBe(0);
    expect(moveActive(-1, -1, 3)).toBe(2);
  });

  it("goes round at both ends", () => {
    expect(moveActive(0, 1, 3)).toBe(1);
    expect(moveActive(2, 1, 3)).toBe(0);
    expect(moveActive(0, -1, 3)).toBe(2);
  });

  it("points at nothing in an empty list", () => {
    expect(moveActive(-1, 1, 0)).toBe(-1);
    expect(moveActive(4, -1, 0)).toBe(-1);
  });
});
