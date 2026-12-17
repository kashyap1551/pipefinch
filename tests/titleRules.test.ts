import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LeadCard, recordFields } from "@/app/LeadCard";
import { UI } from "@/app/wording";
import { exportCsv } from "@/lib/csv/export";
import { importCsv } from "@/lib/csv/import";
import type { Lead } from "@/lib/leads/types";
import { JOB_LEVELS, JOB_ROLES } from "@/lib/leads/vocab";
import { rankLeads, reasonsFor } from "@/lib/ranking/rank";
import { LEVEL_RULES, readTitle, ROLE_RULES, rulesTable } from "@/lib/ranking/titleRules";
import { exampleIcp, exampleLead } from "./helpers";

// Every person here is invented.

const read = (title: string) => {
  const { role, levels } = readTitle(title);
  return [role, levels];
};

describe("reading a job title", () => {
  it.each([
    ["Head of Sales", "sales", ["director"]],
    ["Vertriebsleiter", "sales", ["director"]],
    ["Vertriebsleiterin", "sales", ["director"]],
    ["Vertriebsleiter Region Nord", "sales", ["director"]],
    ["Director of Sales EMEA", "sales", ["director"]],
    ["Teamleiter Vertrieb DACH", "sales", ["manager"]],
    ["VP Marketing", "marketing", ["vp"]],
    ["Vice President Sales", "sales", ["vp"]],
    ["Marketing Managerin", "marketing", ["manager"]],
    ["Geschäftsführer", null, ["cxo"]],
    ["Geschäftsführerin", null, ["cxo"]],
    ["CEO", null, ["cxo"]],
    ["Chief Revenue Officer", null, ["cxo"]],
    ["Inhaber", null, ["owner"]],
    ["Inhaberin", null, ["owner"]],
    ["Founder & CEO", null, ["owner", "cxo"]],
    ["Founder", null, ["owner"]],
    ["Junior Marketing Manager", "marketing", ["entry"]],
    ["SDR Team Lead", "sales", ["manager"]],
    ["SDR", "sales", ["entry"]],
    ["Sales Development Representative", "sales", ["entry"]],
    ["Werkstudent", null, ["training"]],
    ["Werkstudentin Marketing", "marketing", ["training"]],
    ["Praktikant Vertrieb", "sales", ["training"]],
    ["Praktikantin", null, ["training"]],
    ["Senior Software Engineer", "engineering", ["senior"]],
    ["Personalleiterin", "human_resources", ["director"]],
    ["IT-Leiter", "engineering", ["director"]],
    ["Sales Consultant", "sales", []],
  ])("reads %s", (title, role, levels) => {
    expect(read(title)).toEqual([role, levels]);
  });

  it.each(["Consultant", "Ansprechpartner", "Assistenz", "Projektleitung DACH", "Beraterin", "", "   "])("finds no evidence in %j", (title) => {
    expect(read(title)).toEqual([null, []]);
  });

  it("matches whole words only", () => {
    expect(read("Salesforce Specialist")).toEqual([null, []]); // not "sales"
    expect(read("Ceoverse Evangelist")).toEqual([null, []]); // not "ceo"
    expect(read("Leadership Coach")).toEqual([null, []]); // not "lead"
    expect(read("Vertriebsinnovationen")).toEqual([null, []]); // not "vertrieb"
  });

  it("does not care about capitals, extra spaces or hyphens", () => {
    expect(read("  HEAD   OF   SALES ")).toEqual(["sales", ["director"]]);
    expect(read("GESCHÄFTSFÜHRER")).toEqual([null, ["cxo"]]);
    expect(read("it leiter")).toEqual(["engineering", ["director"]]);
    expect(read("Sales-Manager/in (m/w/d)")).toEqual(["sales", ["manager"]]);
  });

  it("lets the first matching rule win", () => {
    expect(read("Praktikant bei der Geschäftsführung")).toEqual([null, ["training"]]);
    expect(read("Assistentin des Geschäftsführers")).toEqual([null, []]); // an assistant is not the boss
    expect(read("Assistant to the CEO")).toEqual([null, []]);
    expect(read("Stellvertretender Vertriebsleiter")).toEqual(["sales", ["director"]]);
    expect(read("Senior Vice President Sales")).toEqual(["sales", ["vp"]]);
    expect(read("Senior Sales Manager")).toEqual(["sales", ["manager"]]);
    expect(read("Sales Engineer")).toEqual(["sales_engineering", []]);
  });

  it("does not take a vice president for a president, or a product owner for an owner", () => {
    expect(read("Vice-President Marketing")).toEqual(["marketing", ["vp"]]);
    expect(read("Product Owner")).toEqual(["product", []]);
    expect(read("Process Owner")).toEqual([null, []]);
  });

  it("only ever gives roles and levels that are on our lists", () => {
    for (const rule of ROLE_RULES) if (rule.role) expect(JOB_ROLES).toContain(rule.role);
    for (const rule of LEVEL_RULES) for (const level of rule.levels) expect(JOB_LEVELS).toContain(level);
  });

  it("is printed, rule for rule, in docs/RANKING.md", () => {
    expect(readFileSync("docs/RANKING.md", "utf8")).toContain(rulesTable());
  });
});

