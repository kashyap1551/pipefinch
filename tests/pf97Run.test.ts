import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MockLanguageModelV4 } from "ai/test";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBudget } from "@/lib/ai/budget";
import { readPrepared } from "@/lib/demo/prepared";
import preparedFile from "@/lib/demo/preparedDrafts.json";
import { ASKED_WORDS } from "@/lib/email/draftCheck";
import { BARS, blindSheet, complianceOf, describeDry, describeRun, keySheet, LIMIT_USD, newComesFirst, pf97Jobs, runPf97, scoreRun, type Compliance, type Pf97Job } from "@/lib/eval/pf97";
import { buildDraft } from "@/lib/email/draftParts";

// PF-97: the paid check of the new draft instructions, on the 8 invented leads. Nothing here calls the network; the real run is the owner's.

afterEach(() => vi.unstubAllGlobals());

const prepared = readPrepared(preparedFile);
const jobsPromise = pf97Jobs(prepared);

const answerFor = (job: Pf97Job) => {
  const first = job.input.lead.person.firstName;
  return {
    content: [{ type: "text", text: JSON.stringify({ subject: "A short question about your plans", greeting: `Hi ${first},`, reason: `Your website says: ${job.input.reason!.quote}`, offer: "Sample Dispatch sells route-planning software.", ask: "Would you be open to a short call next week?", closing: "Best regards", factsUsed: [{ fieldPath: "person.firstName", value: first }] }) }],
    finishReason: { unified: "stop", raw: "stop" },
    usage: { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } },
    warnings: [],
  };
};

describe("the eight leads", () => {
  it("are the invented leads of the US example, each with the reason its research finds, and the old draft where there is one", async () => {
    const jobs = await jobsPromise;
    expect(jobs).toHaveLength(8);
    expect(jobs.every((j) => j.input.language === "en" && j.input.reason)).toBe(true);
    expect(jobs.find((j) => j.name === "Taylor Example")?.input.reason).toEqual({ type: "new_product", quote: "We launched a new tracking page where stores can see when their delivery will arrive." });
    expect(jobs.filter((j) => j.old)).toHaveLength(7);
    expect(jobs.every((j) => j.input.lead.source === "demo")).toBe(true);
  });
});

describe("the dry run", () => {
  it("prints the leads, reasons, model, price with its source, estimate, worst case and cap, and makes no call and reads no key", async () => {
    const fetch = vi.fn(() => {
      throw new Error("a dry run must not call the network");
    });
    vi.stubGlobal("fetch", fetch);
    const lines = describeDry(await jobsPromise);
    const text = lines.join("\n");
    expect(fetch).not.toHaveBeenCalled();
    expect(text).toContain("no call was made, no key was read");
    expect(text).toContain("Leads: 8");
    expect(text).toContain("new_product");
    expect(text).toContain("anthropic/claude-haiku-5.5");
    expect(text).toContain("https://openrouter.ai/anthropic/claude-haiku-5.5");
    expect(text).toMatch(/Estimated cost: \$0\.00\d+\. Worst case .*: \$0\.0\d+\./);
    expect(text).toContain("Cap of the real run: $0.20");
    expect(text).toContain("PF97_GO=yes npm run pf97");
    expect(LIMIT_USD).toBe(0.2);
  });

  it("has a worst case far under the cap", async () => {
    const worst = Number(describeDry(await jobsPromise).join("\n").match(/Worst case .*: \$(0\.\d+)\./)![1]);
    expect(worst).toBeLessThan(LIMIT_USD);
  });
});

describe("the blind sheet", () => {
  it("shows two emails in a mixed order, with no word that says which is new", async () => {
    const jobs = await jobsPromise;
    const pairs = jobs.map((job) => ({ job, fresh: { subject: "NEWSUBJECT", body: "NEWBODY" } }));
    const sheet = blindSheet(pairs);
    expect(sheet).not.toMatch(/\bnew\b.*\bemail\b|\bold\b|\bprepared\b|\bAI\b/i);
    for (const job of jobs.filter((j) => j.old)) expect(sheet).toContain(job.old!.body);
    expect(sheet.match(/\*\*Email 1\*\*/g)).toHaveLength(8);
    // the new one is first for some leads and second for others
    const firsts = jobs.map((j) => newComesFirst(j.leadId));
    expect(firsts.some(Boolean) && firsts.some((first) => !first)).toBe(true);
    expect(newComesFirst(jobs[0].leadId)).toBe(newComesFirst(jobs[0].leadId));
  });

  it("is told apart only in the key", async () => {
    const jobs = await jobsPromise;
    const pairs = jobs.map((job) => ({ job, fresh: null }));
    const key = keySheet(pairs, scoreRun([]), []);
    expect(key).toContain("Email 1 is the");
    expect(key).toMatch(/NEW|OLD/);
  });
});

