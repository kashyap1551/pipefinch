import { describe, expect, it } from "vitest";
import { checkBrief, type BriefAnswer } from "@/lib/research/brief";
import { readResearchInstructions } from "@/lib/research/instructions";
import { quoteOn, type Refusal } from "@/lib/research/quote";
import { checkSignals, type SignalsAnswer } from "@/lib/research/signals";
import { readSite, type Get, type Page } from "@/lib/research/site";
import { exampleLead } from "./helpers";

// PF-76, "Fix the menu rule". PF-75's real run threw away a partnership headline that a company shows inside its menu. The
// headline and the sentences below are the public words of that run; the pages, addresses and everything else are invented.

const HOST = "samplesoft.example.com";
const HOME = `https://${HOST}/`;
const lead = () => {
  const base = exampleLead();
  return { ...base, company: { ...base.company, name: "TeamViewer", domain: HOST } };
};
const sources = { sellerDescription: "We sell an invented support assistant to software companies with many tickets.", lead: lead() };
const empty: BriefAnswer = { whatTheyDo: [], pains: [], questions: [], openers: [] };
const HEADLINE = "NEWS TeamViewer und Bechtle schließen Partnerschaft für TeamViewer ONE Vertrieb";
const LABEL = "Help center Find quick answers";
const LONG = "We make invented software for the teams of our customers and we have done so for a while. ".repeat(3);

async function pagesWithMenu(menu: string): Promise<Page[]> {
  const site: Record<string, string> = { "/": `<html><body>${menu}<p>${LONG}</p><a href="/about">About</a></body></html>`, "/about": `<html><body>${menu}<p>About us. ${LONG}</p></body></html>` };
  const get: Get = async (url) => (Object.hasOwn(site, url.pathname) ? { status: 200, contentType: "text/html", body: site[url.pathname] } : { status: 404, contentType: "text/html", body: "" });
  const read = await readSite(HOST, get);
  if (!read.ok) throw new Error(read.why);
  return read.pages;
}

const MENU = `<nav><a href="/help"><span>Help center</span> <span>Find quick answers</span></a><a href="/news/1"><span>NEWS</span> <span>TeamViewer und Bechtle schließen Partnerschaft für TeamViewer ONE Vertrieb</span></a></nav>`;

describe("1. only short menu text is a label", () => {
  it("keeps a headline shown inside a menu on every page", async () => {
    const pages = await pagesWithMenu(MENU);
    expect(quoteOn(HEADLINE, HOME, pages)).not.toBeNull();
    const { signals } = checkSignals({ signals: [{ type: "partnership", quote: HEADLINE, url: HOME }] }, pages, "TeamViewer");
    expect(signals.map((s) => s.type)).toEqual(["partnership"]);
  });

  it("still refuses the short label beside it, and a part of it", async () => {
    const pages = await pagesWithMenu(MENU);
    expect(quoteOn(LABEL, HOME, pages)).toBeNull();
    expect(quoteOn("Find quick answers", HOME, pages)).toBeNull();
  });

  it.each([
    ["eight words are a label", "Read how our teams answer every question quickly", null],
    ["nine are not", "Read how our teams answer every single question quickly", HOME],
  ])("%s", async (_name, text, url) => {
    const pages = await pagesWithMenu(`<nav><a href="/x">${text}</a></nav>`);
    expect(quoteOn(text, HOME, pages)?.url ?? null).toBe(url);
  });
});

describe("2. every refused quote is kept, with the rule that refused it", () => {
  const page: Page = { url: HOME, kind: "home", text: "Today more than 620,000 customers trust us.\nSee open positions\nHelp center Find quick answers", labels: [LABEL] };

  it("says why each reason to call was refused", () => {
    const refused: Refusal[] = [];
    const given: SignalsAnswer["signals"] = [
      { type: "funding", quote: "We raised a large sum this year", url: HOME },
      { type: "new_product", quote: LABEL, url: HOME },
      { type: "hiring", quote: "See open positions", url: HOME },
      { type: "other", quote: "Today more than 620,000 customers trust us.", url: HOME },
      { type: "expansion", quote: "trust us", url: HOME },
    ];
    checkSignals({ signals: given }, [page], "TeamViewer", (r) => refused.push(r));
    expect(refused.map((r) => [r.part, r.quote])).toEqual(given.map((s) => ["reason to call", s.quote]));
    const rules = refused.map((r) => r.rule);
    expect(rules[0]).toMatch(/not on the page/);
    expect(rules[1]).toMatch(/menu label/);
    expect(rules[2]).toMatch(/role/);
    expect(rules[3]).toMatch(/not a reason/);
    expect(rules[4]).toMatch(/too short/);
  });

  it("says why each quote of the brief was refused, with its sentence", () => {
    const refused: Refusal[] = [];
    // PF-75's run lost this sentence and did not keep its quote.
    const sentence = "TeamViewer began in 2005 as software for remote access to computers.";
    const quote = "Since 2005 we have built software for remote access";
    const openers = [{ text: "I saw you started in 2005.", quote: "Today more than 620,000 customers trust us", url: HOME }];
    checkBrief({ ...empty, whatTheyDo: [{ text: sentence, quote, url: HOME }], openers }, [page], sources, (r) => refused.push(r));
    expect(refused[0]).toMatchObject({ part: "what they do", quote, url: HOME, sentence });
    expect(refused[0].rule).toMatch(/not on the page/);
    expect(refused[1]).toMatchObject({ part: "opener", quote: openers[0].quote });
    expect(refused[1].rule).toContain("2005");
  });
});

describe("3. two facts joined in one sentence", () => {
  const QUOTE = "Today more than 620,000 customers around the world trust TeamViewer";
  const page: Page = { url: HOME, kind: "home", text: `${QUOTE}.` };
  const what = (text: string) => checkBrief({ ...empty, whatTheyDo: [{ text, quote: QUOTE, url: HOME }] }, [page], sources);
  const told = (text: string) => what(text).brief?.whatTheyDo.map((f) => f.text) ?? [];

  it.each([
    "TeamViewer makes software for remote access and IT support, and it started in 2005.",
    "TeamViewer makes software for remote access and IT support and it started in 2005.",
    "It started in 2005, and TeamViewer makes software for remote access and IT support.",
    "TeamViewer makes software for remote access and IT support; it started in 2005.",
  ])("keeps the part its quote does not speak against: %s", (text) => {
    expect(told(text)).toEqual(["TeamViewer makes software for remote access and IT support."]);
    expect(what(text).dropped).toHaveLength(1);
    expect(what(text).dropped[0]).toContain("2005");
  });

  it.each([
    // The second half has no subject of its own: it is not a fact that stands alone.
    "TeamViewer makes software for remote access and was founded in 2005.",
    // "IT" is not "it".
    "TeamViewer makes software for remote access and IT support since 2005.",
    "In 2005, it started as software for remote access.",
  ])("does not cut what is not two facts: %s", (text) => expect(told(text)).toEqual([]));

  it("leaves a sentence that passes as it is", () => {
    const text = "TeamViewer makes software for remote access, and it serves many teams.";
    expect(told(text)).toEqual([text]);
  });
});

describe("4. a pain is the company's own", () => {
  it("is what the AI is asked for", () => {
    expect(readResearchInstructions("brief")).toContain("not its customers'");
  });
});