const person = (change: Partial<Lead["person"]>) => exampleLead({ person: { ...exampleLead().person, ...change } });
const reasonFor = (lead: Lead, criterion: string, icp = exampleIcp()) => reasonsFor(lead, icp).find((r) => r.criterion === criterion);

describe("ranking with what the title says", () => {
  it("reads role and level from the title when the record has neither, and says so", () => {
    const lead = person({ jobTitle: "Vertriebsleiter", role: null, levels: [] });
    expect(reasonFor(lead, "role")).toEqual({ criterion: "role", outcome: "met", fieldPath: "person.jobTitle", value: "Vertriebsleiter", inferred: true });
    expect(reasonFor(lead, "level")).toEqual({ criterion: "level", outcome: "met", fieldPath: "person.jobTitle", value: "Vertriebsleiter", inferred: true });
  });

  it("says not met when the title says something else", () => {
    const lead = person({ jobTitle: "Praktikantin Marketing", role: null, levels: [] });
    expect(reasonFor(lead, "role")).toMatchObject({ outcome: "not met", inferred: true });
    expect(reasonFor(lead, "level")).toMatchObject({ outcome: "not met", inferred: true });
  });

  it("fills only the gap", () => {
    const noLevel = person({ jobTitle: "Head of Marketing", role: "sales", levels: [] });
    // PF-100b: a role the record states is no longer met when the title names other work (here marketing, for a sales buyer).
    expect(reasonFor(noLevel, "role")).toEqual({ criterion: "role", outcome: "not met", fieldPath: "person.jobTitle", value: "Head of Marketing", inferred: true });
    expect(reasonFor(noLevel, "level")).toMatchObject({ outcome: "met", fieldPath: "person.jobTitle", inferred: true });
    const noRole = person({ jobTitle: "Vertriebsleiter", role: null, levels: ["entry"] });
    expect(reasonFor(noRole, "role")).toMatchObject({ outcome: "met", fieldPath: "person.jobTitle", inferred: true });
    expect(reasonFor(noRole, "level")).toEqual({ criterion: "level", outcome: "not met", fieldPath: "person.levels", value: ["entry"] });
  });

  it("never overrides the level the record says; a role it says is not met when the title names other work (PF-100b)", () => {
    const lead = person({ jobTitle: "Praktikant Marketing", role: "sales", levels: ["director"] });
    expect(reasonFor(lead, "role")).toEqual({ criterion: "role", outcome: "not met", fieldPath: "person.jobTitle", value: "Praktikant Marketing", inferred: true });
    expect(reasonFor(lead, "level")).toEqual({ criterion: "level", outcome: "met", fieldPath: "person.levels", value: ["director"] });
  });

  it("does not override a value that is not on our lists", () => {
    const lead = person({ jobTitle: "Vertriebsleiter", role: "wizardry", levels: ["grandmaster"] });
    expect(reasonFor(lead, "role")).toEqual({ criterion: "role", outcome: "no evidence", fieldPath: "person.role", value: "wizardry" });
    expect(reasonFor(lead, "level")).toEqual({ criterion: "level", outcome: "no evidence", fieldPath: "person.levels", value: ["grandmaster"] });
  });

  it.each([null, "Ansprechpartner"])("stays no evidence on the empty field when the title is %j", (jobTitle) => {
    const lead = person({ jobTitle, role: null, levels: [] });
    expect(reasonFor(lead, "role")).toEqual({ criterion: "role", outcome: "no evidence", fieldPath: "person.role", value: null });
    expect(reasonFor(lead, "level")).toEqual({ criterion: "level", outcome: "no evidence", fieldPath: "person.levels", value: [] });
  });

  it("asks the level of the buyer whose role was read from the title", () => {
    const two = exampleIcp({ buyers: [{ role: "sales", levels: ["director"] }, { role: "marketing", levels: ["manager"] }] });
    expect(reasonFor(person({ jobTitle: "Marketing Manager", role: null, levels: [] }), "level", two)?.outcome).toBe("met");
    expect(reasonFor(person({ jobTitle: "Sales Manager", role: null, levels: [] }), "level", two)?.outcome).toBe("not met");
  });

  it("leaves the record itself as it was", () => {
    const lead = person({ jobTitle: "Vertriebsleiter", role: null, levels: [] });
    const [ranked] = rankLeads([lead], exampleIcp()).ranked;
    expect(ranked.fit).toBe("high");
    expect(ranked.lead.person).toMatchObject({ role: null, levels: [] });
  });

  it("gives an imported file without role and level columns a real chance", () => {
    const result = importCsv("Full Name,Job Title,Company,Company Size,Industry,Company Country\nJane Sample,Head of Sales,Kestrel Sample Robotics,250,industrial automation,Germany\n");
    expect(result.ok && rankLeads(result.leads, exampleIcp()).ranked[0].fit).toBe("high");
  });
});

