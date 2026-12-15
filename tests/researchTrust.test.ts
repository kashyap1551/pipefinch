import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ResearchPanel } from "@/app/results/ResearchPanel";
import { checkBrief, type BriefAnswer } from "@/lib/research/brief";
import { pageLanguage } from "@/lib/research/html";
import { guessLanguage } from "@/lib/research/language";
import { checkSignals, type SignalsAnswer } from "@/lib/research/signals";
import { readSite, type Get, type Page } from "@/lib/research/site";
import { exampleLead } from "./helpers";

// PF-74, "Research you can trust": the fixes for the weak spots of PF-73's three real briefs. Every company and page is invented;
// the sentences repeat the SHAPE of what went wrong.

const HOST = "samplesoft.example.com";
const HOME = `https://${HOST}/`;
const lead = () => {
  const base = exampleLead();
  return { ...base, company: { ...base.company, name: "SampleSoft", domain: HOST } };
};
const sources = { sellerDescription: "We sell an invented support assistant to software companies with many tickets.", lead: lead() };

const page = (text: string, over: Partial<Page> = {}): Page => ({ url: HOME, kind: "home", text, ...over });
const empty: BriefAnswer = { whatTheyDo: [], pains: [], questions: [], openers: [] };
const fact = (text: string, quote: string, url = HOME) => ({ text, quote, url });
const what = (pages: Page[], text: string, quote: string) => checkBrief({ ...empty, whatTheyDo: [fact(text, quote)] }, pages, sources);

describe("1. a fact's numbers and names must stand in its own quote", () => {
  // The year and the town are elsewhere on the site, so the check against all sources lets them through.
  const about = page("SampleSoft began in 2005 in Göppingen.\nToday more than 620,000 customers around the world trust SampleSoft.");
  const QUOTE = "Today more than 620,000 customers around the world trust SampleSoft";

  // PF-75 changed the rule for what the company does: each sentence stands or falls alone, so the first one now stays.
  it("drops a sentence with a year and a town its quote does not hold", () => {
    const { brief, dropped } = what([about], "SampleSoft makes remote access software. It started in 2005 in Göppingen and now serves more than 620,000 customers worldwide.", QUOTE);
    expect(brief?.whatTheyDo.map((f) => f.text)).toEqual(["SampleSoft makes remote access software."]);
    expect(dropped).toHaveLength(1);
    expect(dropped[0]).toContain("2005");
    expect(dropped[0]).toContain("Göppingen");
    expect(dropped[0]).not.toContain("“620,000”");
  });

  it("keeps the sentence that says only what its quote holds, and the company's own name", () => {
    const { brief, dropped } = what([about], "SampleSoft now serves more than 620,000 customers worldwide.", "Today more than 620,000 customers around the world");
    expect(dropped).toEqual([]);
    expect(brief?.whatTheyDo).toHaveLength(1);
  });

  it.each([
    ["Their software is used in Austria.", ["Austria"]],
    ["They work with Invented Partner on remote support.", ["Invented", "Partner"]],
    ["They have 40 offices.", ["40"]],
  ])("%s", (text, missing) => {
    const site = page("SampleSoft has 40 offices in Austria and works with Invented Partner.\nSampleSoft makes remote support software.");
    const { brief, dropped } = what([site], text, "SampleSoft makes remote support software");
    expect(brief).toBeNull();
    for (const word of missing) expect(dropped.join(" ")).toContain(word);
  });

  it("applies to pains and openers too, and leaves the questions alone", () => {
    const site = page("SampleSoft opened in Berlin.\nOur support team answers every ticket by hand.");
    const quote = "Our support team answers every ticket by hand";
    const answer: BriefAnswer = { ...empty, pains: [fact("The team in Berlin may be busy.", quote)], openers: [fact("I saw you have a team in Berlin.", quote)], questions: ["How is Berlin going?"] };
    const { brief, dropped } = checkBrief(answer, [site], sources);
    expect([brief?.pains, brief?.openers]).toEqual([[], []]);
    expect(brief?.questions).toEqual(["How is Berlin going?"]);
    expect(dropped).toHaveLength(2);
  });

  it("knows a place by its other spelling, a number by its other grouping, and passes everyday trade words", () => {
    const site = page("Mehr als 100.000 Unternehmen in Deutschland und München nutzen die Software von SampleSoft mit KI.\nSampleSoft CRM", { lang: "de" });
    const { brief, dropped } = what([site], "Their AI CRM software is used by more than 100,000 companies in Germany and Munich.", "Mehr als 100.000 Unternehmen in Deutschland und München nutzen die Software");
    expect(dropped).toEqual([]);
    expect(brief?.whatTheyDo).toHaveLength(1);
  });
});

