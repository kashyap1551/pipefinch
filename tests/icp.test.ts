import { describe, expect, it } from "vitest";
import { exclusionFor } from "@/lib/icp/exclusions";
import { icpSchema } from "@/lib/icp/types";
import { COUNTRIES, INDUSTRIES, JOB_LEVELS, JOB_ROLES, SIZE_BANDS } from "@/lib/leads/vocab";
import { exampleIcp, exampleLead } from "./helpers";

describe("the confirmed profile (ICP)", () => {
  it("accepts a complete profile and fills empty exclusions", () => {
    const { exclusions, ...without } = exampleIcp();
    expect(exclusions.titleKeywords).toEqual([]);
    expect(icpSchema.parse(without)).toEqual(exampleIcp());
  });

  it("allows at most five industries and three buyer roles", () => {
    expect(icpSchema.safeParse(exampleIcp({ industries: ["banking", "insurance", "retail", "utilities", "warehousing", "farming"] })).success).toBe(false);
    const buyer = { role: "sales" as const, levels: [] };
    expect(icpSchema.safeParse(exampleIcp({ buyers: [buyer, buyer, buyer, buyer] })).success).toBe(false);
  });

  it("needs at least one of each filter", () => {
    for (const empty of [{ industries: [] }, { sizeBands: [] }, { hqCountries: [] }, { buyers: [] }]) {
      expect(icpSchema.safeParse(exampleIcp(empty)).success).toBe(false);
    }
  });

  it("refuses values the data provider does not know", () => {
    expect(icpSchema.safeParse(exampleIcp({ industries: ["robots" as never] })).success).toBe(false);
    expect(icpSchema.safeParse(exampleIcp({ hqCountries: ["Germany" as never] })).success).toBe(false);
    expect(icpSchema.safeParse(exampleIcp({ sizeBands: ["10-50" as never] })).success).toBe(false);
    expect(icpSchema.safeParse(exampleIcp({ buyers: [{ role: "boss" as never, levels: [] }] })).success).toBe(false);
  });

  it("carries the documented value lists", () => {
    expect(SIZE_BANDS).toEqual(["1-10", "11-50", "51-200", "201-500", "501-1000", "1001-5000", "5001-10000", "10001+"]);
    expect(JOB_LEVELS).toEqual(["cxo", "director", "entry", "manager", "owner", "partner", "senior", "training", "unpaid", "vp"]);
    expect(JOB_ROLES).toHaveLength(24);
    expect(INDUSTRIES).toContain("computer software");
    expect(INDUSTRIES.length).toBeGreaterThan(140);
    expect(COUNTRIES).toEqual(expect.arrayContaining(["germany", "austria", "switzerland", "netherlands"]));
    expect(COUNTRIES.length).toBeGreaterThan(200);
  });
});

describe("exclusions, applied in code to a lead", () => {
  it("lets a lead through when nothing excludes it", () => {
    expect(exclusionFor(exampleLead(), exampleIcp())).toBeNull();
  });

  it("names the field that excludes a company domain", () => {
    const icp = exampleIcp({ exclusions: { companyDomains: ["https://www.kestrel.example.com"], industries: [], titleKeywords: [] } });
    expect(exclusionFor(exampleLead(), icp)).toEqual({ field: "company.domain", matched: "kestrel.example.com" });
  });

  it("names the field that excludes an industry", () => {
    const icp = exampleIcp({ exclusions: { companyDomains: [], industries: ["industrial automation"], titleKeywords: [] } });
    expect(exclusionFor(exampleLead(), icp)).toEqual({ field: "company.industry", matched: "industrial automation" });
  });

  it("matches a title word whatever its case", () => {
    const icp = exampleIcp({ exclusions: { companyDomains: [], industries: [], titleKeywords: ["SALES"] } });
    expect(exclusionFor(exampleLead(), icp)).toEqual({ field: "person.jobTitle", matched: "SALES" });
  });
});
