import { describe, expect, it } from "vitest";
import { icpSchema } from "@/lib/icp/types";
import { exclusionFor } from "@/lib/icp/exclusions";
import { familyOf, industriesAlone, INDUSTRY_FAMILIES, industryKey, knownIndustry, sameIndustry } from "@/lib/leads/industryFamilies";
import type { Lead } from "@/lib/leads/types";
import { INDUSTRIES } from "@/lib/leads/vocab";
import { DEMO_DAY, fitFor, LEVEL_ORDER, rankLeads, reasonsFor } from "@/lib/ranking/rank";
import { monthYear, newInRole } from "@/lib/ranking/newInRole";
import { readTitle } from "@/lib/ranking/titleRules";
import { exampleIcp, exampleLead } from "./helpers";

// The ranking rules of round PF-35. Every person here is invented.

const person = (change: Partial<Lead["person"]>) => exampleLead({ person: { ...exampleLead().person, jobTitle: null, role: null, levels: [], ...change } });
const company = (change: Partial<Lead["company"]>) => exampleLead({ company: { ...exampleLead().company, ...change } });
const NOW = new Date("2026-12-06T12:00:00Z");
const level = (lead: Lead, icp = exampleIcp(), now = NOW) => rankLeads([lead], icp, { now }).ranked[0];
const ofCriterion = (lead: Lead, criterion: string, icp = exampleIcp()) => level(lead, icp).reasons.find((r) => r.criterion === criterion)!;

describe("the order of the levels", () => {
  it("puts training and unpaid first, then entry, senior, manager, director, vp, and cxo, owner and partner at the top", () => {
    const order = ["training", "entry", "senior", "manager", "director", "vp", "cxo"] as const;
    for (let i = 1; i < order.length; i++) expect(LEVEL_ORDER[order[i]]).toBeGreaterThan(LEVEL_ORDER[order[i - 1]]);
    expect(LEVEL_ORDER.unpaid).toBe(LEVEL_ORDER.training);
    expect(LEVEL_ORDER.owner).toBe(LEVEL_ORDER.cxo);
    expect(LEVEL_ORDER.partner).toBe(LEVEL_ORDER.cxo);
  });
});

describe("a level above the one asked", () => {
  // Operations managers and directors.
  const icp = exampleIcp({ buyers: [{ role: "operations", levels: ["director", "manager"] }] });
  const ops = (levels: Lead["person"]["levels"], jobTitle: string | null = null) => person({ role: "operations", levels, jobTitle });

  it("counts as met when it is above the lowest level asked, up to two steps above the highest", () => {
    for (const above of [["vp"], ["cxo"], ["owner"], ["partner"]]) expect(ofCriterion(ops(above), "level", icp).outcome, above.join()).toBe("met");
  });

  it("says which level it is above, with the field it rests on", () => {
    const ranked = level(ops(["cxo"], "Chief Operating Officer"), icp);
    expect(ranked.notes).toEqual([{ kind: "levelAbove", criterion: "level", fieldPath: "person.levels", value: ["cxo"], with: "director" }]);
    expect(ranked.fit).toBe("high");
  });

  it("reads the level from the title, and says so, for a record that states none", () => {
    const ranked = level(person({ jobTitle: "VP Operations" }), icp);
    expect(ranked.reasons.find((r) => r.criterion === "level")).toMatchObject({ outcome: "met", fieldPath: "person.jobTitle", inferred: true });
    expect(ranked.notes).toEqual([{ kind: "levelAbove", criterion: "level", fieldPath: "person.jobTitle", value: "VP Operations", with: "director" }]);
  });

  it("is between the levels asked when it sits between them", () => {
    const wide = exampleIcp({ buyers: [{ role: "operations", levels: ["manager", "vp"] }] });
    expect(ofCriterion(ops(["director"]), "level", wide).outcome).toBe("met");
    expect(level(ops(["director"]), wide).notes?.[0]).toMatchObject({ kind: "levelAbove", with: "manager" });
  });

  it("stays not met, and Low, below the lowest level asked", () => {
    for (const below of [["entry"], ["senior"], ["training"], ["unpaid"]]) {
      expect(ofCriterion(ops(below), "level", icp).outcome, below.join()).toBe("not met");
      expect(level(ops(below), icp).fit).toBe("low");
    }
  });

  it("is Medium, not Low, when it is more than two steps above the highest level asked, with a note that says so", () => {
    const junior = exampleIcp({ buyers: [{ role: "operations", levels: ["manager"] }] });
    const ranked = level(ops(["cxo"]), junior);
    expect(ranked.reasons.find((r) => r.criterion === "level")?.outcome).toBe("not met");
    expect(ranked.notes).toEqual([{ kind: "muchMoreSenior", criterion: "level", fieldPath: "person.levels", value: ["cxo"] }]);
    expect(ranked.fit).toBe("medium");
    // Two steps above is still met.
    expect(ofCriterion(ops(["vp"]), "level", junior).outcome).toBe("met");
  });

  it("is Low when it is much more senior and something else is missed too", () => {
    const junior = exampleIcp({ buyers: [{ role: "operations", levels: ["manager"] }] });
    const ranked = level(Object.assign(ops(["cxo"]), { company: { ...exampleLead().company, sizeRange: "1-10" as const } }), junior);
    expect(ranked.fit).toBe("low");
  });

  it("does not turn a wrong level into a right one by name alone: fitFor sees the note only when it is given", () => {
    const reasons = reasonsFor(ops(["cxo"]), exampleIcp({ buyers: [{ role: "operations", levels: ["manager"] }] }));
    expect(fitFor(reasons)).toBe("low");
  });

  it("counts a level of the same rank as the one asked as met, with no 'above' note", () => {
    const owners = exampleIcp({ buyers: [{ role: null, levels: ["owner"] }] });
    const ranked = level(person({ levels: ["cxo"] }), owners);
    expect(ranked.reasons.find((r) => r.criterion === "role")).toMatchObject({ outcome: "met", anyRole: true });
    expect(ranked.notes ?? []).toEqual([]);
  });
});

