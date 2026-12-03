import { describe, expect, it } from "vitest";
import { httpsUrl, normalizeDomain } from "@/lib/leads/normalize";
import { LEAD_FIELD_PATHS, hasLeadField, leadField, leadSchema } from "@/lib/leads/types";
import { exampleLead } from "./helpers";

describe("the Lead record", () => {
  it("accepts a lead with only what is known", () => {
    const lead = exampleLead({
      person: { fullName: "Jane Sample", firstName: null, lastName: null, jobTitle: null, role: null, levels: [] },
      company: { name: "Kestrel Sample Robotics", domain: null, sizeRange: null, industry: null, hqCountry: null },
    });
    expect(leadSchema.parse(lead)).toEqual(lead);
  });

  it("needs a name and a company name", () => {
    expect(leadSchema.safeParse(exampleLead({ person: { ...exampleLead().person, fullName: "" } })).success).toBe(false);
    expect(leadSchema.safeParse(exampleLead({ company: { ...exampleLead().company, name: "" } })).success).toBe(false);
  });

  it("refuses an unknown source, size band or email status", () => {
    expect(leadSchema.safeParse({ ...exampleLead(), source: "apollo" }).success).toBe(false);
    expect(leadSchema.safeParse(exampleLead({ company: { ...exampleLead().company, sizeRange: "lots" as never } })).success).toBe(false);
    expect(leadSchema.safeParse({ ...exampleLead(), email: { address: "jane.sample@example.com", status: "sure", source: "hunter" } }).success).toBe(false);
  });

  it("takes dates as year, month or day", () => {
    for (const jobStartDate of ["2024", "2024-03", "2024-03-05"]) expect(leadSchema.safeParse({ ...exampleLead(), jobStartDate }).success).toBe(true);
    expect(leadSchema.safeParse({ ...exampleLead(), jobStartDate: "March 2024" }).success).toBe(false);
  });
});

describe("naming the field a reason rests on", () => {
  const lead = exampleLead({ email: { address: "jane.sample@example.com", status: "verified", source: "hunter" } });

  it("returns the path with the value found there", () => {
    expect(leadField(lead, "company.hqCountry")).toEqual({ path: "company.hqCountry", value: "germany" });
    expect(leadField(lead, "person.levels")).toEqual({ path: "person.levels", value: ["director"] });
    expect(leadField(lead, "email.status")).toEqual({ path: "email.status", value: "verified" });
    expect(leadField(lead, "source")).toEqual({ path: "source", value: "demo" });
  });

  it("returns null for what the record does not say", () => {
    expect(leadField(exampleLead(), "email.address")).toEqual({ path: "email.address", value: null });
    expect(leadField(exampleLead(), "company.hqCity")).toEqual({ path: "company.hqCity", value: null });
  });

  it("says whether there is something to rest a reason on", () => {
    expect(hasLeadField(lead, "company.industry")).toBe(true);
    expect(hasLeadField(exampleLead({ person: { ...exampleLead().person, levels: [] } }), "person.levels")).toBe(false);
    expect(hasLeadField(exampleLead(), "lastVerified")).toBe(false);
  });

  it("knows every field of the record", () => {
    const full = exampleLead({
      person: { ...exampleLead().person, linkedinUrl: "https://linkedin.example.com/in/jane-sample" },
      company: { ...exampleLead().company, hqCity: "berlin", linkedinUrl: "https://linkedin.example.com/company/kestrel" },
      jobStartDate: "2024-03",
      lastVerified: "2026-10-01",
      email: { address: "jane.sample@example.com", status: "verified", source: "hunter" },
    });
    for (const path of LEAD_FIELD_PATHS) expect(hasLeadField(full, path), path).toBe(true);
    const keys = [
      ...Object.keys(full.person).map((k) => `person.${k}`),
      ...Object.keys(full.company).map((k) => `company.${k}`),
      ...Object.keys(full.email!).map((k) => `email.${k}`),
      "jobStartDate",
      "lastVerified",
      "source",
    ];
    expect([...LEAD_FIELD_PATHS].sort()).toEqual(keys.sort());
  });
});

describe("tidying provider values", () => {
  it("reduces a website to its domain", () => {
    expect(normalizeDomain("https://www.Kestrel.example.com/about?x=1")).toBe("kestrel.example.com");
    expect(normalizeDomain("kestrel.example.com")).toBe("kestrel.example.com");
    expect(normalizeDomain("  ")).toBeNull();
    expect(normalizeDomain("not a domain")).toBeNull();
    expect(normalizeDomain(null)).toBeNull();
  });

  it("gives a profile address a https scheme and refuses other schemes", () => {
    expect(httpsUrl("linkedin.example.com/in/jane-sample")).toBe("https://linkedin.example.com/in/jane-sample");
    expect(httpsUrl("http://linkedin.example.com/in/jane-sample")).toBe("https://linkedin.example.com/in/jane-sample");
    expect(httpsUrl("javascript:alert(1)")).toBeUndefined();
    expect(httpsUrl("")).toBeUndefined();
    expect(httpsUrl(true)).toBeUndefined();
  });
});
