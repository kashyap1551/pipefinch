import { describe, expect, it } from "vitest";
import { plainReason } from "@/app/results/plainReason";
import { ALL_EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { DEMO_ICP } from "@/lib/demo/icp";
import { rankLeads, type Reason } from "@/lib/ranking/rank";

// "Why this fit": each reason in plain words first. The field of the record it rests on is shown under it (app/LeadCard.tsx).

const reason = (change: Partial<Reason>): Reason => ({ criterion: "industry", outcome: "met", fieldPath: "company.industry", value: "logistics and supply chain", ...change });

describe("a reason in plain words", () => {
  it("says what matches", () => {
    expect(plainReason(reason({}))).toBe("Industry matches: logistics and supply chain");
    expect(plainReason(reason({ criterion: "size", fieldPath: "company.sizeRange", value: "1001-5000" }))).toBe("Company size matches: 1,001–5,000 people");
    expect(plainReason(reason({ criterion: "hqCountry", fieldPath: "company.hqCountry", value: "united kingdom" }))).toBe("Company HQ country matches: United Kingdom");
    expect(plainReason(reason({ criterion: "role", fieldPath: "person.role", value: "human_resources" }))).toBe("Buyer role matches: human resources");
    expect(plainReason(reason({ criterion: "level", fieldPath: "person.levels", value: ["owner", "cxo"] }))).toBe("Buyer level matches: owner, cxo");
  });

  it("says what does not match", () => {
    expect(plainReason(reason({ outcome: "not met", value: "retail" }))).toBe("Industry does not match: retail");
  });

  it("says when the record does not say, and never calls that a match", () => {
    expect(plainReason(reason({ criterion: "level", outcome: "no evidence", fieldPath: "person.levels", value: [] }))).toBe("Buyer level: the record does not say");
    expect(plainReason(reason({ outcome: "no evidence", value: null }))).toBe("Industry: the record does not say");
  });

  it("says when what the record says cannot be judged", () => {
    expect(plainReason(reason({ outcome: "no evidence", value: "invented industry" }))).toBe("Industry: cannot be judged from “invented industry”");
  });

  it("says that a point was read from the job title, and shows the title as written", () => {
    expect(plainReason(reason({ criterion: "role", fieldPath: "person.jobTitle", value: "Head_of Operations", inferred: true }))).toBe("Buyer role matches: Head_of Operations (from job title)");
  });

  it("says that any industry is accepted", () => {
    expect(plainReason(reason({ anyIndustry: true, value: "banking" }))).toBe("Any industry is accepted: banking");
    expect(plainReason(reason({ anyIndustry: true, value: null }))).toBe("Any industry is accepted");
  });

  it("says that any role is accepted at this level", () => {
    expect(plainReason(reason({ criterion: "role", fieldPath: "person.levels", value: ["owner"], anyRole: true }))).toBe("Any role is accepted at this level: owner");
  });

  it("is a sentence of its own for every reason of every demo lead", () => {
    for (const { reasons } of rankLeads(ALL_EXAMPLE_LEADS, DEMO_ICP).ranked) {
      for (const each of reasons) expect(plainReason(each)).toMatch(/^[A-Z][^{}]+$/);
    }
  });
});
