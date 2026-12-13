import { describe, expect, it } from "vitest";
import { unsourcedReasons } from "@/lib/email/draftCheck";
import { reasonsFor } from "@/lib/ranking/rank";
import { checkBrief, type BriefAnswer } from "@/lib/research/brief";
import { quoteOn } from "@/lib/research/quote";
import { fitScore, MAX_SIGNAL_POINTS } from "@/lib/research/score";
import { checkSignals, type Signal, type SignalType } from "@/lib/research/signals";
import type { Page } from "@/lib/research/site";
import { exampleIcp, exampleLead } from "./helpers";

// PF-73: what code does with what the model says. Every claim carries a quote that code looks up; the score is code alone.

const URL_HOME = "https://samplefreight.example.com/";
const URL_JOBS = "https://samplefreight.example.com/careers";
const URL_NEWS = "https://samplefreight.example.com/news";
const pages: Page[] = [
  { url: URL_HOME, kind: "home", text: "Sample Freight moves refrigerated goods across Ohio and Indiana.\nOur dispatchers plan every route by hand, each morning." },
  { url: URL_JOBS, kind: "careers", text: "Open positions\nWe are hiring two account executives to grow our contract freight sales.\nCDL drivers: apply at the front desk." },
  { url: URL_NEWS, kind: "news", text: "In October we opened a second terminal in Toledo.\nWe introduced a new customer tracking page for “same-day” loads." },
];

describe("the quote check", () => {
  const on = (quote: string, url = URL_HOME) => quoteOn(quote, url, pages)?.url ?? null;

  it("finds words that are on the page, whatever the capitals, spaces and kind of quotation marks", () => {
    expect(on("Our dispatchers plan every route by hand")).toBe(URL_HOME);
    expect(on("our   DISPATCHERS plan\nevery route by hand")).toBe(URL_HOME);
    expect(on('a new customer tracking page for "same-day" loads', URL_NEWS)).toBe(URL_NEWS);
    expect(on('"We are hiring two account executives."', URL_JOBS)).toBe(URL_JOBS);
  });

  it("does not find words that are not there, or are on another page, or that start or end inside a word", () => {
    expect(on("Our dispatchers plan every route by software")).toBeNull();
    expect(on("We are hiring two account executives", URL_HOME)).toBeNull();
    expect(on("ur dispatchers plan every route")).toBeNull();
    expect(on("Our dispatchers plan every rout")).toBeNull();
    expect(on("We are hiring two account executives", "https://elsewhere.example.net/")).toBeNull();
  });

  it("takes no quote too short to show anything, or longer than a passage", () => {
    expect(on("by hand")).toBeNull();
    expect(on("the")).toBeNull();
    expect(on("")).toBeNull();
    expect(on(pages[0].text.repeat(4))).toBeNull();
  });
});

describe("the reasons to call", () => {
  const answer = (...signals: { type: SignalType; quote: string; url: string }[]) => checkSignals({ signals }, pages);

  it("keeps a reason whose quote is on its page, and says which kind of page", () => {
    expect(answer({ type: "hiring_sales", quote: "We are hiring two account executives to grow our contract freight sales.", url: URL_JOBS })).toEqual({
      signals: [{ type: "hiring_sales", quote: "We are hiring two account executives to grow our contract freight sales.", url: URL_JOBS, kind: "careers" }],
      dropped: 0,
    });
  });

  it("drops every reason whose quote is not there, and counts them", () => {
    const checked = answer(
      { type: "funding", quote: "We raised twenty million dollars from investors", url: URL_NEWS },
      { type: "expansion", quote: "In October we opened a second terminal in Toledo", url: URL_HOME },
      { type: "expansion", quote: "In October we opened a second terminal in Toledo", url: URL_NEWS },
    );
    expect(checked.signals.map((s) => s.type)).toEqual(["expansion"]);
    expect(checked.dropped).toBe(2);
  });

  it("shows no reason whose quote has no word for the kind the model gave it, and calls a job outside sales a job", () => {
    expect(answer({ type: "funding", quote: "Our dispatchers plan every route by hand", url: URL_HOME }).signals).toEqual([]);
    expect(answer({ type: "hiring_sales", quote: "CDL drivers: apply at the front desk", url: URL_JOBS }).signals[0].type).toBe("hiring");
    expect(answer({ type: "new_product", quote: "We introduced a new customer tracking page", url: URL_NEWS }).signals[0].type).toBe("new_product");
  });

  it("keeps each passage once, and six at most", () => {
    const same = { type: "expansion" as const, quote: "In October we opened a second terminal in Toledo", url: URL_NEWS };
    expect(answer(same, same).signals).toHaveLength(1);
    const lines = ["one", "two", "three", "four", "five", "six", "seven", "eight"].map((n) => `We launched new tool ${n} this spring`);
    const launches: Page[] = [{ url: URL_NEWS, kind: "news", text: lines.join("\n") }];
    expect(checkSignals({ signals: lines.map((quote) => ({ type: "new_product" as const, quote, url: URL_NEWS })) }, launches).signals).toHaveLength(6);
  });
});

