import { readFileSync } from "node:fs";
import { APICallError, type LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { DEMO_DRAFT_JOBS, preparedDraft, preparedSchema, type DemoDraftJob, type PreparedDraft } from "@/lib/demo/prepared";
import { EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { EXAMPLES } from "@/lib/demo/examples";
import { checkDraft } from "@/lib/email/draftCheck";
import { DRAFT_REASONS } from "@/lib/email/draftMessages";
import { buildDraft } from "@/lib/email/draftParts";
import { parseDemoDraftsArgs } from "@/lib/eval/demoDraftsArgs";
import { runDemoDrafts } from "@/lib/eval/demoDraftsRun";
import { redoSchema, type RedoRecord } from "@/lib/eval/demoDraftsRedo";
import { reviewFileText } from "@/lib/eval/demoDraftsReviewFile";
import { emailRequestHash } from "@/lib/eval/emailRun";
import { leadKey } from "@/lib/workspace/store";

// PF-42: `npm run demo:drafts -- --redo-all`, `--dry` and `--review-file`. Every model is a stand-in; the network guard fails any real call.

const KEY = "invented-not-a-key";
const HAIKU = "anthropic/claude-haiku-5.5";
const OPENROUTER = { AI_ENABLED: "true", DEMO_DRAFTS_GO: "yes", DRAFT_PROVIDER: "openrouter", DRAFT_MODEL: HAIKU, OPENROUTER_API_KEY: KEY };
const START = Date.parse("2026-12-08T10:00:00Z");

function plainParts(prompt: string) {
  const name = /person\.fullName: (.+)/.exec(prompt)![1];
  const german = prompt.includes("<language>German</language>");
  return german
    ? { subject: "Eine kurze Frage", greeting: `Guten Tag ${name},`, reason: "Es geht um Ihre Aufgabe im Betrieb.", offer: "Wir bieten eine Lösung dafür.", ask: "Passt Ihnen nächste Woche ein Gespräch von 15 Minuten?", closing: "Mit freundlichen Grüßen", factsUsed: [{ fieldPath: "person.fullName" as const, value: name }] }
    : { subject: "A short question", greeting: `Hello ${name},`, reason: "This is about your work at the company.", offer: "We offer a solution for it.", ask: "Would a 15-minute call next week be useful?", closing: "Kind regards", factsUsed: [{ fieldPath: "person.fullName" as const, value: name }] };
}

/** A different wording, so that a new draft can be told from an old one. */
const newParts = (prompt: string) => ({ ...plainParts(prompt), subject: "A new short question" });

const result = (answer: unknown, tokens: number) => ({
  content: [{ type: "text" as const, text: JSON.stringify(answer) }],
  finishReason: { unified: "stop" as const, raw: "stop" },
  usage: { inputTokens: { total: tokens, noCache: tokens, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: 0, text: 0, reasoning: undefined } },
  warnings: [],
});
const promptOf = (options: { prompt: { role: string; content: unknown }[] }) => (options.prompt.at(-1)!.content as { text: string }[])[0].text;
const refusal = (status: number) => new APICallError({ message: "Invented.", url: "https://example.com", requestBodyValues: {}, statusCode: status, responseHeaders: {}, isRetryable: false });

/** The 33 jobs of the file: the first 33 of the 48 (the real file has another 33; the count is what matters). */
const KEPT = DEMO_DRAFT_JOBS.slice(0, 33);
const entryFor = (job: DemoDraftJob, change: Partial<PreparedDraft> = {}): PreparedDraft => {
  const prompt = `person.fullName: ${job.input.lead.person.fullName}\n<language>${job.language === "de" ? "German" : "English"}</language>`;
  return { leadId: job.leadId, language: job.language, ...(buildDraft(plainParts(prompt)) as Pick<PreparedDraft, "subject" | "body" | "factsUsed">), requestHash: "0123456789", model: "openai/gpt-oss-120b", date: "2026-12-05", ...change };
};
const oldFile = () => KEPT.map((job) => entryFor(job));

type Reply = (prompt: string, call: number) => unknown;

function setup({ file = oldFile(), reply = newParts, store = [] as RedoRecord[] }: { file?: PreparedDraft[]; reply?: Reply; store?: RedoRecord[] } = {}) {
  let clock = START;
  let text = JSON.stringify(file);
  let stored: string | null = store.length ? JSON.stringify(store) : null;
  const lines: string[] = [];
  const waits: number[] = [];
  const calls: string[] = [];
  const writes: string[] = [];
  const model = new MockLanguageModelV4({
    doGenerate: async (options) => {
      const prompt = promptOf(options as never);
      calls.push(prompt);
      return result(reply(prompt, calls.length), 1500);
    },
  });
  const options = {
    log: (line: string) => void lines.push(line),
    read: () => text,
    write: (next: string) => {
      text = next;
      writes.push(next);
    },
    store: { read: () => stored, write: (next: string) => void (stored = next) },
    model: vi.fn((): LanguageModel => model),
    pause: async (ms: number) => {
      waits.push(ms);
      clock += ms;
    },
    now: () => clock,
    redoAll: true as boolean,
    dry: false as boolean,
  };
  return { options, lines, waits, calls, writes, out: () => lines.join("\n"), file: () => preparedSchema.parse(JSON.parse(text)), records: () => (stored ? redoSchema.parse(JSON.parse(stored)) : []) };
}

const hashOf = (job: DemoDraftJob, model = HAIKU) => emailRequestHash(model, [job.input], "openrouter");
const keyOf = (e: { leadId: string; language: string }) => `${e.leadId}\n${e.language}`;

describe("the options", () => {
  it.each([
    [[], { mode: "run", redoAll: false, dry: false }],
    [["--redo-all"], { mode: "run", redoAll: true, dry: false }],
    [["--redo-all", "--dry"], { mode: "run", redoAll: true, dry: true }],
    [["--dry"], { mode: "run", redoAll: false, dry: true }],
    [["--review-file"], { mode: "review" }],
  ])("reads %j", (args, expected) => {
    expect(parseDemoDraftsArgs(args)).toEqual({ ok: true, ...expected });
  });

  it.each([["--redo"], ["--redo-all", "--force"], ["redo-all"], ["--review-file", "--redo-all"], ["--review-file", "--dry"]])("refuses %j before anything is asked", (...args) => {
    const read = parseDemoDraftsArgs(args.flat());
    expect(read.ok).toBe(false);
  });
});

describe("--redo-all --dry", () => {
  it.each([{ ...OPENROUTER }, { DRAFT_PROVIDER: "openrouter", DRAFT_MODEL: HAIKU }])("prints the plan, the estimate and the hash, and makes no call and no write (%o)", async (env) => {
    const run = setup();
    run.options.dry = true;
    await expect(runDemoDrafts(env, run.options)).resolves.toBe(0);
    expect(run.options.model).not.toHaveBeenCalled();
    expect(run.writes).toEqual([]);
    expect(run.calls).toEqual([]);
    const out = run.out();
    expect(out).toContain(`Provider: openrouter. Model: ${HAIKU}`);
    expect(out).toContain("In the file already: 33. Calls to make: 33.");
    expect(out).toContain("Cost estimate: 33 calls");
    expect(out).toContain("Hard cap for this run: $0.5000");
    expect(out).toContain(`Request hash of the first job: ${hashOf(KEPT[0])}`);
    expect(out).toContain("Dry run: no call was made.");
  });

  it("is a dry run for a plain run too", async () => {
    const run = setup();
    run.options.dry = true;
    run.options.redoAll = false;
    await expect(runDemoDrafts(OPENROUTER, run.options)).resolves.toBe(0);
    expect(run.options.model).not.toHaveBeenCalled();
    expect(run.out()).toContain("Calls to make: 15.");
  });
});

describe("--redo-all, the real run", () => {
  it("without both switches says what it would do and asks for nothing", async () => {
    const run = setup();
    await expect(runDemoDrafts({ DRAFT_PROVIDER: "openrouter", DRAFT_MODEL: HAIKU }, run.options)).resolves.toBe(0);
    expect(run.options.model).not.toHaveBeenCalled();
    expect(run.out()).toContain("Calls to make: 33.");
    expect(run.out()).toContain("No call was made.");
  });

  it("asks once more for each of the 33 jobs of the file, and for none of the other 15", async () => {
    const run = setup();
    await expect(runDemoDrafts(OPENROUTER, run.options)).resolves.toBe(0);
    expect(run.calls).toHaveLength(33);
    expect(run.waits).toEqual([]); // nothing waits for a Groq limit
    expect(run.file()).toHaveLength(33);
  });

  it("replaces an old draft by the new one with its provider, model, request hash, today's date and reviewed: false", async () => {
    const run = setup();
    await runDemoDrafts(OPENROUTER, run.options);
    for (const [index, entry] of run.file().entries()) {
      const job = KEPT.find((j) => keyOf(j) === keyOf(entry))!;
      expect(entry.subject, keyOf(entry)).toBe("A new short question");
      expect(entry).toMatchObject({ provider: "openrouter", model: HAIKU, requestHash: hashOf(job), reviewed: false, redone: hashOf(job), date: "2026-12-08" });
      expect(index).toBeGreaterThanOrEqual(0);
    }
    expect(run.out()).toContain("replaced: 33");
  });

  it("keeps the old drafts on the side, for the reading file", async () => {
    const run = setup();
    const before = run.file();
    await runDemoDrafts(OPENROUTER, run.options);
    const records = run.records();
    expect(records).toHaveLength(33);
    for (const entry of before) expect(records.find((r) => keyOf(r) === keyOf(entry))!.before).toEqual({ subject: entry.subject, body: entry.body, factsUsed: entry.factsUsed });
  });

  it("keeps a new draft only if today's checks pass it: a refused one is printed with its reasons, the old one stays and is marked", async () => {
    const bad = KEPT[4];
    const reply: Reply = (prompt) => (prompt.includes(`person.fullName: ${bad.input.lead.person.fullName}\n`) ? { ...newParts(prompt), offer: "We have 900 customers." } : newParts(prompt));
    const run = setup({ reply });
    const old = run.file().find((e) => keyOf(e) === keyOf(bad))!;
    await expect(runDemoDrafts(OPENROUTER, run.options)).resolves.toBe(0);
    const kept = run.file().find((e) => keyOf(e) === keyOf(bad))!;
    expect(kept).toEqual({ ...old, redone: hashOf(bad) });
    expect(kept.reviewed).toBeUndefined();
    const printed = run.lines.find((l) => l.startsWith(`\n--- ${bad.leadId} (${bad.language}): rejected ---`))!;
    expect(printed).toContain(`Reason: ${DRAFT_REASONS.number}: “900”.`);
    expect(printed).toContain("We have 900 customers.");
    expect(run.out()).toContain("The old draft stays");
    expect(run.out()).toContain("replaced: 32");
    expect(run.out()).toContain("refused: 1");
    const refused = run.records().find((r) => keyOf(r) === keyOf(bad))!.refused!;
    expect(refused.draft.body).toContain("We have 900 customers.");
    expect(refused.reasons).toEqual([`${DRAFT_REASONS.number}: “900”.`]);
  });

  it("starts again after a stop on a 402 without paying twice, and finishes the rest", async () => {
    const reply: Reply = (prompt, call) => {
      if (call === 5) throw refusal(402);
      return newParts(prompt);
    };
    const first = setup({ reply });
    await expect(runDemoDrafts(OPENROUTER, first.options)).resolves.toBe(1);
    expect(first.calls).toHaveLength(5);
    expect(first.out()).toContain("OpenRouter refused the request for money");
    expect(first.file().filter((e) => e.redone)).toHaveLength(4);

    // The same file and the same side file, started again.
    const second = setup({ file: first.file(), store: first.records() });
    await expect(runDemoDrafts(OPENROUTER, second.options)).resolves.toBe(0);
    expect(second.out()).toContain("Already redone with this request: 4.");
    expect(second.out()).toContain("Calls to make: 29.");
    expect(second.calls).toHaveLength(29);
    expect(second.file().filter((e) => e.redone)).toHaveLength(33);
    // The four done first were not touched, and their old drafts are still on the side.
    expect(second.records()).toHaveLength(33);
  });

  it("does not ask again for a job whose new draft was refused", async () => {
    const reply: Reply = (prompt) => ({ ...newParts(prompt), offer: "We have 900 customers." });
    const first = setup({ reply });
    await runDemoDrafts(OPENROUTER, first.options);
    expect(first.calls).toHaveLength(33);
    const second = setup({ file: first.file(), store: first.records() });
    await runDemoDrafts(OPENROUTER, second.options);
    expect(second.calls).toEqual([]);
    expect(second.out()).toContain("Calls to make: 0.");
  });

  it("asks all 33 again where the request has changed (another model), and still keeps the first old draft on the side", async () => {
    const first = setup();
    const originals = first.file();
    await runDemoDrafts(OPENROUTER, first.options);
    const second = setup({ file: first.file(), store: first.records() });
    await runDemoDrafts({ ...OPENROUTER, DRAFT_MODEL: "anthropic/claude-haiku-5.5-other" }, second.options);
    expect(second.calls).toHaveLength(33);
    for (const entry of originals) expect(second.records().find((r) => keyOf(r) === keyOf(entry))!.before.body).toBe(entry.body);
  });

  it("does not leave the file a half-written draft: the old draft is kept on the side before the file changes", async () => {
    const order: string[] = [];
    const run = setup();
    const { write } = run.options.store;
    run.options.store.write = (text) => {
      order.push("side");
      write(text);
    };
    const mainWrite = run.options.write;
    run.options.write = (text) => {
      order.push("file");
      mainWrite(text);
    };
    await runDemoDrafts(OPENROUTER, run.options);
    expect(order.slice(0, 2)).toEqual(["side", "file"]);
  });

  it("stops before a call that could pass the cap", async () => {
    const run = setup();
    await expect(runDemoDrafts(OPENROUTER, { ...run.options, capUsd: 0.003 })).resolves.toBe(1);
    expect(run.calls.length).toBeGreaterThan(0);
    expect(run.calls.length).toBeLessThan(33);
    expect(run.out()).toContain("cap of $0.0030");
  });

  it("says in its first lines how many calls and what they may cost", async () => {
    const run = setup();
    await runDemoDrafts(OPENROUTER, run.options);
    const out = run.out();
    expect(out.indexOf("Cost estimate: 33 calls")).toBeGreaterThan(-1);
    expect(out.indexOf("Cost estimate: 33 calls")).toBeLessThan(out.indexOf(`[1/33]`));
    expect(out).toContain("Hard cap for this run: $0.5000");
  });

  it("changes nothing without --redo-all: it asks for the 15 jobs missing from the file and sets no new field", async () => {
    const run = setup();
    run.options.redoAll = false;
    await runDemoDrafts(OPENROUTER, run.options);
    expect(run.calls).toHaveLength(15);
    const entries = run.file();
    expect(entries).toHaveLength(48);
    for (const entry of entries) {
      expect(entry.reviewed, keyOf(entry)).toBeUndefined();
      expect(entry.redone, keyOf(entry)).toBeUndefined();
    }
    expect(run.records()).toEqual([]);
  });
});

describe("the demo shows only what was read", () => {
  const job = DEMO_DRAFT_JOBS.find((j) => j.language === "en" && j.leadId.startsWith("Alex Sample|"))!;
  const example = EXAMPLES.find((e) => EXAMPLE_LEADS[e.id].some((l) => leadKey(l) === job.leadId))!;
  const lead = EXAMPLE_LEADS[example.id].find((l) => leadKey(l) === job.leadId)!;
  const mine = (change: Partial<PreparedDraft>) => entryFor(job, change);

  it("a draft that passes today's checks is shown when it carries no mark or reviewed: true, and not when reviewed: false", () => {
    const entry = mine({});
    expect(checkDraft({ subject: entry.subject, body: entry.body, factsUsed: entry.factsUsed }, job.input)).toEqual([]);
    expect(preparedDraft(lead, "en", example.description, [entry])).not.toBeNull();
    expect(preparedDraft(lead, "en", example.description, [{ ...entry, reviewed: true }])).not.toBeNull();
    expect(preparedDraft(lead, "en", example.description, [{ ...entry, reviewed: false }])).toBeNull();
  });

  it("the file's shape takes the new fields and refuses a wrong one", () => {
    const entry = mine({ provider: "openrouter", reviewed: false, redone: "0123456789" });
    expect(preparedSchema.parse([entry])).toEqual([entry]);
    expect(preparedSchema.safeParse([{ ...entry, redone: "xyz" }]).success).toBe(false);
    expect(preparedSchema.safeParse([{ ...entry, provider: "other" }]).success).toBe(false);
    expect(preparedSchema.safeParse([{ ...entry, reviewed: "no" }]).success).toBe(false);
  });
});

describe("--review-file", () => {
  const draftOf = (e: PreparedDraft) => ({ subject: e.subject, body: e.body, factsUsed: e.factsUsed });

  async function afterRun(reply: Reply = newParts) {
    const run = setup({ reply });
    await runDemoDrafts(OPENROUTER, run.options);
    return run;
  }

  it("holds one section for each of the 33 jobs: the lead's facts, the old draft, the new draft, both verdicts and a line to mark", async () => {
    const run = await afterRun();
    const text = reviewFileText(run.file(), run.records());
    expect(text.match(/^### /gm)).toHaveLength(33);
    expect(text.match(/Mark: \[ \] send as written \[ \] small flaw \[ \] no/g)).toHaveLength(33);
    const first = KEPT[0];
    expect(text).toContain(`### 1. ${first.leadId.replace("|", ", ")} (${first.language})`);
    expect(text).toContain(first.input.lead.person.fullName);
    expect(text).toContain(String(first.input.lead.company.name));
    expect(text).toContain("Old draft");
    expect(text).toContain("New draft");
    expect(text).toContain("Subject: A short question"); // old
    expect(text).toContain("Subject: A new short question"); // new
    expect(text).toContain("Our checks on the old draft: pass");
    expect(text).toContain("Our checks on the new draft: pass");
  });

  it("shows a refused new draft with the reasons against it, beside the old one that stayed", async () => {
    const bad = KEPT[4];
    const run = await afterRun((prompt) => (prompt.includes(`person.fullName: ${bad.input.lead.person.fullName}\n`) ? { ...newParts(prompt), offer: "We have 900 customers." } : newParts(prompt)));
    const text = reviewFileText(run.file(), run.records());
    expect(text).toContain("We have 900 customers.");
    expect(text).toContain(`Our checks on the new draft: refused. ${DRAFT_REASONS.number}: “900”.`);
    expect(text).toContain("(refused; the old draft stays)");
  });

  it("gives the verdict of today's checks on an old draft that fails them", () => {
    const job = KEPT[0];
    const old = entryFor(job, { body: "Hello,\n\nwe have 900 customers." });
    const text = reviewFileText([old], []);
    expect(text).toContain("Our checks on the old draft: refused.");
    expect(text).toContain("No new draft: this job was not redone.");
  });

  it("says so where the old draft was not kept", async () => {
    const run = await afterRun();
    const text = reviewFileText(run.file(), []);
    expect(text).toContain("The old draft was not kept");
  });

  it("is written to local-data/, which git ignores, and is not committed", () => {
    const ignore = readFileSync(".gitignore", "utf8");
    expect(ignore).toMatch(/^\/local-data\/$/m);
    const script = readFileSync("scripts/demo-drafts.ts", "utf8");
    expect(script).toContain("local-data/demo-drafts-review.md");
    expect(script).toContain("local-data/demo-drafts-redo.json");
  });

  it("matches the file's entries, so that nothing of the sections is invented", async () => {
    const run = await afterRun();
    const text = reviewFileText(run.file(), run.records());
    for (const entry of run.file()) expect(text).toContain(draftOf(entry).body);
  });
});