describe("what is counted for a new draft", () => {
  it("is words, a first-name greeting, the reason, and today's checks", async () => {
    const [job] = await jobsPromise;
    const good = buildDraft(JSON.parse(answerFor(job).content[0].text));
    expect(complianceOf(good, job.input)).toMatchObject({ underWords: true, firstName: true, usesReason: true, checks: [] });
    const bad = { ...good, body: good.body.replace(`Hi ${job.input.lead.person.firstName},`, `Dear ${job.input.lead.person.fullName},`) };
    expect(complianceOf(bad, job.input).firstName).toBe(false);
    expect(complianceOf({ ...good, body: `${good.body} ${"word ".repeat(ASKED_WORDS)}` }, job.input).underWords).toBe(false);
  });

  const row = (over: Partial<Compliance> = {}) => ({ compliance: { words: 60, underWords: true, firstName: true, usesReason: true, checks: [], ...over } as Compliance });

  it("passes the bars at 7 of 8 and fails below, and a lead without an answer is never counted as passing", () => {
    const rows = (bad: number) => Array.from({ length: 8 }, (_, i) => (i < bad ? row({ checks: ["refused"], firstName: false, usesReason: false }) : row()));
    expect(scoreRun(rows(0)).pass.all).toBe(true);
    expect(scoreRun(rows(1)).pass.all).toBe(true);
    expect(scoreRun(rows(2)).pass).toMatchObject({ checks: false, firstNameAndShort: false, usesReason: false, all: false });
    const unanswered = [...rows(0).slice(0, 7), { compliance: null }];
    expect(scoreRun(unanswered)).toMatchObject({ answered: 7, passChecks: 7, pass: { answered: false, all: false } });
    expect(BARS).toMatchObject({ checksPass: 7, firstNameAndShort: 7, usesReason: 7, preferred: 6, of: 8 });
  });
});

describe("a run, with a stand-in model", () => {
  const folder = () => mkdtempSync(join(tmpdir(), "pf97-"));

  it("asks once for each lead, writes the sheet, the key and the answers, and reports the bars", async () => {
    const jobs = await jobsPromise;
    let call = 0;
    const model = new MockLanguageModelV4({ doGenerate: async () => answerFor(jobs[call++]) as never });
    const out = folder();
    const lines: string[] = [];
    const run = await runPf97({ env: {}, budget: createBudget(LIMIT_USD), log: (l) => lines.push(l), jobs, folder: out, override: { model: () => model } });
    expect(model.doGenerateCalls).toHaveLength(8);
    expect(run.score).toMatchObject({ asked: 8, answered: 8, passChecks: 8, firstNameAndShort: 8, usesReason: 8, pass: { all: true } });
    const sheet = readFileSync(join(out, "SHEET-to-rate.md"), "utf8");
    expect(sheet).toContain("Your website says: We launched a new tracking page");
    expect(readFileSync(join(out, "KEY.md"), "utf8")).toContain("NEW");
    expect(JSON.parse(readFileSync(join(out, "result.json"), "utf8")).rows).toHaveLength(8);
    expect(describeRun(run).join("\n")).toContain("Bar 1, at least 7 pass the code checks: 8 — PASS");
  });

  it("keeps a draft the code refuses, and says so in the key, but does not count it as passing", async () => {
    const jobs = await jobsPromise;
    const model = new MockLanguageModelV4({
      doGenerate: async () => {
        const answer = answerFor(jobs[0]);
        const parts = JSON.parse(answer.content[0].text);
        return { ...answer, content: [{ type: "text", text: JSON.stringify({ ...parts, offer: "Sample Dispatch sells route-planning software for 4,000 companies in Austria." }) }] } as never;
      },
    });
    const out = folder();
    const run = await runPf97({ env: {}, budget: createBudget(LIMIT_USD), log: () => {}, jobs: jobs.slice(0, 1), folder: out, override: { model: () => model } });
    expect(run.rows[0]).toMatchObject({ accepted: false });
    expect(run.rows[0].draft).not.toBeNull();
    expect(run.rows[0].compliance!.checks.length).toBeGreaterThan(0);
    expect(readFileSync(join(out, "KEY.md"), "utf8")).toContain("REFUSED");
  });

  it("stops before a call that could pass the cap, and the leads after it are not asked", async () => {
    const jobs = await jobsPromise;
    const model = new MockLanguageModelV4({ doGenerate: async () => answerFor(jobs[0]) as never });
    const budget = createBudget(LIMIT_USD);
    const lines: string[] = [];
    // a model with no price could cost anything: the budget refuses it
    const run = await runPf97({ env: {}, budget, log: (l) => lines.push(l), jobs, folder: folder(), override: { model: () => budget.watch(model) } });
    expect(model.doGenerateCalls).toHaveLength(0);
    expect(run.ran).toBe(false);
    expect(run.why).toBe("stopped before the budget");
    expect(run.rows.slice(1).every((r) => r.refusedBy === "not asked")).toBe(true);
    expect(lines.join("\n")).toContain("Stopped");
  });

  it("never touches the prepared drafts of the demo", async () => {
    const before = readFileSync("lib/demo/preparedDrafts.json", "utf8");
    const jobs = (await jobsPromise).slice(0, 1);
    const model = new MockLanguageModelV4({ doGenerate: async () => answerFor(jobs[0]) as never });
    await runPf97({ env: {}, budget: createBudget(LIMIT_USD), log: () => {}, jobs, folder: folder(), override: { model: () => model } });
    expect(readFileSync("lib/demo/preparedDrafts.json", "utf8")).toBe(before);
  });
});