describe("title words of PF-35", () => {
  const read = (title: string) => {
    const { role, levels } = readTitle(title);
    return [role, levels];
  };

  it.each([
    ["Ops Director", "operations", ["director"]],
    ["Head of Ops", "operations", ["director"]],
    ["Operations Intern", "operations", ["training"]],
    ["Directrice des opérations", "operations", ["director"]],
    ["Directora de Operaciones", "operations", ["director"]],
    ["Responsable des opérations", "operations", ["manager"]],
    ["Stagiaire opérations", "operations", ["training"]],
    ["Direttore operazioni", "operations", ["director"]],
    ["Responsabile operazioni", "operations", ["manager"]],
    ["Becario de operaciones", "operations", ["training"]],
    ["Becaria", null, ["training"]],
    ["Stagista", null, ["training"]],
    ["Praktikant", null, ["training"]],
    ["Intern", null, ["training"]],
    ["Directeur", null, ["director"]],
    ["Direktör", null, ["director"]],
    ["PDG", null, ["cxo"]],
    ["VD", null, ["cxo"]],
  ])("reads %s", (title, role, levels) => {
    expect(read(title)).toEqual([role, levels]);
  });

  it("folds accents, so a title with or without them reads the same", () => {
    expect(read("DIRECTRICE DES OPERATIONS")).toEqual(read("Directrice des opérations"));
    expect(read("operations")).toEqual(["operations", []]);
  });

  it("still matches whole words only", () => {
    expect(read("Internal Auditor")).toEqual([null, []]); // not "intern"
    expect(read("DevOps Engineer")).toEqual([null, []]); // not "ops"
    expect(read("Responsables")).toEqual([null, []]);
  });

  it("keeps the older rules", () => {
    expect(read("Revenue Operations Manager")).toEqual(["sales", ["manager"]]);
    expect(read("Praktikant bei der Geschäftsführung")).toEqual([null, ["training"]]);
  });
});

