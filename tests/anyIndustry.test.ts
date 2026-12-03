import { describe, expect, it } from "vitest";
import { exportCsv } from "@/lib/csv/export";
import { icpSchema } from "@/lib/icp/types";
import { buildPdlSearchQuery } from "@/lib/providers/pdl";
import { fitFor, rankLeads, reasonsFor } from "@/lib/ranking/rank";
import { exampleIcp, exampleLead } from "./helpers";

const anyIndustry = () => exampleIcp({ industries: [], industriesNote: "any industry" });
const withIndustry = (industry: string | null) => exampleLead({ company: { ...exampleLead().company, industry } });

describe("a profile that accepts any industry", () => {
  it("may have no industry when the note says so", () => {
    expect(icpSchema.parse(anyIndustry())).toEqual(anyIndustry());
  });

  it("still needs an industry without the note", () => {
    expect(icpSchema.safeParse(exampleIcp({ industries: [] })).success).toBe(false);
  });

  it("cannot name industries and say any at the same time", () => {
    expect(icpSchema.safeParse(exampleIcp({ industriesNote: "any industry" })).success).toBe(false);
  });

  it("knows no other note", () => {
    expect(icpSchema.safeParse(exampleIcp({ industries: [], industriesNote: "all" as never })).success).toBe(false);
  });
});

describe("any industry: the search", () => {
  it("sends no industry filter", () => {
    const query = buildPdlSearchQuery(anyIndustry());
    expect(JSON.stringify(query)).not.toContain("job_company_industry");
    expect(query.bool.must).toHaveLength(3); // country, size, buyers
  });

  it("still keeps the excluded industries out", () => {
    const icp = exampleIcp({ industries: [], industriesNote: "any industry", exclusions: { companyDomains: [], industries: ["human resources"], titleKeywords: [] } });
    expect(buildPdlSearchQuery(icp).bool.must_not).toEqual([{ terms: { job_company_industry: ["human resources"] } }]);
  });
});

describe("any industry: the ranking", () => {
  it("counts industry as met and says why", () => {
    expect(reasonsFor(withIndustry("banking"), anyIndustry())[0]).toEqual({
      criterion: "industry",
      outcome: "met",
      fieldPath: "company.industry",
      value: "banking",
      anyIndustry: true,
    });
  });

  it("counts it as met even when the record states no industry", () => {
    const reasons = reasonsFor(withIndustry(null), anyIndustry());
    expect(reasons[0]).toEqual({ criterion: "industry", outcome: "met", fieldPath: "company.industry", value: null, anyIndustry: true });
    expect(fitFor(reasons)).toBe("high");
  });

  it("does not rank a lead from an excluded industry", () => {
    const icp = exampleIcp({ industries: [], industriesNote: "any industry", exclusions: { companyDomains: [], industries: ["banking"], titleKeywords: [] } });
    const { ranked, excluded } = rankLeads([withIndustry("banking"), withIndustry("insurance")], icp);
    expect(ranked.map((r) => r.lead.company.industry)).toEqual(["insurance"]);
    expect(excluded.map((e) => [e.field, e.matched])).toEqual([["company.industry", "banking"]]);
  });

  it("marks nothing when the profile names industries", () => {
    expect(reasonsFor(exampleLead(), exampleIcp())[0]).not.toHaveProperty("anyIndustry");
  });
});

describe("any industry: the exported reasons", () => {
  it("says that any industry was accepted", () => {
    const lead = withIndustry("banking");
    const csv = exportCsv([{ lead, reasons: reasonsFor(lead, anyIndustry()) }], "hubspot");
    expect(csv).toContain("company.industry: met (banking, any industry accepted)");
  });

  it("says so without a value too", () => {
    const lead = withIndustry(null);
    const csv = exportCsv([{ lead, reasons: reasonsFor(lead, anyIndustry()) }], "pipedrive");
    expect(csv).toContain("company.industry: met (any industry accepted)");
  });
});
