import { describe, expect, it } from "vitest";
import { DEMO_LEADS } from "@/lib/demo/leads";
import { hasLeadField, LEAD_FIELD_PATHS, leadField, type Lead } from "@/lib/leads/types";
import { parsePdlSearchResponse } from "@/lib/providers/pdl";
import { CRITERIA, fitFor, rankLeads, reasonsFor, type Reason } from "@/lib/ranking/rank";
import { exampleIcp, exampleLead, fixture } from "./helpers";

const icp = exampleIcp(); // industrial automation or logistics · 51-500 people · HQ Germany · sales director or vp

const outcomes = (reasons: Reason[]) => Object.fromEntries(reasons.map((r) => [r.criterion, r.outcome]));
const names = (ranked: { lead: Lead }[]) => ranked.map((r) => r.lead.person.fullName);
const found = (name: string, leads: Lead[] = DEMO_LEADS) => rankLeads(leads, icp).ranked.find((r) => r.lead.person.fullName === name)!;

function fixtureLeads(): Lead[] {
  const result = parsePdlSearchResponse(200, fixture("pdl/search-200.json"));
  if (!result.ok) throw new Error("the fixture should parse");
  return result.leads;
}

const withCompany = (change: Partial<Lead["company"]>) => exampleLead({ company: { ...exampleLead().company, ...change } });
const withPerson = (change: Partial<Lead["person"]>) => exampleLead({ person: { ...exampleLead().person, ...change } });

describe("reasons", () => {
  it("gives one reason per criterion, each naming a field of the record and showing its value", () => {
    expect(reasonsFor(exampleLead(), icp)).toEqual([
      { criterion: "industry", outcome: "met", fieldPath: "company.industry", value: "industrial automation" },
      { criterion: "size", outcome: "met", fieldPath: "company.sizeRange", value: "201-500" },
      { criterion: "hqCountry", outcome: "met", fieldPath: "company.hqCountry", value: "germany" },
      { criterion: "role", outcome: "met", fieldPath: "person.role", value: "sales" },
      { criterion: "level", outcome: "met", fieldPath: "person.levels", value: ["director"] },
    ]);
  });

  it("takes every shown value from the record itself, for every lead", () => {
    for (const lead of [...DEMO_LEADS, ...fixtureLeads()]) {
      for (const reason of reasonsFor(lead, icp)) {
        expect(CRITERIA).toContain(reason.criterion);
        expect(LEAD_FIELD_PATHS).toContain(reason.fieldPath);
        expect(reason.value).toEqual(leadField(lead, reason.fieldPath).value);
        expect(Object.keys(reason).sort()).toEqual(["criterion", "fieldPath", ...(reason.inferred ? ["inferred"] : []), "outcome", "value"]);
        if (reason.inferred) expect(reason.fieldPath).toBe("person.jobTitle");
        if (reason.outcome === "met") expect(hasLeadField(lead, reason.fieldPath)).toBe(true);
      }
    }
  });

  it("reads a missing field as no evidence, never as met", () => {
    const empty = exampleLead({
      person: { fullName: "Jane Sample", firstName: null, lastName: null, jobTitle: null, role: null, levels: [] },
      company: { name: "Kestrel Sample Robotics", domain: null, sizeRange: null, industry: null, hqCountry: null },
    });
    expect(outcomes(reasonsFor(empty, icp))).toEqual({ industry: "no evidence", size: "no evidence", hqCountry: "no evidence", role: "no evidence", level: "no evidence" });
  });

  it("reads an unknown size as no evidence", () => {
    const [size] = reasonsFor(withCompany({ sizeRange: null }), icp).filter((r) => r.criterion === "size");
    expect(size).toEqual({ criterion: "size", outcome: "no evidence", fieldPath: "company.sizeRange", value: null });
  });

  it("reads a value that is not on our lists as no evidence, and still shows it", () => {
    const odd = exampleLead({
      person: { ...exampleLead().person, role: "wizardry", levels: ["grandmaster"] },
      company: { ...exampleLead().company, industry: "maschinenbau", hqCountry: "narnia" },
    });
    expect(outcomes(reasonsFor(odd, icp))).toEqual({ industry: "no evidence", size: "met", hqCountry: "no evidence", role: "no evidence", level: "no evidence" });
    expect(reasonsFor(odd, icp)[0].value).toBe("maschinenbau");
  });

  it("asks about the level of the buyer with the lead's own role", () => {
    const two = exampleIcp({ buyers: [{ role: "sales", levels: ["director"] }, { role: "marketing", levels: ["manager"] }] });
    // PF-35: a level above the lowest one asked counts as met (was "not met"). What is asked is still the marketing buyer's, not the sales buyer's.
    expect(outcomes(reasonsFor(withPerson({ role: "marketing", levels: ["director"] }), two)).level).toBe("met");
    expect(outcomes(reasonsFor(withPerson({ role: "marketing", levels: ["entry"] }), two)).level).toBe("not met");
    expect(outcomes(reasonsFor(withPerson({ role: "marketing", levels: ["manager"] }), two)).level).toBe("met");
    expect(outcomes(reasonsFor(withPerson({ role: "sales", levels: ["manager"] }), two)).level).toBe("not met");
  });

  it("asks nothing about the level when the buyer accepts any level", () => {
    const any = exampleIcp({ buyers: [{ role: "sales", levels: [] }] });
    expect(reasonsFor(exampleLead(), any).map((r) => r.criterion)).toEqual(["industry", "size", "hqCountry", "role"]);
  });

  it("needs only one of several levels on the record to match", () => {
    expect(outcomes(reasonsFor(withPerson({ levels: ["owner", "vp"] }), icp)).level).toBe("met");
  });
});

