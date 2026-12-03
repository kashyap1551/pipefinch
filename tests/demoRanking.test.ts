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

  it("shows every kind of fit and one lead left out", () => {
    expect(withFit("high")).toEqual(["David Muster", "Elif Probe", "Greta Musterfrau", "Hannes Sample", "Katrin Mustermann", "Luca Probst"]);
    expect(withFit("medium")).toEqual(["Jonas Testmann", "Noah Exemple"]);
    expect(withFit("low")).toHaveLength(11);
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