describe("industries", () => {
  it("treats & and and as the same", () => {
    expect(industryKey("Wine & Spirits")).toBe("wine and spirits");
    expect(sameIndustry("food & beverages", "food and beverages")).toBe(true);
    expect(sameIndustry("food & beverages", "food production")).toBe(false);
    expect(knownIndustry("wine & spirits")).toBe("wine and spirits");
    expect(knownIndustry("logistics & supply chain")).toBe("logistics and supply chain");
    expect(knownIndustry("maschinenbau")).toBeNull();
    expect(knownIndustry(null)).toBeNull();
  });

  const food = exampleIcp({ industries: ["food production", "food & beverages"] });

  it("meets the point when the record says the same industry with an & for an and", () => {
    expect(ofCriterion(company({ industry: "food and beverages" }), "industry", food)).toMatchObject({ outcome: "met", value: "food and beverages" });
    expect(level(company({ industry: "food and beverages" }), food).notes ?? []).toEqual([]);
  });

  it("meets the point for an industry of the same family, and says which", () => {
    const ranked = level(company({ industry: "dairy" }), food);
    expect(ranked.reasons.find((r) => r.criterion === "industry")).toEqual({ criterion: "industry", outcome: "met", fieldPath: "company.industry", value: "dairy" });
    expect(ranked.notes).toEqual([{ kind: "sameFamily", criterion: "industry", fieldPath: "company.industry", value: "dairy", with: "food production", family: "food and drink" }]);
    expect(level(company({ industry: "wine & spirits" }), food).notes?.[0]).toMatchObject({ kind: "sameFamily", value: "wine & spirits" });
  });

  it("does not meet the point for another family, or for a value not on our lists", () => {
    expect(ofCriterion(company({ industry: "logistics & supply chain" }), "industry", food).outcome).toBe("not met");
    expect(ofCriterion(company({ industry: "retail" }), "industry", food).outcome).toBe("not met");
    expect(ofCriterion(company({ industry: "maschinenbau" }), "industry", food).outcome).toBe("no evidence");
  });

  it("excludes an industry written with an & as well", () => {
    const strict = exampleIcp({ exclusions: { companyDomains: [], industries: ["wine and spirits"], titleKeywords: [] } });
    expect(exclusionFor(company({ industry: "wine & spirits" }), strict)).toEqual({ field: "company.industry", matched: "wine & spirits" });
    expect(exclusionFor(company({ industry: "dairy" }), strict)).toBeNull();
  });

  it("has families whose members are real industries, each in at most one family", () => {
    const seen = new Map<string, string>();
    for (const family of INDUSTRY_FAMILIES) {
      expect(family.members.length, family.name).toBeGreaterThanOrEqual(2);
      for (const member of family.members) {
        expect(INDUSTRIES as readonly string[], member).toContain(member);
        expect(seen.get(member), `${member} is in ${seen.get(member)} and ${family.name}`).toBeUndefined();
        seen.set(member, family.name);
        expect(familyOf(member)?.name).toBe(family.name);
      }
    }
    expect(new Set(INDUSTRY_FAMILIES.map((f) => f.name)).size).toBe(INDUSTRY_FAMILIES.length);
  });

  it("covers every industry: in one family, or standing alone", () => {
    expect(seenCount() + industriesAlone().length).toBe(INDUSTRIES.length);
    expect(familyOf("dairy")?.members).toContain("food production");
    expect(familyOf("computer games")).toBeNull();
  });

  it("keeps the example profiles' own industries in families that fit their market", () => {
    expect(familyOf("food production")).toBe(familyOf("food & beverages"));
    expect(familyOf("transportation/trucking/railroad")).toBe(familyOf("logistics and supply chain"));
    expect(familyOf("financial services")).toBe(familyOf("banking"));
    expect(familyOf("utilities")).toBe(familyOf("renewables & environment"));
    expect(familyOf("machinery")).toBe(familyOf("industrial automation"));
    // PF-36 (the reviewer): mechanical or industrial engineering belongs with machinery and automation.
    expect(familyOf("mechanical or industrial engineering")).toBe(familyOf("machinery"));
    expect(familyOf("mechanical or industrial engineering")?.name).toBe("machinery and automation");
  });
});

const seenCount = () => INDUSTRY_FAMILIES.reduce((sum, f) => sum + f.members.length, 0);

