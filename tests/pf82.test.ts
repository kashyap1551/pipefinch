import { describe, expect, it } from "vitest";
import type { LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { createBudget } from "../lib/ai/budget";
import { DEMO_ANSWERS } from "../lib/demo/researchAnswers";
import { DEMO_SITES } from "../lib/demo/researchSites";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLES } from "../lib/demo/examples";
import { judgeResearch, MIN_REASONS, readSavedPages, runResearches, savePages } from "../lib/eval/pf82";
import { readResearchInstructions } from "../lib/research/instructions";
import type { Research } from "../lib/research/types";
import type { Get, Page } from "../lib/research/site";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// PF-82: the judge of one real research, run on invented pages and answers. No network, no AI.

const URL_ABOUT = "https://sample.example.com/about";
const URL_JOBS = "https://sample.example.com/careers";
const pages: Page[] = [
  { url: URL_ABOUT, kind: "about", text: "Sample Co makes route software for small fleets. We opened a second office in Toledo and we serve 40 carriers." },
  { url: URL_JOBS, kind: "careers", text: "We are hiring two account executives. We are also looking for a night dispatcher. Join our new product team." },
];

const signal = (quote: string, url = URL_JOBS) => ({ type: "hiring_sales" as const, quote, url, kind: "careers" as const });
const fact = (text: string, quote: string, url = URL_ABOUT) => ({ text, quote, url, kind: "about" as const });

const research = (over: Partial<Research> = {}): Research => ({
  pages: pages.map(({ url, kind }) => ({ url, kind })),
  signals: [signal("We are hiring two account executives."), signal("We are also looking for a night dispatcher."), signal("Join our new product team.")],
  droppedSignals: 0,
  brief: {
    whatTheyDo: [fact("Sample Co makes route software for small fleets.", "Sample Co makes route software for small fleets.")],
    pains: [fact("They serve 40 carriers.", "we serve 40 carriers")],
    questions: ["How do you plan routes today?"],
    openers: [],
  },
  droppedSentences: 0,
  ...over,
});

describe("PF-82 judge", () => {
  it("passes a research that meets all four bars", () => {
    const verdict = judgeResearch(research(), pages, "Sample Co");
    expect(verdict.bars).toEqual({ ran: true, reasons: true, quotes: true, numbers: true });
    expect(verdict.pass).toBe(true);
    expect(verdict.reasons).toBe(3);
    expect(verdict.quotesChecked).toBe(5);
    expect(verdict.sentencesChecked).toBe(2);
  });

  it("needs at least three reasons", () => {
    expect(MIN_REASONS).toBe(3);
    const verdict = judgeResearch(research({ signals: research().signals.slice(0, 2) }), pages, "Sample Co");
    expect(verdict.bars.reasons).toBe(false);
    expect(verdict.pass).toBe(false);
  });

  it("fails when a quote is not found again in the saved page", () => {
    const bad = research({ signals: [...research().signals.slice(0, 2), signal("We are hiring forty engineers.")] });
    const verdict = judgeResearch(bad, pages, "Sample Co");
    expect(verdict.bars.quotes).toBe(false);
    expect(verdict.missingQuotes).toEqual(["We are hiring forty engineers."]);
  });

  it("finds an open job's line again by the rule the product applies to a hiring reason (PF-85), and no other quote by it", () => {
    const jobPage: Page = { ...pages[0], text: `${pages[0].text}\nLead Logistics Planner Apply\nCareers`, labels: ["Lead Logistics Planner Apply", "Careers"] };
    const line = "Lead Logistics Planner Apply";
    const hiring = research({ signals: [...research().signals.slice(0, 2), { ...signal(line, URL_ABOUT), type: "hiring" }] });
    expect(judgeResearch(hiring, [jobPage, pages[1]], "Sample Co").bars.quotes).toBe(true);
    // The same words as a launch, or as a fact of the brief, are only a menu entry.
    const launch = research({ signals: [...research().signals.slice(0, 2), { ...signal(line, URL_ABOUT), type: "new_product" }] });
    expect(judgeResearch(launch, [jobPage, pages[1]], "Sample Co").missingQuotes).toEqual([line]);
  });

  it("fails when a quote is found on a different page than the one named", () => {
    const bad = research({ signals: [...research().signals.slice(0, 2), signal("We are hiring two account executives.", URL_ABOUT)] });
    expect(judgeResearch(bad, pages, "Sample Co").bars.quotes).toBe(false);
  });

  it("fails when a number in a sentence is not in its quote", () => {
    const bad = research({
      brief: { whatTheyDo: [fact("Sample Co serves 400 carriers.", "we serve 40 carriers")], pains: [], questions: [], openers: [] },
    });
    const verdict = judgeResearch(bad, pages, "Sample Co");
    expect(verdict.bars.quotes).toBe(true);
    expect(verdict.bars.numbers).toBe(false);
    expect(verdict.missingInQuote.length).toBeGreaterThan(0);
  });

  it("fails when there is no brief", () => {
    const verdict = judgeResearch(research({ brief: null, noBrief: "nothing_held" }), pages, "Sample Co");
    expect(verdict.bars.ran).toBe(false);
    expect(verdict.pass).toBe(false);
  });

  it("counts what the checks left out, without making it a bar", () => {
    const verdict = judgeResearch(research({ droppedSignals: 2, droppedSentences: 4 }), pages, "Sample Co");
    expect(verdict.droppedSignals).toBe(2);
    expect(verdict.droppedSentences).toBe(4);
    expect(verdict.pass).toBe(true);
  });
});

