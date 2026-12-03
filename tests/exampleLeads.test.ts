import { describe, expect, it, vi } from "vitest";
import { EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { EXAMPLES, type Example } from "@/lib/demo/examples";
import { DEMO_LEADS } from "@/lib/demo/leads";
import { formToIcp, proposalToForm } from "@/lib/icp/form";
import { loadLeads } from "@/lib/leads/source";
import { leadSchema, type Lead } from "@/lib/leads/types";
import { COUNTRIES, INDUSTRIES } from "@/lib/leads/vocab";
import { rankLeads, type Fit } from "@/lib/ranking/rank";
import { exampleIcp } from "./helpers";

// The invented leads made for each of the five examples, ranked against that example's fixed profile.

const profileOf = (id: Example["id"]) => {
  const read = formToIcp(proposalToForm(EXAMPLES.find((e) => e.id === id)!.proposal));
  if (!read.ok) throw new Error(id);
  return read.icp;
};

const ids = EXAMPLES.map((e) => e.id);
const EXAMPLE_DOMAIN = /(^|\.)example\.(com|org|net)$/;

const BANDS: Record<Example["id"], Record<string, Fit>> = {
  T1: { "Anja Muster": "high", "Bruno Probe": "high", "Clara Sample": "medium", "Dario Esempio": "medium", "Emil Testmann": "medium", "Frieda Beispiel": "low", "Gustav Musterbach": "low", "Hanna Samplemann": "low" },
  T2: { "Ida Beispiel": "high", "Jakob Muster": "high", "Klara Sample": "medium", "Lorenz Probe": "medium", "Marta Testfeld": "medium", "Nils Beispielmann": "low", "Oda Musterfrau": "low", "Piet Voorbeeld": "low" },
  T3: { "Quentin Exemple": "high", "Rocío Ejemplo": "high", "Stefan Muster": "medium", "Théa Exemple": "medium", "Ugo Esempio": "medium", "Vera Beispiel": "low", "Willi Testmann": "low", "Xaver Sample": "low" },
  T4: { "Yara Beispiel": "high", "Anders Exempel": "high", "Birte Eksempel": "medium", "Casper Voorbeeld": "medium", "Dörte Muster": "medium", "Erik Exempel": "low", "Fanny Sample": "low", "Gilles Exemple": "low" },
  T5: { "Henrik Beispiel": "high", "Imogen Sample": "high", "Janusz Przykład": "medium", "Kasia Przykład": "medium", "Lotte Voorbeeld": "medium", "Mats Muster": "low", "Nora Testfeld": "low", "Oskar Probe": "low" },
};

/** In each set one person works in another country than the company's headquarters; only the job title can say so. */
const ELSEWHERE: Record<Example["id"], { name: string; titleSays: string; hq: string; fit: Fit }> = {
  T1: { name: "Dario Esempio", titleSays: "Austria", hq: "italy", fit: "medium" },
  T2: { name: "Lorenz Probe", titleSays: "Austria", hq: "netherlands", fit: "medium" },
  T3: { name: "Stefan Muster", titleSays: "Italy", hq: "austria", fit: "medium" },
  T4: { name: "Casper Voorbeeld", titleSays: "Norway", hq: "netherlands", fit: "medium" },
  T5: { name: "Kasia Przykład", titleSays: "Poland", hq: "belgium", fit: "medium" },
};

/** In each set one record states no role and no level: both are read from the job title. */
const TITLE_ONLY: Record<Example["id"], string> = { T1: "Bruno Probe", T2: "Jakob Muster", T3: "Rocío Ejemplo", T4: "Anders Exempel", T5: "Imogen Sample" };

const byName = (leads: readonly Lead[], name: string) => leads.find((l) => l.person.fullName === name)!;

describe.each(ids)("the invented leads for %s", (id) => {
  const leads = EXAMPLE_LEADS[id];
  const ranking = rankLeads(leads, profileOf(id));
  const ranked = (name: string) => ranking.ranked.find((r) => r.lead.person.fullName === name)!;

  it("are 8 valid demo leads at invented companies on example domains", () => {
    expect(leads).toHaveLength(8);
    for (const lead of leads) {
      expect(leadSchema.safeParse(lead).success, lead.person.fullName).toBe(true);
      expect(lead.source).toBe("demo");
      expect(lead.email).toBeUndefined();
      expect(lead.company.domain).toMatch(EXAMPLE_DOMAIN);
      if (lead.person.linkedinUrl) expect(new URL(lead.person.linkedinUrl).hostname).toBe("linkedin.example.com");
      expect(INDUSTRIES as readonly string[]).toContain(lead.company.industry);
      expect(COUNTRIES as readonly string[]).toContain(lead.company.hqCountry);
    }
  });

  it("land in the expected bands: 2 High, 3 Medium, 3 Low, none left out", () => {
    expect(ranking.excluded).toEqual([]);
    expect(Object.fromEntries(ranking.ranked.map((r) => [r.lead.person.fullName, r.fit]))).toEqual(BANDS[id]);
    expect(ranking.ranked.map((r) => r.fit)).toEqual(["high", "high", "medium", "medium", "medium", "low", "low", "low"]);
  });

  it("have one person whose job is in another country than the headquarters, judged by the headquarters", () => {
    const { name, titleSays, hq, fit } = ELSEWHERE[id];
    const lead = byName(leads, name);
    expect(lead.person.jobTitle).toContain(titleSays);
    expect(lead.company.hqCountry).toBe(hq);
    expect(ranked(name).fit).toBe(fit);
    expect(ranked(name).reasons.find((r) => r.criterion === "hqCountry")).toEqual({ criterion: "hqCountry", outcome: "not met", fieldPath: "company.hqCountry", value: hq });
  });

  it("have one record without a role, whose role is read from the title", () => {
    const name = TITLE_ONLY[id];
    expect(leads.filter((l) => l.person.role === null).map((l) => l.person.fullName)).toEqual([name]);
    expect(byName(leads, name).person.levels).toEqual([]);
    expect(ranked(name).reasons.find((r) => r.criterion === "role")).toMatchObject({ outcome: "met", fieldPath: "person.jobTitle", inferred: true });
  });
});

describe("all invented leads together", () => {
  it("never share a name", () => {
    const names = [...DEMO_LEADS, ...ids.flatMap((id) => EXAMPLE_LEADS[id])].map((l) => l.person.fullName);
    expect(new Set(names).size).toBe(names.length);
  });

  it("write profile addresses in plain letters", () => {
    expect(byName(EXAMPLE_LEADS.T5, "Janusz Przykład").person.linkedinUrl).toBe("https://linkedin.example.com/in/demo-janusz-przyklad");
    expect(byName(EXAMPLE_LEADS.T3, "Rocío Ejemplo").person.linkedinUrl).toBe("https://linkedin.example.com/in/demo-rocio-ejemplo");
  });
});

describe("which demo leads are shown", () => {
  const off = { dataEnabled: false, aiEnabled: false, ownKeysEnabled: false };

  it("is the example's own set when one is named, else the general 20", async () => {
    expect(await loadLeads(off, undefined, "T3")).toEqual({ mode: "demo", leads: EXAMPLE_LEADS.T3 });
    expect(await loadLeads(off)).toEqual({ mode: "demo", leads: DEMO_LEADS });
  });

  it("never replaces a live search", async () => {
    const live = vi.fn(async () => [] as Lead[]);
    expect(await loadLeads({ ...off, dataEnabled: true }, live, "T3")).toEqual({ mode: "live", leads: [] });
  });

  it("can be named to POST /api/search, and only T1 to T5", async () => {
    const { POST } = await import("@/app/api/search/route");
    const ask = (body: unknown) => POST(new Request("http://localhost/api/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
    const body = await (await ask({ icp: profileOf("T2"), size: 20, demoSet: "T2" })).json();
    expect(body.mode).toBe("demo");
    expect(body.ranked.map((r: { lead: Lead }) => r.lead.person.fullName).sort()).toEqual(Object.keys(BANDS.T2).sort());
    expect((await ask({ icp: exampleIcp(), size: 20, demoSet: "T9" })).status).toBe(400);
  });
});