const signal = (type: Signal["type"]): Signal => ({ type, quote: `invented ${type}`, url: URL_NEWS, kind: "news" });

describe("the fit score", () => {
  const reasons = reasonsFor(exampleLead(), exampleIcp());

  it("is the same for the same inputs", () => {
    const signals = [signal("hiring_sales"), signal("expansion")];
    expect(fitScore(reasons, signals)).toEqual(fitScore(reasons, signals));
    expect(fitScore(reasons, [...signals].reverse()).score).toBe(fitScore(reasons, signals).score);
  });

  it("is the sum of the points it shows, between 1 and 10", () => {
    for (const signals of [[], [signal("funding")], [signal("hiring_sales"), signal("expansion"), signal("funding"), signal("new_product")]]) {
      const { score, points } = fitScore(reasons, signals);
      expect(score).toBe(Math.max(1, points.reduce((sum, p) => sum + p.points, 0)));
      expect(score).toBeGreaterThanOrEqual(1);
      expect(score).toBeLessThanOrEqual(10);
    }
  });

  it("gives 7 for a lead that matches everything, and up to 3 more for reasons to call", () => {
    const met = reasons.map((r) => ({ ...r, outcome: "met" as const }));
    expect(fitScore(met, []).score).toBe(7);
    expect(fitScore(met, [signal("new_product")]).score).toBe(8);
    expect(fitScore(met, [signal("hiring_sales")]).score).toBe(9);
    expect(fitScore(met, [signal("hiring_sales"), signal("new_product")]).score).toBe(10);
    expect(fitScore(met, [signal("hiring_sales"), signal("new_product"), signal("funding"), signal("expansion")]).score).toBe(10);
    expect(MAX_SIGNAL_POINTS).toBe(3);
  });

  it("counts each kind of reason once, and nothing for hiring that is not sales", () => {
    const none = reasons.map((r) => ({ ...r, outcome: "not met" as const }));
    expect(fitScore(none, [signal("funding"), signal("funding"), signal("funding")]).score).toBe(1);
    expect(fitScore(none, [signal("hiring")]).score).toBe(1);
    expect(fitScore(none, [signal("funding"), signal("expansion"), signal("partnership")]).score).toBe(3);
  });

  it("never goes under 1, and shows a line for every point of the profile, met or not", () => {
    const none = reasons.map((r) => ({ ...r, outcome: "not met" as const }));
    const { score, points } = fitScore(none, []);
    expect(score).toBe(1);
    expect(points.filter((p) => p.from === "profile").map((p) => p.from === "profile" && [p.criterion, p.points, p.max])).toEqual([
      ["industry", 0, 2],
      ["size", 0, 1],
      ["hqCountry", 0, 1],
      ["role", 0, 2],
      ["level", 0, 1],
    ]);
  });

  it("gives the level's point when the profile takes any level", () => {
    const open = exampleIcp({ buyers: [{ role: "operations", levels: [] }] });
    const line = fitScore(reasonsFor(exampleLead(), open), []).points.find((p) => p.from === "profile" && p.criterion === "level");
    expect(line).toMatchObject({ points: 1, outcome: "any level" });
  });
});

