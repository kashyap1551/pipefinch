import { describe, expect, it } from "vitest";
import { checkBrief, type BriefAnswer } from "@/lib/research/brief";
import { quoteOn, type Refusal } from "@/lib/research/quote";
import { checkSignals, type SignalsAnswer } from "@/lib/research/signals";
import type { Page } from "@/lib/research/site";
import { exampleLead } from "./helpers";

// PF-77, "Fix the three check faults" that PF-76's real run showed. The German sentences are the company's public words from that
// run; the pages, addresses and everything else are invented.

const HOST = "samplesoft.example.com";
const HOME = `https://${HOST}/`;
const lead = () => {
  const base = exampleLead();
  return { ...base, company: { ...base.company, name: "TeamViewer", domain: HOST } };
};
const sources = { sellerDescription: "We sell an invented support assistant to software companies with many tickets.", lead: lead() };
const empty: BriefAnswer = { whatTheyDo: [], pains: [], questions: [], openers: [] };
const page = (text: string): Page => ({ url: HOME, kind: "home", text });

function judged(part: "whatTheyDo" | "pains", text: string, quote: string, pageText = quote) {
  const refused: Refusal[] = [];
  const { brief } = checkBrief({ ...empty, [part]: [{ text, quote, url: HOME }] }, [page(pageText)], sources, (r) => refused.push(r));
  return { shown: brief?.[part] ?? [], refused };
}

describe("1. German launch words", () => {
  const reasons = (quote: string) => checkSignals({ signals: [{ type: "new_product", quote, url: HOME } satisfies SignalsAnswer["signals"][number]] }, [page(quote)], "TeamViewer").signals.map((s) => s.type);

  it.each(["TeamViewer DEX Essentials ist da", "Die Invented Funktionen sind da!", "Invented Remote ist jetzt verfügbar.", "Neu: Invented Remote für Teams"])("counts %s", (quote) => {
    expect(reasons(quote)).toEqual(["new_product"]);
  });

  it.each(["Unser Invented Team ist da für Sie", "Wir sind da, wenn Sie uns brauchen", "Unser Support ist da, um Ihnen zu helfen", "Unser Invented Team ist dabei"])("does not count %s", (quote) => {
    expect(reasons(quote)).toEqual([]);
  });
});

describe("2. a word about the company that its own quote backs is no claim about the offer", () => {
  const QUOTE = "TeamViewers Digital-Workplace-Plattform ermöglicht effizientes, digitales Arbeiten durch die Optimierung und Automatisierung von Prozessen.";
  const TEXT = "TeamViewer's platform is meant to help people work digitally by improving and automating processes.";

  it("keeps “automating” over a quote that says “Automatisierung”", () => {
    expect(judged("whatTheyDo", TEXT, QUOTE).shown.map((f) => f.text)).toEqual([TEXT]);
    expect(judged("pains", TEXT, QUOTE).shown).toHaveLength(1);
  });

  it("still drops it when the quote says nothing of the kind", () => {
    const other = "TeamViewers Plattform ermöglicht effizientes, digitales Arbeiten für alle Teams.";
    const { shown, refused } = judged("whatTheyDo", TEXT, other);
    expect(shown).toEqual([]);
    expect(refused[0].rule).toContain("automating");
  });

  it("backs only the word the quote says, not any other claim word", () => {
    const { shown, refused } = judged("whatTheyDo", "TeamViewer's platform is seamless.", QUOTE);
    expect(shown).toEqual([]);
    expect(refused[0].rule).toContain("seamless");
  });
});

describe("3. a long quote for what the company does is cut, not refused", () => {
  const LONG =
    "Was 2005 in Göppingen bei Stuttgart als Software für den Fernzugriff auf Computer begann, um Dienstreisen zu vermeiden und Produktivität zu steigern, entwickelte sich schnell zum branchenweiten Inbegriff von Fernwartung und IT-Support und wird von hunderten Millionen Menschen weltweit zur Unterstützung bei IT-Problemen genutzt.";
  const FIRST = "Was 2005 in Göppingen bei Stuttgart als Software für den Fernzugriff auf Computer begann";

  it.each(["TeamViewer began as software for remote access to computers.", "TeamViewer began in 2005 as software for remote access to computers."])("keeps: %s", (text) => {
    expect(LONG.length).toBeGreaterThan(300);
    const { shown, refused } = judged("whatTheyDo", text, LONG);
    expect(refused).toEqual([]);
    expect(shown.map(({ quote, lang }) => ({ quote, lang }))).toEqual([{ quote: FIRST, lang: "de" }]);
    expect(quoteOn(shown[0].quote, HOME, [page(LONG)])).not.toBeNull();
  });

  it("keeps the part that holds the fact, not the first one", () => {
    const { shown } = judged("whatTheyDo", "TeamViewer is used for IT support by millions of people.", LONG);
    expect(shown[0]?.quote).toMatch(/^entwickelte sich .* IT-Problemen genutzt\.$/);
  });

  it("refuses it when too little of the sentence can be found in any part: code cannot then tell which part holds it", () => {
    for (const text of ["TeamViewer makes software.", "TeamViewer helps people who work from home."]) {
      const { shown, refused } = judged("whatTheyDo", text, LONG);
      expect(shown).toEqual([]);
      expect(refused[0].rule).toBe("The quote is longer than a passage.");
    }
  });

  it("refuses it when the long quote is not on the page word for word, though its first part is", () => {
    const { shown, refused } = judged("whatTheyDo", "TeamViewer began as software for remote access to computers.", LONG, `${FIRST}, und dann kam etwas anderes.`);
    expect(shown).toEqual([]);
    expect(refused).toHaveLength(1);
  });

  it("does not let a cut bring in a number or a name the long quote did not hold", () => {
    expect(judged("whatTheyDo", "TeamViewer began in 2007 as software for remote access to computers.", LONG).shown).toEqual([]);
  });

  it("is for what the company does only: a pain with a long quote is still refused", () => {
    const { shown, refused } = judged("pains", "Software for computers may bring many tickets.", LONG);
    expect(shown).toEqual([]);
    expect(refused[0].rule).toBe("The quote is longer than a passage.");
  });
});