describe("PF-82 runner, on the invented demo sites and saved answers", () => {
  const answerFor = (host: string, step: "research" | "brief"): LanguageModel =>
    new MockLanguageModelV4({
      doGenerate: async () => ({
        content: [{ type: "text", text: JSON.stringify(step === "research" ? DEMO_ANSWERS[host].signals : DEMO_ANSWERS[host].brief) }],
        finishReason: { unified: "stop", raw: "stop" },
        usage: { inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 0, text: 0, reasoning: 0 } },
        warnings: [],
      }),
    });
  const get: Get = async (url) => {
    const body = DEMO_SITES[url.hostname]?.[url.pathname];
    return body ? { status: 200, contentType: "text/html", body } : { status: 404, contentType: "text/html", body: "" };
  };
  const hosts = Object.keys(DEMO_SITES).slice(0, 3);
  const nameOf = (domain: string) => EXAMPLE_LEADS.US.find((l) => l.company.domain === domain)!.company.name;
  const list = { offer: EXAMPLES[0].description, companies: hosts.map((domain) => ({ name: nameOf(domain), domain, jobTitle: "Director of Operations" })) };

  it("saves each company's pages, reads them back, judges them and counts the cost", async () => {
    const folder = mkdtempSync(join(tmpdir(), "pf82-run-"));
    const lines: string[] = [];
    // Each company asks for its two models (reasons, brief) in turn, before anything is read.
    let asked = 0;
    const results = await runResearches({
      env: {},
      budget: createBudget(0.3),
      log: (line) => lines.push(line),
      list,
      folder,
      override: { get, model: (step) => answerFor(hosts[Math.floor(asked++ / 2)], step), instructions: readResearchInstructions },
    });
    expect(results).toHaveLength(3);
    expect(lines.at(-1)).toMatch(/^Spent in all: \$0\.0000 of \$0\.3000/);
    for (const result of results) {
      expect(result.costUsd).toBe(0);
      expect(existsSync(join(folder, "pages", `${result.host}.json`))).toBe(true);
      expect(existsSync(join(folder, `${result.host}.md`))).toBe(true);
    }
    // The invented answers were written to pass the product's own checks, so the second look agrees on the quotes and the numbers;
    // some of the invented companies have only two reasons, which the judge must call a fail of bar 2 and nothing else.
    for (const { verdict } of results) {
      expect(verdict?.bars).toMatchObject({ ran: true, quotes: true, numbers: true });
      expect(verdict?.bars.reasons).toBe((verdict?.reasons ?? 0) >= 3);
    }
  });

  it("runs only as many companies as `max` allows (PF-85 runs six; the default is PF-82's three)", async () => {
    const folder = mkdtempSync(join(tmpdir(), "pf85-max-"));
    let asked = 0;
    const results = await runResearches({
      env: {},
      budget: createBudget(0.3),
      log: () => {},
      list,
      folder,
      max: 2,
      override: { get, model: (step) => answerFor(hosts[Math.floor(asked++ / 2)], step), instructions: readResearchInstructions },
    });
    expect(results.map((r) => r.host)).toEqual(hosts.slice(0, 2));
  });

  it("calls a company 'not run', not 'failed', when the budget refuses a call before it is made", async () => {
    const folder = mkdtempSync(join(tmpdir(), "pf82-stop-"));
    const lines: string[] = [];
    const model = new MockLanguageModelV4({ doGenerate: async () => { throw new Error("must never be reached"); } });
    const budget = createBudget(0);
    const results = await runResearches({
      env: {},
      budget,
      log: (line) => lines.push(line),
      list: { ...list, companies: list.companies.slice(0, 1) },
      folder,
      override: { get, model: () => budget.watch(model), instructions: readResearchInstructions },
    });
    expect(results[0].ran).toBe(false);
    expect(results[0].costUsd).toBe(0);
  });
});

describe("PF-82 saved pages", () => {
  it("are read back from the file exactly as they were saved", () => {
    const folder = mkdtempSync(join(tmpdir(), "pf82-"));
    const file = join(folder, "pages", "sample.example.com.json");
    savePages(file, pages);
    expect(readSavedPages(file)).toEqual(pages);
  });
});