describe("new in role", () => {
  const started = (jobStartDate: string | undefined, source: Lead["source"] = "pdl") => ({ ...exampleLead(), source, ...(jobStartDate ? { jobStartDate } : {}) });
  const noted = (lead: Lead, now = NOW) => level(lead, exampleIcp(), now).notes?.find((n) => n.kind === "newInRole");

  it("reads a year and month within the current month and the three full months before it", () => {
    expect(newInRole("2026-12", NOW)).toBe(true);
    expect(newInRole("2026-11", NOW)).toBe(true);
    expect(newInRole("2026-09", NOW)).toBe(true);
    expect(newInRole("2026-08", NOW)).toBe(false);
    expect(newInRole("2025-11", NOW)).toBe(false);
  });

  it("counts across a new year", () => {
    const january = new Date("2027-01-10T12:00:00Z");
    expect(newInRole("2026-10", january)).toBe(true);
    expect(newInRole("2026-09", january)).toBe(false);
  });

  it("gives nothing for a year alone, no date, a date still to come, or text it cannot read", () => {
    for (const date of ["2026", undefined, "2027-01", "2026-13", "Nov 2026", ""]) expect(newInRole(date, NOW), String(date)).toBe(false);
  });

  it("reads the month of a full date", () => {
    expect(newInRole("2026-11-20", NOW)).toBe(true);
    expect(newInRole("2026-05-20", NOW)).toBe(false);
  });

  it("writes the month in words", () => {
    expect(monthYear("2026-11")).toBe("Nov 2026");
    expect(monthYear("2026-01-05")).toBe("Jan 2026");
  });

  it("adds a note that names the field, for a lead of a provider or a file, measured from the clock it is given", () => {
    expect(noted(started("2026-11"))).toEqual({ kind: "newInRole", fieldPath: "jobStartDate", value: "2026-11" });
    expect(noted(started("2026-11"), new Date("2027-06-01T12:00:00Z"))).toBeUndefined();
    expect(noted(started("2026"))).toBeUndefined();
    expect(noted(started(undefined))).toBeUndefined();
  });

  it("measures an invented demo lead from 6 December 2026 whatever the clock says, and says so", () => {
    expect(DEMO_DAY).toBe("2026-12-06");
    const later = new Date("2030-01-01T12:00:00Z");
    expect(noted(started("2026-11", "demo"), later)).toEqual({ kind: "newInRole", fieldPath: "jobStartDate", value: "2026-11", asOf: "2026-12-06" });
    expect(noted(started("2026-02", "demo"), NOW)).toBeUndefined();
  });

  it("is a note and not a point: the count of points and the fit do not change", () => {
    const fresh = level(started("2026-11"));
    const plain = level(started(undefined));
    expect(fresh.metCount).toBe(plain.metCount);
    expect(fresh.fit).toBe(plain.fit);
    expect(fresh.reasons).toEqual(plain.reasons);
  });

  it("puts a lead new in the role first within its fit, before more points met, and not before a better fit", () => {
    const high = { ...exampleLead(), person: { ...exampleLead().person, fullName: "Zed High" } };
    const freshHigh = { ...started("2026-11"), person: { ...exampleLead().person, fullName: "Yan Fresh" } };
    const manyPoints = { ...exampleLead(), person: { ...exampleLead().person, fullName: "Abe Many" } };
    const lowFresh: Lead = { ...started("2026-11"), person: { ...exampleLead().person, fullName: "Low Fresh", role: "marketing", levels: ["entry"] } };
    const names = rankLeads([manyPoints, high, lowFresh, freshHigh], exampleIcp(), { now: NOW }).ranked.map((r) => r.lead.person.fullName);
    expect(names).toEqual(["Yan Fresh", "Abe Many", "Zed High", "Low Fresh"]);
  });

  it("gives the same list for the same clock", () => {
    const leads = [started("2026-11"), started("2026-02"), started(undefined)].map((lead, i) => ({ ...lead, person: { ...lead.person, fullName: `Person ${i}` } }));
    expect(rankLeads(leads, exampleIcp(), { now: NOW })).toEqual(rankLeads([...leads].reverse(), exampleIcp(), { now: NOW }));
  });
});

describe("a profile that is still valid", () => {
  it("is not changed by any of this", () => {
    expect(icpSchema.safeParse(exampleIcp()).success).toBe(true);
  });
});