const SELLER = "Sample Dispatch is a 40-person company in Chicago. We sell route-planning software to mid-sized trucking and logistics companies in the United States. Our buyers are operations directors and vice presidents of operations.";
const sources = { sellerDescription: SELLER, lead: exampleLead() };

describe("the claim checker, for any text against its sources", () => {
  const text = pages.map((p) => p.text).join("\n");

  it.each([
    ["Sample Freight moves refrigerated goods across Ohio.", []],
    ["Your dispatchers plan routes by hand.", []],
    ["They run 340 trucks.", ["340"]],
    ["They work with Acme Foods in Ohio.", ["Acme"]],
    ["They opened a terminal in Berlin.", ["Berlin"]],
    ["Their chief financial officer decides.", ["chief financial officer"]],
    ["Planning could be done automatically.", ["automatically"]],
  ])("%s", (sentence, found) => {
    const reasons = unsourcedReasons(sentence, text);
    if (!found.length) expect(reasons).toEqual([]);
    for (const word of found) expect(reasons.join(" ")).toContain(word);
  });
});

describe("the call prep brief", () => {
  const fact = (text: string, quote = "Our dispatchers plan every route by hand, each morning.", url = URL_HOME) => ({ text, quote, url });
  const answer: BriefAnswer = {
    whatTheyDo: [fact("Sample Freight moves refrigerated goods across Ohio and Indiana.", "Sample Freight moves refrigerated goods across Ohio and Indiana.")],
    pains: [fact("Planning routes by hand each morning may take your dispatchers a long time.")],
    questions: ["How do your dispatchers plan a route today?", "What happens when a load changes late in the day?", "Who looks at the plan each morning?", "Which routes are hardest to plan?", "What would you change first?"],
    openers: [fact("You opened a second terminal in Toledo; how has route planning changed since?", "In October we opened a second terminal in Toledo.", URL_NEWS)],
  };

  it("keeps what is sourced and claims nothing else", () => {
    const { brief, dropped } = checkBrief(answer, pages, sources);
    expect(dropped).toEqual([]);
    expect(brief?.whatTheyDo[0]).toMatchObject({ text: answer.whatTheyDo[0].text, url: URL_HOME, kind: "home" });
    expect(brief?.questions).toHaveLength(5);
    expect(brief?.openers).toHaveLength(1);
  });

  it("drops a fact whose quote is not on the page", () => {
    const { brief, dropped } = checkBrief({ ...answer, pains: [fact("Their drivers often wait.", "Our drivers often wait for hours")] }, pages, sources);
    expect(brief?.pains).toEqual([]);
    expect(dropped).toHaveLength(1);
  });

  it("drops a sentence that names what is in no source, even under a true quote", () => {
    const invented = checkBrief(
      {
        ...answer,
        whatTheyDo: [fact("Sample Freight runs 340 trucks.")],
        pains: [fact("Acme Foods may be unhappy with late loads.")],
        questions: ["How is your expansion into Berlin going?", "What would you change first?"],
      },
      pages,
      sources,
    );
    expect(invented.brief?.whatTheyDo).toEqual([]);
    expect(invented.brief?.pains).toEqual([]);
    expect(invented.brief?.questions).toEqual(["What would you change first?"]);
    expect(invented.dropped).toHaveLength(3);
  });

  it("keeps no more than three facts, three pains, five questions and two openers", () => {
    const many = checkBrief({ whatTheyDo: Array(6).fill(answer.whatTheyDo[0]), pains: Array(6).fill(answer.pains[0]), questions: Array.from({ length: 9 }, (_, i) => `What changes on day ${"abcdefghi"[i]}?`), openers: Array(6).fill(answer.openers[0]) }, pages, sources);
    expect([many.brief?.whatTheyDo.length, many.brief?.pains.length, many.brief?.questions.length, many.brief?.openers.length]).toEqual([1, 1, 5, 1]); // the same sentence once
  });

  it("is no brief at all when nothing of it holds", () => {
    expect(checkBrief({ whatTheyDo: [fact("x", "not on the page at all")], pains: [], questions: [], openers: [] }, pages, sources).brief).toBeNull();
  });
});
