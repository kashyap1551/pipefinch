import { describe, expect, it } from "vitest";
import { DEMO_ICP } from "@/lib/demo/icp";
import { DEMO_LEADS } from "@/lib/demo/leads";
import { icpSchema } from "@/lib/icp/types";
import { shownValue } from "@/lib/ranking/display";
import { rankLeads } from "@/lib/ranking/rank";

// What the home page shows: the invented leads against one fixed, invented profile.

describe("the example profile of the demo", () => {
  const { ranked, excluded } = rankLeads(DEMO_LEADS, DEMO_ICP);
  const withFit = (fit: string) => ranked.filter((r) => r.fit === fit).map((r) => r.lead.person.fullName);

  it("is a confirmed profile", () => {
    expect(icpSchema.parse(DEMO_ICP)).toEqual(DEMO_ICP);
  });

  it("ranks the Sales Development Representative low: the right department, but a level nobody asked for", () => {
    const jonas = ranked.find((r) => r.lead.person.fullName === "Jonas Testmann")!;
    expect(jonas.reasons.filter((r) => r.outcome !== "met").map((r) => [r.criterion, r.outcome])).toEqual([["level", "not met"]]);
    expect(jonas.fit).toBe("low");
  });

  it("shows one lead whose role is read from the title and whose level is unknown", () => {
    const noah = ranked.find((r) => r.lead.person.fullName === "Noah Exemple")!;
    expect(noah.reasons.find((r) => r.criterion === "role")).toMatchObject({ outcome: "met", inferred: true });
    expect(noah.reasons.find((r) => r.criterion === "level")).toMatchObject({ outcome: "no evidence", fieldPath: "person.levels" });
    expect(noah.fit).toBe("medium");
  });

  it("shows every kind of fit and one lead left out", () => {
    // PF-35: Hannes (started 2026-10, new in the role against the fixed day) now leads the High rows; the rest keep their order.
    expect(withFit("high")).toEqual(["Hannes Sample", "David Muster", "Elif Probe", "Greta Musterfrau", "Katrin Mustermann", "Luca Probst"]);
    expect(withFit("medium")).toEqual(["Noah Exemple"]);
    expect(withFit("low")).toHaveLength(12);
    expect(withFit("low")).toContain("Tilda Example");
    expect(excluded.map((e) => [e.lead.person.fullName, e.field, e.matched])).toEqual([["Ben Sample", "person.jobTitle", "freelance"]]);
  });
});

describe("showing a reason's value", () => {
  it("writes sizes and countries for people, and everything else as the record has it", () => {
    expect(shownValue("company.sizeRange", "1001-5000")).toBe("1,001–5,000 people");
    expect(shownValue("company.hqCountry", "united kingdom")).toBe("United Kingdom");
    expect(shownValue("person.levels", ["owner", "cxo"])).toBe("owner, cxo");
    expect(shownValue("person.role", "human_resources")).toBe("human_resources");
    expect(shownValue("person.jobTitle", "Werkstudentin Marketing")).toBe("Werkstudentin Marketing");
  });

  it("says when the record states nothing", () => {
    expect(shownValue("company.sizeRange", null)).toBe("Not stated");
    expect(shownValue("person.levels", [])).toBe("Not stated");
  });
});