describe("fit", () => {
  it("is high when every criterion is met", () => {
    expect(fitFor(reasonsFor(exampleLead(), icp))).toBe("high");
  });

  it("is medium when the role is met and exactly one other criterion is not", () => {
    expect(fitFor(reasonsFor(withCompany({ hqCountry: "austria" }), icp))).toBe("medium");
    expect(fitFor(reasonsFor(withCompany({ sizeRange: null }), icp))).toBe("medium");
  });

  it("is low when the level is known and not asked for, even with the right role and everything else met", () => {
    expect(fitFor(reasonsFor(withPerson({ levels: ["entry"] }), icp))).toBe("low");
  });

  it("is low when a level read from the job title is not asked for", () => {
    expect(fitFor(reasonsFor(withPerson({ jobTitle: "Sales Development Representative", levels: [] }), icp))).toBe("low");
  });

  it("stays medium when the level is unknown and the role is met", () => {
    expect(fitFor(reasonsFor(withPerson({ jobTitle: "Ansprechpartner", levels: [] }), icp))).toBe("medium");
    expect(fitFor(reasonsFor(withPerson({ levels: ["grandmaster"] }), icp))).toBe("medium");
  });

  it("is low when two criteria are not met", () => {
    expect(fitFor(reasonsFor(withCompany({ hqCountry: "austria", sizeRange: "1-10" }), icp))).toBe("low");
  });

  it("is low when the role is not met, even if everything else is", () => {
    expect(fitFor(reasonsFor(withPerson({ role: "marketing" }), icp))).toBe("low");
    // No title either: otherwise the role would be read from "Head of Sales" (tests/titleRules.test.ts).
    expect(fitFor(reasonsFor(withPerson({ role: null, jobTitle: null }), icp))).toBe("low");
  });
});

