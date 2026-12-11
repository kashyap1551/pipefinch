import { describe, expect, it } from "vitest";
import { EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { EXAMPLES } from "@/lib/demo/examples";
import { demoResearch, hasDemoResearch } from "@/lib/demo/research";
import { DEMO_ANSWERS } from "@/lib/demo/researchAnswers";
import { DEMO_SITES } from "@/lib/demo/researchSites";
import { exampleRanking } from "@/app/exampleRanking";
import { pageText } from "@/lib/research/html";
import { quoteOn } from "@/lib/research/quote";
import { fitScore } from "@/lib/research/score";

// PF-73: the demo's saved research. Its pages are invented and its answers written by hand; every sentence must pass the same
// checks as a real answer, so that the demo shows nothing a real run could not.

const US = EXAMPLES.find((e) => e.id === "US")!;
const leads = EXAMPLE_LEADS.US;
const companies = [...new Set(leads.map((l) => l.company.domain!))];

describe("the saved research of the demo", () => {
  it("has pages and an answer for each company of the US example, and for no other", () => {
    expect(companies).toHaveLength(5);
    expect(Object.keys(DEMO_SITES).sort()).toEqual([...companies].sort());
    expect(Object.keys(DEMO_ANSWERS).sort()).toEqual([...companies].sort());
    for (const lead of leads) expect(hasDemoResearch(lead)).toBe(true);
    for (const lead of EXAMPLE_LEADS.UK) expect(hasDemoResearch(lead)).toBe(false);
  });

  it("is never offered for a real lead that carries one of the invented addresses", () => {
    expect(hasDemoResearch({ ...leads[0], source: "csv" })).toBe(false);
  });

  it.each(leads.map((lead) => [lead.person.fullName, lead] as const))("%s: nothing is left out, and every quote is on its page", async (_name, lead) => {
    const research = (await demoResearch(lead, US.description))!;
    expect(research.pages.map((p) => p.kind)).toEqual(["home", "about", "product", "careers", "news"]);
    expect(research.droppedSignals).toBe(0);
    expect(research.droppedSentences).toBe(0);
    expect(research.signals.length).toBeGreaterThan(0);
    // No kind was taken away by the word check.
    const site = DEMO_SITES[lead.company.domain!];
    expect(research.signals.map((s) => s.type)).toEqual(DEMO_ANSWERS[lead.company.domain!].signals.signals.map((s) => s.type));
    const brief = research.brief!;
    expect(brief.questions).toHaveLength(5);
    expect(brief.openers).toHaveLength(2);
    const pages = research.pages.map((p) => ({ ...p, text: pageText(site[new URL(p.url).pathname]) }));
    for (const { quote, url } of [...research.signals, ...brief.whatTheyDo, ...brief.pains, ...brief.openers]) expect(quoteOn(quote, url, pages), quote).not.toBeNull();
  });

  it("gives reasons but no brief to someone who sells something else", async () => {
    const research = (await demoResearch(leads[0], "We sell invented payroll software to dentists in France."))!;
    expect(research.signals.length).toBeGreaterThan(0);
    expect(research.brief).toBeNull();
    expect(research.noBrief).toBe("other_offer");
  });

  it("is made of invented companies only", () => {
    for (const host of Object.keys(DEMO_SITES)) {
      expect(host).toMatch(/\.example\.(com|org|net)$/);
      for (const page of Object.values(DEMO_SITES[host])) expect(page).toContain("This company is invented.");
    }
  });

  it.each([
    // Matches everything (7), hires for sales (+2) and is growing (+1).
    ["Alex Sample", 10],
    // Matches everything (7) and has something new (+1); hiring that is not sales earns nothing.
    ["Taylor Example", 8],
  ])("scores %s %i out of 10, every time", async (name, expected) => {
    const found = exampleRanking().ranked.find((r) => r.lead.person.fullName === name)!;
    const research = (await demoResearch(found.lead, US.description))!;
    const once = fitScore(found.reasons, research.signals);
    expect(fitScore(found.reasons, research.signals)).toEqual(once);
    expect(once.score).toBe(expected);
  });
});