const reasons = (type: SignalsAnswer["signals"][number]["type"], quote: string, kind: Page["kind"] = "careers") =>
  checkSignals({ signals: [{ type, quote, url: HOME }] }, [page(quote, { kind })]).signals.map((s) => s.type);

describe("2. only reasons to call now are kept", () => {
  it.each([
    ["other", "Founded in 2012, SampleSoft is now a remote-first company with over 250 people."],
    ["other", "SampleSoft is included in all plans at no extra cost."],
    ["expansion", "Founded in 2012, SampleSoft is now a remote-first company with over 250 people."],
    ["funding", "Our dispatchers plan every route by hand"],
  ] as const)("drops %s: %s", (type, quote) => expect(reasons(type, quote, "about")).toEqual([]));

  it("does not count them as left out for want of a source", () => {
    const quote = "SampleSoft is a form builder for small teams.";
    expect(checkSignals({ signals: [{ type: "other", quote, url: HOME }] }, [page(quote)])).toEqual({ signals: [], dropped: 0 });
  });
});

describe("3. hiring is a reason only when the quote names a role", () => {
  it.each([
    ["hiring", "See open positions"],
    ["hiring", "Join our team and apply today"],
    ["hiring_sales", "Open roles in our sales team"],
    ["hiring", "Wir suchen Verstärkung für unser Team"],
    ["hiring", "Über 1.500 Mitarbeiter arbeiten bei uns, bewirb dich jetzt"],
  ] as const)("drops %s without a role: %s", (type, quote) => expect(reasons(type, quote)).toEqual([]));

  it.each([
    ["hiring_sales", "We are hiring two account executives this spring.", "hiring_sales"],
    ["hiring_sales", "Senior Sales Development Representative (m/f/d)", "hiring_sales"],
    ["hiring_sales", "Wir suchen Vertriebsmitarbeiter für Süddeutschland", "hiring_sales"],
    ["hiring", "We are looking for a night dispatcher in Columbus.", "hiring"],
    ["hiring", "Softwareentwickler:in für unser Produktteam", "hiring"],
    ["hiring", "Head of Customer Support, apply now", "hiring"],
    ["hiring", "Vi söker en utvecklare till vårt team", "hiring"],
    // Not a sales job, but a job: it is a reason all the same, under its own name.
    ["hiring_sales", "We are hiring a warehouse technician.", "hiring"],
  ] as const)("keeps %s: %s", (type, quote, shown) => expect(reasons(type, quote)).toEqual([shown]));

  it("still needs the careers page or a word for hiring", () => {
    expect(reasons("hiring", "Our drivers love their weekends", "about")).toEqual([]);
  });
});

