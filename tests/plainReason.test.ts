import { describe, expect, it } from "vitest";
import { plainReason, whySummary } from "@/app/results/plainReason";
import { ALL_EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { DEMO_ICP } from "@/lib/demo/icp";
import { rankLeads, type Reason } from "@/lib/ranking/rank";

// "Why this fit": each reason in plain words first. The field of the record it rests on is shown under it (app/LeadCard.tsx).

const reason = (change: Partial<Reason>): Reason => ({ criterion: "industry", outcome: "met", fieldPath: "company.industry", value: "logistics and supply chain", ...change });

describe("a reason in plain words", () => {
  it("says what matches", () => {
    expect(plainReason(reason({}))).toBe("Industry matches: Logistics and supply chain");
    expect(plainReason(reason({ criterion: "size", fieldPath: "company.sizeRange", value: "1001-5000" }))).toBe("Company size matches: 1,001–5,000 people");
    expect(plainReason(reason({ criterion: "hqCountry", fieldPath: "company.hqCountry", value: "united kingdom" }))).toBe("Company HQ country matches: United Kingdom");
    expect(plainReason(reason({ criterion: "role", fieldPath: "person.role", value: "human_resources" }))).toBe("Buyer role matches: Human resources");
    expect(plainReason(reason({ criterion: "level", fieldPath: "person.levels", value: ["owner", "cxo"] }))).toBe("Buyer level matches: Owner, C-level");
  });

  it("says what does not match", () => {
    expect(plainReason(reason({ outcome: "not met", value: "retail" }))).toBe("Industry does not match: Retail");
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
    expect(plainReason(reason({ anyIndustry: true, value: "banking" }))).toBe("Any industry is accepted: Banking");
    expect(plainReason(reason({ anyIndustry: true, value: null }))).toBe("Any industry is accepted");
  });

  it("says that any role is accepted at this level", () => {
    expect(plainReason(reason({ criterion: "role", fieldPath: "person.levels", value: ["owner"], anyRole: true }))).toBe("Any role is accepted at this level: Owner");
  });

  it("is a sentence of its own for every reason of every demo lead", () => {
    for (const { reasons } of rankLeads(ALL_EXAMPLE_LEADS, DEMO_ICP).ranked) {
      for (const each of reasons) expect(plainReason(each)).toMatch(/^[A-Z][^{}]+$/);
    }
  });
});

// PF-68: "Why this fit" opens with one short answer; the reasons one by one are folded under it.
const five = (change: Partial<Record<Reason["criterion"], Partial<Reason>>> = {}): Reason[] =>
  (
    [
      reason({ criterion: "industry", fieldPath: "company.industry", value: "logistics and supply chain" }),
      reason({ criterion: "size", fieldPath: "company.sizeRange", value: "501-1000" }),
      reason({ criterion: "hqCountry", fieldPath: "company.hqCountry", value: "united states" }),
      reason({ criterion: "role", fieldPath: "person.role", value: "operations" }),
      reason({ criterion: "level", fieldPath: "person.levels", value: ["director"] }),
    ] as Reason[]
  ).map((r) => ({ ...r, ...change[r.criterion] }));

describe("the short answer over the reasons", () => {
  it("is one sentence when every point matches", () => {
    expect(whySummary(five())).toEqual(["Matches your profile on industry, company size, country, buyer role and buyer level."]);
  });

  it("names what matches and what does not, in that order", () => {
    expect(whySummary(five({ size: { outcome: "not met" }, level: { outcome: "not met" } }))).toEqual([
      "Matches your profile on industry, country and buyer role.",
      "Does not match on company size and buyer level.",
    ]);
  });

  it("says what the record does not say, and never calls it a match", () => {
    expect(whySummary(five({ level: { outcome: "no evidence", value: [] }, size: { outcome: "no evidence", value: null } }))).toEqual([
      "Matches your profile on industry, country and buyer role.",
      "The record does not say: company size and buyer level.",
    ]);
  });

  it("says what cannot be judged from the record", () => {
    expect(whySummary(five({ industry: { outcome: "no evidence", value: "invented industry" } }))[1]).toBe("Cannot be judged from the record: industry.");
  });

  it("says that any industry, or any role at a level, is accepted", () => {
    expect(whySummary(five({ industry: { anyIndustry: true } }))).toEqual(["Matches your profile on company size, country, buyer role and buyer level.", "Any industry is accepted."]);
    expect(whySummary(five({ role: { anyRole: true } }))).toEqual(["Matches your profile on industry, company size, country and buyer level.", "Any role is accepted at this level."]);
  });

  it("is a sentence for every demo lead's reasons, with no placeholder left", () => {
    for (const { reasons } of rankLeads(ALL_EXAMPLE_LEADS, DEMO_ICP).ranked) {
      const sentences = whySummary(reasons);
      expect(sentences.length).toBeGreaterThan(0);
      for (const sentence of sentences) expect(sentence).toMatch(/^[A-Z][^{}]+\.$/);
    }
  });
});

describe("what a reason shows of the record", () => {
  it("writes an industry, a role and the levels as people write them", () => {
    expect(plainReason(reason({}))).toBe("Industry matches: Logistics and supply chain");
    expect(plainReason(reason({ value: "transportation/trucking/railroad" }))).toBe("Industry matches: Transportation, trucking and railroad");
    expect(plainReason(reason({ criterion: "role", fieldPath: "person.role", value: "human_resources" }))).toBe("Buyer role matches: Human resources");
    expect(plainReason(reason({ criterion: "level", fieldPath: "person.levels", value: ["owner", "cxo"] }))).toBe("Buyer level matches: Owner, C-level");
  });
});
