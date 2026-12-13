import { describe, expect, it } from "vitest";
import { checkBrief, type BriefAnswer } from "@/lib/research/brief";
import { labelsOf } from "@/lib/research/html";
import { readResearchInstructions } from "@/lib/research/instructions";
import { quoteOn } from "@/lib/research/quote";
import { checkSignals, type SignalsAnswer } from "@/lib/research/signals";
import { readSite, type Get, type Page } from "@/lib/research/site";
import { exampleLead } from "./helpers";

// PF-75, "One fact per sentence". Every company and page is invented; the sentences repeat the SHAPE of what PF-74's real run lost
// or let through.

const HOST = "samplesoft.example.com";
const HOME = `https://${HOST}/`;
const lead = () => {
  const base = exampleLead();
  return { ...base, company: { ...base.company, name: "SampleSoft", domain: HOST } };
};
const sources = { sellerDescription: "We sell an invented support assistant to software companies with many tickets.", lead: lead() };
const empty: BriefAnswer = { whatTheyDo: [], pains: [], questions: [], openers: [] };

describe("1. a bad number cannot take a good fact with it", () => {
  const QUOTE = "Today more than 620,000 customers around the world trust SampleSoft";
  const page: Page = { url: HOME, kind: "home", text: `SampleSoft began in 2005.\n${QUOTE}.\nRemote access and IT support for every team.` };
  const what = (text: string) => checkBrief({ ...empty, whatTheyDo: [{ text, quote: QUOTE, url: HOME }] }, [page], sources);

  it("keeps the sentence about remote access and IT support, and drops the one with 2005", () => {
    const { brief, dropped } = what("SampleSoft makes software for remote access and IT support. It started in 2005 and today serves businesses of many sizes.");
    expect(brief?.whatTheyDo.map((f) => f.text)).toEqual(["SampleSoft makes software for remote access and IT support."]);
    expect(dropped).toHaveLength(1);
    expect(dropped[0]).toContain("2005");
    expect(dropped[0]).not.toContain("remote access");
  });

  it("does not cut a sentence in two at a short form", () => {
    const text = "SampleSoft makes tools for teams, e.g. Remote access and IT support.";
    expect(what(text).brief?.whatTheyDo[0].text).toBe(text);
  });

  it("still drops an opener as a whole: its second sentence leans on its first", () => {
    const answer = { ...empty, openers: [{ text: "I saw you started in 2005. How has that shaped your support?", quote: QUOTE, url: HOME }] };
    expect(checkBrief(answer, [page], sources).brief).toBeNull();
  });

  it("asks the AI for one fact per sentence", () => {
    expect(readResearchInstructions("brief")).toContain("one fact");
  });
});

const LONG = "We make invented software for the teams of our customers and we have done so for a while. ".repeat(3);
const LABEL = "Help center Find quick answers";

/** A site whose every page has the same menu, written as `menu` says. */
async function pagesOf(menu: string, extra: Record<string, string> = {}): Promise<Page[]> {
  const site: Record<string, string> = {
    "/": `<html><body>${menu}<p>${LONG}</p><a href="/about">About</a>${extra["/"] ?? ""}</body></html>`,
    "/about": `<html><body>${menu}<p>About us. ${LONG}</p>${extra["/about"] ?? ""}</body></html>`,
  };
  const get: Get = async (url) => (Object.hasOwn(site, url.pathname) ? { status: 200, contentType: "text/html", body: site[url.pathname] } : { status: 404, contentType: "text/html", body: "" });
  const read = await readSite(HOST, get);
  if (!read.ok) throw new Error(read.why);
  return read.pages;
}

describe("2. a menu or navigation label is never a quote", () => {
  const item = `<a href="/help"><span>Help center</span> <span>Find quick answers</span></a>`;

  it.each([
    ["in a <nav>", `<nav>${item}</nav>`],
    ["in a <menu>", `<menu><li>${item}</li></menu>`],
    ['in a block marked role="navigation"', `<div role="navigation"><div>${item}</div></div>`],
    ["a title and a line in a menu, outside any link", `<nav><div><b>Help center</b><p>Find quick answers</p></div></nav>`],
    ["a short link on every page, in no menu element", `<div>${item}</div>`],
  ])("%s", async (_name, menu) => {
    const pages = await pagesOf(menu);
    expect(quoteOn(LABEL, HOME, pages)).toBeNull();
    expect(quoteOn("Find quick answers", HOME, pages)).toBeNull();
    const { brief } = checkBrief({ ...empty, pains: [{ text: "Their help center may be hard to keep current.", quote: LABEL, url: HOME }] }, pages, sources);
    expect(brief).toBeNull();
  });

  it("nor are several labels read together", async () => {
    const pages = await pagesOf(`<nav><a href="/a">Our products</a> <a href="/b">All solutions</a> <a href="/c">Pricing plans</a></nav>`);
    expect(quoteOn("Our products All solutions Pricing plans", HOME, pages)).toBeNull();
  });

  it("keeps a sentence that merely holds a menu's words", async () => {
    const sentence = "Our help center now answers in eleven languages";
    const pages = await pagesOf(`<nav><a href="/help">Help center</a></nav>`, { "/": `<p>${sentence}.</p>` });
    expect(quoteOn(sentence, HOME, pages)).not.toBeNull();
  });

  it("keeps a headline that is a link, and a short link that stands on one page only", async () => {
    const headline = "SampleSoft and Invented Partner start a partnership for remote support";
    const job = "Senior Account Executive";
    const pages = await pagesOf("", { "/": `<a href="/n">${headline}</a>`, "/about": `<a href="/j">${job}</a>` });
    expect(quoteOn(headline, HOME, pages)).not.toBeNull();
    expect(quoteOn(job, `${HOME}about`, pages)).not.toBeNull();
  });

  it("reads menus and links apart from the text", () => {
    expect(labelsOf(`<nav><ul><li><a href="/a">Help center</a></li></ul></nav><p>Body <button>Start free</button></p>`)).toEqual({ menu: ["Help center", "Help center"], links: ["Help center", "Start free"] });
  });

  it("is not slowed down by menus that never close", () => {
    const started = Date.now();
    labelsOf("<nav><a href=x>".repeat(40_000));
    expect(Date.now() - started).toBeLessThan(2000);
  });
});

const reasons = (type: SignalsAnswer["signals"][number]["type"], quote: string) =>
  checkSignals({ signals: [{ type, quote, url: HOME }] }, [{ url: HOME, kind: "home", text: quote }], "SampleSoft").signals.map((s) => s.type);

describe("3. a launch or a new integration is a reason to call", () => {
  it.each([
    ["new_product", "Connect Claude, ChatGPT, or any MCP-ready assistant to your SampleSoft account."],
    ["new_product", "SampleSoft now integrates with Invented Chat."],
    ["new_product", "We launched Copilot, our new assistant for support teams."],
    ["partnership", "SampleSoft now works with Invented Chat inside your inbox."],
  ] as const)("keeps %s: %s", (type, quote) => expect(reasons(type, quote)).toEqual(["new_product"]));

  it.each([
    "SampleSoft integrates with over 500 tools, including Invented Chat.",
    "Connect your data and make better decisions every day.",
    "Connect your team to SampleSoft in minutes.",
    "SampleSoft is included in all plans at no extra cost.",
  ])("does not take %s", (quote) => expect(reasons("new_product", quote)).toEqual([]));

  it("tells the AI that an integration is such a reason", () => {
    expect(readResearchInstructions("research")).toMatch(/integration/i);
  });
});