describe("4. pages in another language", () => {
  it.each([
    ["We are hiring two people for our team in the north.", "en"],
    ["Wir suchen Verstärkung für unser Team und freuen uns auf dich.", "de"],
    ["Vi söker en kollega till vårt team och ser fram emot att höra av dig.", "sv"],
    ["Nous recherchons une personne pour notre équipe et nos clients.", "fr"],
    ["See open positions", null],
  ])("reads %j as %s", (text, language) => expect(guessLanguage(text)).toBe(language));

  it("takes the language a page declares, and else reads it from the words", () => {
    expect(pageLanguage('<!doctype html><html class="x" lang="de-DE"><body></body></html>', "")).toBe("de");
    expect(pageLanguage("<html><body></body></html>", "Wir sind für unsere Kunden da und helfen mit der Planung.")).toBe("de");
    expect(pageLanguage("<html><body></body></html>", "Soon")).toBeUndefined();
  });

  it("marks a quote that is not in English, and only that", () => {
    const german = "Wir haben eine neue Software für den Vertrieb vorgestellt.";
    const english = "We launched a new tool for the people who sell.";
    const site = page(`${german}\n${english}`, { lang: "de" });
    const { signals } = checkSignals({ signals: [german, english].map((quote) => ({ type: "new_product" as const, quote, url: HOME })) }, [site]);
    expect(signals.map((s) => [s.quote, s.lang])).toEqual([
      [german, "de"],
      [english, undefined],
    ]);
    const { brief } = what([site], "They launched a new tool.", german);
    expect(brief?.whatTheyDo[0]).toMatchObject({ quote: german, lang: "de" });
  });

  it("says under a quote which language it is in", () => {
    const signal = { type: "new_product" as const, quote: "Neu: SampleSoft Copilot", url: HOME, kind: "news" as const };
    const shown = (lang?: string) =>
      renderToStaticMarkup(
        createElement(ResearchPanel, {
          lead: { ...lead(), source: "csv" as const },
          leadKey: "invented",
          reasons: [],
          state: { busy: false, research: { pages: [], signals: [{ ...signal, ...(lang ? { lang } : {}) }], droppedSignals: 0, brief: null, droppedSentences: 0 } },
          onResearch: () => {},
        }),
      );
    expect(shown("de")).toContain("In German, as they wrote it.");
    expect(shown("de")).toContain('lang="de"');
    expect(shown()).not.toContain("as they wrote it");
  });

  it("gives a short quote the language of its page", () => {
    const site = page("Neu: SampleSoft Copilot", { kind: "news", lang: "de" });
    const { signals } = checkSignals({ signals: [{ type: "new_product", quote: "Neu: SampleSoft Copilot", url: HOME }] }, [site]);
    expect(signals[0].lang).toBe("de");
  });

  it("shows no sentence of a brief that is not in English", () => {
    const quote = "Unsere Disponenten planen jede Route von Hand";
    const site = page(`${quote}.`, { lang: "de" });
    const answer: BriefAnswer = { ...empty, pains: [fact("Die Planung von Hand ist für das Team mit der Zeit zu viel.", quote)], questions: ["Wie planen Sie die Routen und wer ist dafür zuständig?", "Who plans the routes today?"] };
    const { brief, dropped } = checkBrief(answer, [site], sources);
    expect(brief?.pains).toEqual([]);
    expect(brief?.questions).toEqual(["Who plans the routes today?"]);
    expect(dropped).toHaveLength(2);
  });
});

const LONG = "We make invented software for the teams of our customers and we have done so for a while. ".repeat(3);
const html = (title: string, links = "") => `<html><head><title>${title}</title></head><body>${links}<h1>${title}</h1><p>${LONG}</p></body></html>`;
const link = (path: string, words: string) => `<a href="${path}">${words}</a>`;

function website(pages: Record<string, string>) {
  const asked: string[] = [];
  const get: Get = async (url) => {
    asked.push(url.pathname);
    return Object.hasOwn(pages, url.pathname) ? { status: 200, contentType: "text/html", body: pages[url.pathname] } : { status: 404, contentType: "text/html", body: "" };
  };
  return { get, asked };
}
const productOf = async (get: Get) => {
  const read = await readSite(HOST, get);
  return read.ok ? read.pages.filter((p) => p.kind === "product").map((p) => new URL(p.url).pathname) : null;
};

describe("5. a templates or listing page is not the product page", () => {
  it.each(["/templates-category/product", "/products/templates", "/products/add-ons", "/produkte/vorlagen", "/product/category/all"])("skips %s by its address, without opening it", async (listing) => {
    const site = website({ "/": html("SampleSoft", link(listing, "Product") + link("/platform/overview/forms", "Platform")), "/platform/overview/forms": html("Forms"), [listing]: html("Everything") });
    expect(await productOf(site.get)).toEqual(["/platform/overview/forms"]);
    expect(site.asked).not.toContain(listing);
  });

  it("skips a page whose title or heading says it is a page of templates, and takes the next", async () => {
    const site = website({ "/": html("SampleSoft", link("/product", "Product") + link("/platform/forms", "Platform")), "/product": html("Free form templates"), "/platform/forms": html("Forms") });
    expect(await productOf(site.get)).toEqual(["/platform/forms"]);
  });

  it("has no product page when there is no other candidate", async () => {
    const site = website({ "/": html("SampleSoft", link("/templates-category/product", "Product")) });
    expect(await productOf(site.get)).toEqual([]);
  });

  it("asks for three candidates at most", async () => {
    const paths = ["/product", "/products", "/services", "/solutions", "/platform"];
    const site = website({ "/": html("SampleSoft", paths.map((p) => link(p, p.slice(1))).join("")), ...Object.fromEntries(paths.map((p) => [p, html("Vorlagen")])) });
    expect(await productOf(site.get)).toEqual([]);
    expect(site.asked.filter((p) => paths.includes(p))).toHaveLength(3);
  });
});