describe("showing that a reason was read from the title", () => {
  const card = (lead: Lead) => renderToStaticMarkup(createElement(LeadCard, { ranked: rankLeads([lead], exampleIcp()).ranked[0] }));

  it("says so on the page, next to the field", () => {
    const html = card(person({ jobTitle: "Vertriebsleiter", role: null, levels: [] }));
    // PF-35: four times (was twice): role and level in the reasons, and now also in the Person facts, where "Not stated" used to be.
    expect(html.split(UI.fromJobTitle)).toHaveLength(5);
    expect(html).toContain("person.jobTitle");
  });

  it("names person.jobTitle once in the record, even when the role and the level were both read from it (PF-36)", () => {
    const html = card(person({ jobTitle: "Vertriebsleiter", role: null, levels: [] }));
    expect(html.split("person.jobTitle")).toHaveLength(2);
    const ranked = rankLeads([person({ jobTitle: "Vertriebsleiter", role: null, levels: [] })], exampleIcp()).ranked[0];
    expect(ranked.reasons.filter((r) => r.fieldPath === "person.jobTitle")).toHaveLength(2);
    // The other fields stay, each once; two different values of one field would both stay.
    const fields = recordFields(ranked.reasons, undefined).map((f) => f.fieldPath);
    expect(fields.filter((f) => f === "person.jobTitle")).toHaveLength(1);
    expect(fields).toEqual([...new Set(fields)]);
    expect(recordFields([{ ...ranked.reasons[0], fieldPath: "company.name", value: "A" }, { ...ranked.reasons[0], fieldPath: "company.name", value: "B" }])).toHaveLength(2);
  });

  it("says nothing of the sort for what the record states itself", () => {
    expect(card(exampleLead())).not.toContain(UI.fromJobTitle);
  });

  it("says so in an exported file, with which point was read", () => {
    const ranked = rankLeads([person({ jobTitle: "Vertriebsleiter", role: null, levels: [] })], exampleIcp()).ranked;
    expect(exportCsv(ranked, "hubspot")).toContain("person.jobTitle: met (Vertriebsleiter, role from job title); person.jobTitle: met (Vertriebsleiter, level from job title)");
  });
});
