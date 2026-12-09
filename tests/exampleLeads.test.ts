import { describe, expect, it, vi } from "vitest";
import { ALL_EXAMPLE_LEADS, EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { EXAMPLES, type Example } from "@/lib/demo/examples";
import { DEMO_LEADS } from "@/lib/demo/leads";
import { formToIcp, proposalToForm } from "@/lib/icp/form";
import { loadLeads } from "@/lib/leads/source";
import { leadSchema, type Lead } from "@/lib/leads/types";
import { COUNTRIES, INDUSTRIES } from "@/lib/leads/vocab";
import { rankLeads, type Fit } from "@/lib/ranking/rank";
import { exampleIcp } from "./helpers";

// The invented leads made for each of the five demo examples, one market each, ranked against that example's fixed profile.

const profileOf = (id: Example["id"]) => {
  const read = formToIcp(proposalToForm(EXAMPLES.find((e) => e.id === id)!.proposal));
  if (!read.ok) throw new Error(id);
  return read.icp;
};

const ids = EXAMPLES.map((e) => e.id);
const EXAMPLE_DOMAIN = /(^|\.)example\.(com|org|net)$/;

const BANDS: Record<Example["id"], Record<string, Fit>> = {
  US: { "Alex Sample": "high", "Taylor Example": "high", "Casey Demo": "medium", "Morgan Test": "medium", "Jamie Sample": "medium", "Riley Example": "low", "Drew Sample": "low", "Avery Test": "low" },
  UK: { "Jordan Example": "high", "Sam Sample": "high", "Charlie Test": "medium", "Ellis Example": "medium", "Frankie Sample": "medium", "Harper Demo": "low", "Kit Example": "low", "Rowan Test": "low" },
  IN: { "Riya Sample": "high", "Arjun Example": "high", "Priya Test": "medium", "Vikram Sample": "medium", "Neha Example": "medium", "Karan Demo": "low", "Anika Sample": "low", "Rohan Test": "low" },
  SE: { "Lars Exempel": "high", "Astrid Test": "high", "Nils Exempel": "medium", "Karin Sample": "medium", "Johan Exempel": "medium", "Sofia Test": "low", "Erik Demo": "low", "Linnea Sample": "low" },
  DE: { "Max Muster": "high", "Lena Beispiel": "high", "Tom Muster": "medium", "Paula Beispiel": "medium", "Jonas Muster": "medium", "Sarah Beispiel": "low", "Leon Muster": "low", "Emma Beispiel": "low" },
};

/**
 * In each set one person's company has its headquarters outside the profile's countries. Until PF-68 that person's job title also named
 * a country the profile asks for ("Operations Director, United States"); a recruiter read that as a mistake in the data. Two titles still
 * do, because the reviewer-read email drafts quote them (lib/demo/preparedDrafts.json) and a new draft run is closed.
 */
const ELSEWHERE: Record<Example["id"], { name: string; titleSays: string | null; hq: string }> = {
  US: { name: "Morgan Test", titleSays: null, hq: "canada" },
  UK: { name: "Ellis Example", titleSays: null, hq: "france" },
  IN: { name: "Vikram Sample", titleSays: "India", hq: "singapore" },
  SE: { name: "Karin Sample", titleSays: null, hq: "finland" },
  DE: { name: "Paula Beispiel", titleSays: "Austria", hq: "italy" },
};

/** In each set one record states no role and no level: both are read from the job title. */
const TITLE_ONLY: Record<Example["id"], string> = { US: "Taylor Example", UK: "Sam Sample", IN: "Arjun Example", SE: "Astrid Test", DE: "Lena Beispiel" };

/** The pairs of a person and a company the round names, one per market. */
const NAMED: Record<Example["id"], [person: string, company: string]> = {
  US: ["Alex Sample", "Sample Freight Inc."],
  UK: ["Jordan Example", "Example Foods Ltd"],
  IN: ["Riya Sample", "Demo Fintech Pvt Ltd"],
  SE: ["Lars Exempel", "Exempel Energi AB"],
  DE: ["Max Muster", "Muster Maschinenbau GmbH"],
};

const byName = (leads: readonly Lead[], name: string) => leads.find((l) => l.person.fullName === name)!;

describe.each(ids)("the invented leads for %s", (id) => {
  const leads = EXAMPLE_LEADS[id];
  const profile = profileOf(id);
  const ranking = rankLeads(leads, profile);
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

  it("are mostly in the example's own market", () => {
    const home = leads.filter((l) => (profile.hqCountries as string[]).includes(l.company.hqCountry!));
    expect(home.length).toBeGreaterThanOrEqual(6);
  });

  it("hold the person and company named for this market, as a High fit", () => {
    const [person, company] = NAMED[id];
    expect(byName(leads, person).company.name).toBe(company);
    expect(ranked(person).fit).toBe("high");
  });

  it("land in the expected bands: 2 High, 3 Medium, 3 Low, none left out", () => {
    expect(ranking.excluded).toEqual([]);
    expect(Object.fromEntries(ranking.ranked.map((r) => [r.lead.person.fullName, r.fit]))).toEqual(BANDS[id]);
    expect(ranking.ranked.map((r) => r.fit)).toEqual(["high", "high", "medium", "medium", "medium", "low", "low", "low"]);
  });

  it("have one person whose title names a country the headquarters are not in, judged by the headquarters", () => {
    const { name, titleSays, hq } = ELSEWHERE[id];
    const lead = byName(leads, name);
    if (titleSays) expect(lead.person.jobTitle).toContain(titleSays);
    expect(lead.company.hqCountry).toBe(hq);
    expect(ranked(name).fit).toBe("medium");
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
  it("have job titles that name no country, but the two that a prepared draft quotes", () => {
    const quoted = ["Vikram Sample", "Paula Beispiel"];
    const countryWords = (COUNTRIES as readonly string[]).map((c) => c.toLowerCase());
    for (const lead of ALL_EXAMPLE_LEADS.filter((l) => !quoted.includes(l.person.fullName))) {
      const title = (lead.person.jobTitle ?? "").toLowerCase();
      expect(countryWords.filter((country) => new RegExp(`(^|[^a-z])${country}([^a-z]|$)`).test(title)), `${lead.person.fullName}: "${lead.person.jobTitle}"`).toEqual([]);
    }
  });

  it("are the five sets, 40 people", () => {
    expect(ALL_EXAMPLE_LEADS).toEqual(ids.flatMap((id) => EXAMPLE_LEADS[id]));
    expect(ALL_EXAMPLE_LEADS).toHaveLength(40);
  });

  it("never share a name", () => {
    const names = [...DEMO_LEADS, ...ALL_EXAMPLE_LEADS].map((l) => l.person.fullName);
    expect(new Set(names).size).toBe(names.length);
  });

  it("write profile addresses in plain letters", () => {
    expect(byName(EXAMPLE_LEADS.US, "Alex Sample").person.linkedinUrl).toBe("https://linkedin.example.com/in/demo-alex-sample");
    expect(byName(EXAMPLE_LEADS.DE, "Max Muster").person.linkedinUrl).toBe("https://linkedin.example.com/in/demo-max-muster");
  });
});

describe("which demo leads are shown", () => {
  const off = { dataEnabled: false, aiEnabled: false, ownKeysEnabled: false };

  it("is the example's own set when one is named, else the leads of all five markets", async () => {
    expect(await loadLeads(off, undefined, "SE")).toEqual({ mode: "demo", leads: EXAMPLE_LEADS.SE });
    expect(await loadLeads(off)).toEqual({ mode: "demo", leads: ALL_EXAMPLE_LEADS });
  });

  it("never replaces a live search", async () => {
    const live = vi.fn(async () => [] as Lead[]);
    expect(await loadLeads({ ...off, dataEnabled: true }, live, "SE")).toEqual({ mode: "live", leads: [] });
  });

  it("can be named to POST /api/search, and only the five examples", async () => {
    const { POST } = await import("@/app/api/search/route");
    const ask = (body: unknown) => POST(new Request("http://localhost/api/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
    const body = await (await ask({ icp: profileOf("UK"), size: 20, demoSet: "UK" })).json();
    expect(body.mode).toBe("demo");
    expect(body.ranked.map((r: { lead: Lead }) => r.lead.person.fullName).sort()).toEqual(Object.keys(BANDS.UK).sort());
    expect((await ask({ icp: exampleIcp(), size: 20, demoSet: "T2" })).status).toBe(400);
  });
});