describe("ranking the invented leads", () => {
  it("puts the demo leads in the expected order at the top", () => {
    const { ranked, excluded } = rankLeads(DEMO_LEADS, icp);
    expect(excluded).toEqual([]);
    expect(ranked).toHaveLength(DEMO_LEADS.length);
    // PF-35: within a fit, a lead new in the role comes first. Against the fixed day (6 December 2026) Hannes (2026-10), Paul (2026-09)
    // and Tilda (2026-10) are new, so they lead the Low rows; before, the order was Greta, Hannes, Ines, Jonas, Luca.
    expect(names(ranked).slice(0, 5)).toEqual(["Greta Musterfrau", "Hannes Sample", "Paul Beispielmann", "Tilda Example", "Ines Beispielhuber"]);
    // PF-36: "mechanical or industrial engineering" is now in the family "machinery and automation", so the industry point is met for
    // Paul (2 to 3) and Tilda (0 to 1), whose company is in it. Neither fit changes.
    expect(ranked.slice(0, 5).map((r) => [r.fit, r.metCount])).toEqual([["high", 5], ["low", 4], ["low", 3], ["low", 1], ["low", 4]]);
  });

  it("ranks the weak-fit demo lead low", () => {
    const wide = exampleIcp({ buyers: [{ role: "sales", levels: ["director"] }, { role: "marketing", levels: ["director", "manager"] }] });
    const tilda = rankLeads(DEMO_LEADS, wide).ranked.find((r) => r.lead.person.levels.includes("training"))!;
    expect(tilda.lead.person.fullName).toBe("Tilda Example");
    expect(tilda.fit).toBe("low");
    expect(found("Tilda Example").fit).toBe("low");
    expect(found("Tilda Example").metCount).toBe(1); // PF-36: the industry family point (was 0)
  });

  it("marks the Switzerland headquarters of the fixture as not met for a profile of Germany", () => {
    const max = found("max muster", fixtureLeads());
    expect(max.reasons.find((r) => r.criterion === "hqCountry")).toEqual({ criterion: "hqCountry", outcome: "not met", fieldPath: "company.hqCountry", value: "switzerland" });
    expect(max.fit).toBe("medium");
  });

  it("ranks the fixture records", () => {
    const { ranked } = rankLeads(fixtureLeads(), icp);
    // The fixture holds names in lowercase, and the parser keeps them as sent.
    expect(names(ranked)).toEqual(["jane sample", "max muster", "tomas probe", "erika beispiel"]);
    expect(ranked.map((r) => r.fit)).toEqual(["high", "medium", "low", "low"]);
    expect(outcomes(ranked[2].reasons).size).toBe("no evidence");
  });
});

describe("order", () => {
  const person = (fullName: string, lastVerified?: string) => ({ ...withPerson({ fullName }), ...(lastVerified ? { lastVerified } : {}) });

  it("sorts equal leads by the newest check, then by name, with undated ones last", () => {
    const leads = [person("Zoe Sample"), person("Carl Sample", "2026-01-15"), person("Anna Sample"), person("Berta Sample", "2026-09"), person("Dora Sample", "2026-09")];
    expect(names(rankLeads(leads, icp).ranked)).toEqual(["Berta Sample", "Dora Sample", "Carl Sample", "Anna Sample", "Zoe Sample"]);
  });

  it("gives the same result whatever order the leads arrive in", () => {
    const twins = [withCompany({ name: "Birke Sample Software" }), withCompany({ name: "Amsel Beispiel Studio" })];
    const leads = [...DEMO_LEADS, ...twins];
    const once = rankLeads(leads, icp);
    expect(rankLeads(leads, icp)).toEqual(once);
    expect(rankLeads([...leads].reverse(), icp)).toEqual(once);
  });

  it("does not change the list it was given", () => {
    const leads = [...DEMO_LEADS];
    rankLeads(leads, icp);
    expect(leads).toEqual(DEMO_LEADS);
  });
});

describe("exclusions", () => {
  it("takes excluded leads out of the ranking and says which field excluded them", () => {
    const strict = exampleIcp({ exclusions: { companyDomains: ["lumen.example.net"], industries: [], titleKeywords: ["werkstudent"] } });
    const { ranked, excluded } = rankLeads(DEMO_LEADS, strict);
    expect(ranked).toHaveLength(DEMO_LEADS.length - 5);
    expect(excluded.map((e) => [e.lead.person.fullName, e.field, e.value, e.matched])).toEqual([
      ["Katrin Mustermann", "company.domain", "lumen.example.net", "lumen.example.net"],
      ["Luca Probst", "company.domain", "lumen.example.net", "lumen.example.net"],
      ["Mira Samplova", "company.domain", "lumen.example.net", "lumen.example.net"],
      ["Noah Exemple", "company.domain", "lumen.example.net", "lumen.example.net"],
      ["Tilda Example", "person.jobTitle", "Werkstudentin Marketing", "werkstudent"],
    ]);
  });
});
