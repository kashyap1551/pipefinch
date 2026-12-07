import { readFileSync } from "node:fs";
import { APICallError, type LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { DEMO_DRAFT_JOBS, preparedSchema, type DemoDraftJob, type PreparedDraft } from "@/lib/demo/prepared";
import { checkDraft } from "@/lib/email/draftCheck";
import { DRAFT_REASONS } from "@/lib/email/draftMessages";
import { buildDraft } from "@/lib/email/draftParts";
import { parseDemoDraftsArgs } from "@/lib/eval/demoDraftsArgs";
import { redoSchema, type RedoRecord } from "@/lib/eval/demoDraftsRedo";
import { runDemoDrafts } from "@/lib/eval/demoDraftsRun";
import { emailRequestHash } from "@/lib/eval/emailRun";

// PF-43 part D: `npm run demo:drafts -- --redo-refused` asks once more, and only, for the prepared drafts that today's checks refuse.
// Every model is a stand-in; the network guard fails any real call.

const HAIKU = "anthropic/claude-haiku-5.5";
const OPENROUTER = { AI_ENABLED: "true", DEMO_DRAFTS_GO: "yes", DRAFT_PROVIDER: "openrouter", DRAFT_MODEL: HAIKU, OPENROUTER_API_KEY: "invented-not-a-key" };
const START = Date.parse("2026-12-09T10:00:00Z");

const partsFor = (prompt: string, offer: string, subject: string) => {
  const name = /person\.fullName: (.+)/.exec(prompt)![1];
  const german = prompt.includes("<language>German</language>");
  return german
    ? { subject, greeting: `Guten Tag ${name},`, reason: "Es geht um Ihre Aufgabe im Betrieb.", offer, ask: "Passt Ihnen nächste Woche ein Gespräch von 15 Minuten?", closing: "Mit freundlichen Grüßen", factsUsed: [{ fieldPath: "person.fullName" as const, value: name }] }
    : { subject, greeting: `Hello ${name},`, reason: "This is about your work at the company.", offer, ask: "Would a 15-minute call next week be useful?", closing: "Kind regards", factsUsed: [{ fieldPath: "person.fullName" as const, value: name }] };
};
const GOOD = "We offer a solution for it.";
const BAD = "We have 900 customers."; // a number nobody gave: today's checks refuse it
const newParts = (prompt: string) => partsFor(prompt, GOOD, "A new short question");

const result = (answer: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(answer) }],
  finishReason: { unified: "stop" as const, raw: "stop" },
  usage: { inputTokens: { total: 1500, noCache: 1500, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: 0, text: 0, reasoning: undefined } },
  warnings: [],
});
const promptOf = (options: { prompt: { role: string; content: unknown }[] }) => (options.prompt.at(-1)!.content as { text: string }[])[0].text;
const refusal = (status: number) => new APICallError({ message: "Invented.", url: "https://example.com", requestBodyValues: {}, statusCode: status, responseHeaders: {}, isRetryable: false });

const KEPT = DEMO_DRAFT_JOBS.slice(0, 33);
/** The jobs whose draft in the file today's checks refuse: three that were read, and one that nobody has read. */
const REFUSED = [KEPT[2], KEPT[7], KEPT[11], KEPT[20]];
const entryFor = (job: DemoDraftJob, offer = GOOD, change: Partial<PreparedDraft> = {}): PreparedDraft => {
  const prompt = `person.fullName: ${job.input.lead.person.fullName}\n<language>${job.language === "de" ? "German" : "English"}</language>`;
  return { leadId: job.leadId, language: job.language, ...(buildDraft(partsFor(prompt, offer, "A short question")) as Pick<PreparedDraft, "subject" | "body" | "factsUsed">), requestHash: "0123456789", model: "openai/gpt-oss-120b", date: "2026-12-05", ...change };
};
const hashOf = (job: DemoDraftJob) => emailRequestHash(HAIKU, [job.input], "openrouter");
const keyOf = (e: { leadId: string; language: string }) => `${e.leadId}\n${e.language}`;
const fileWithRefused = () => KEPT.map((job) => (REFUSED.includes(job) ? entryFor(job, BAD, { reviewed: job === REFUSED[3] ? false : true, redone: hashOf(job) }) : entryFor(job, GOOD, { reviewed: true })));

type Reply = (prompt: string, call: number) => unknown;

function setup({ file = fileWithRefused(), reply = newParts, store = [] as RedoRecord[] }: { file?: PreparedDraft[]; reply?: Reply; store?: RedoRecord[] } = {}) {
  let clock = START;
  let text = JSON.stringify(file);
  let stored: string | null = store.length ? JSON.stringify(store) : null;
  const lines: string[] = [];
  const calls: string[] = [];
  const writes: string[] = [];
  const model = new MockLanguageModelV4({
    doGenerate: async (options) => {
      const prompt = promptOf(options as never);
      calls.push(prompt);
      return result(reply(prompt, calls.length));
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
    pause: async (ms: number) => void (clock += ms),
    now: () => clock,
    redoRefused: true as boolean,
    dry: false as boolean,
  };
  return { options, lines, calls, writes, out: () => lines.join("\n"), file: () => preparedSchema.parse(JSON.parse(text)), records: () => (stored ? redoSchema.parse(JSON.parse(stored)) : []) };
}

describe("the options", () => {
  it.each([
    [["--redo-refused"], { redoAll: false, dry: false, redoRefused: true }],
    [["--redo-refused", "--dry"], { redoAll: false, dry: true, redoRefused: true }],
    [["--dry", "--redo-refused"], { redoAll: false, dry: true, redoRefused: true }],
  ])("reads %j", (args, expected) => {
    expect(parseDemoDraftsArgs(args)).toEqual({ ok: true, mode: "run", ...expected });
  });

  it.each([[["--redo-refused", "--redo-all"]], [["--redo-all", "--redo-refused", "--dry"]], [["--redo-refused", "--review-file"]], [["--redo-refuse"]], [["--redo-refused", "--force"]]])("refuses %j before anything is asked", (args) => {
    const read = parseDemoDraftsArgs(args);
    expect(read.ok).toBe(false);
    if (!read.ok) expect(read.message).toContain("Nothing was asked.");
  });
});

describe("--redo-refused --dry", () => {
  it("names the refused drafts, prints the plan, the estimate and the hash, and makes no call and no write", async () => {
    const run = setup();
    run.options.dry = true;
    await expect(runDemoDrafts(OPENROUTER, run.options)).resolves.toBe(0);
    expect(run.options.model).not.toHaveBeenCalled();
    expect(run.writes).toEqual([]);
    const out = run.out();
    expect(out).toContain("In the file already: 33. Refused by today's checks: 4. Calls to make: 4.");
    expect(out).toContain("Cost estimate: 4 calls");
    expect(out).toContain("Hard cap for this run: $0.5000");
    expect(out).toContain(`Request hash of the first job: ${hashOf(REFUSED[0])}`);
    expect(out).toContain("Dry run: no call was made.");
  });
});

describe("--redo-refused, the real run", () => {
  it("without both switches says what it would do and asks for nothing", async () => {
    const run = setup();
    await expect(runDemoDrafts({ DRAFT_PROVIDER: "openrouter", DRAFT_MODEL: HAIKU }, run.options)).resolves.toBe(0);
    expect(run.calls).toEqual([]);
    expect(run.out()).toContain("Calls to make: 4.");
    expect(run.out()).toContain("No call was made.");
  });

  it("asks once for each draft that today's checks refuse, and for no other, read or not", async () => {
    const run = setup();
    await expect(runDemoDrafts(OPENROUTER, run.options)).resolves.toBe(0);
    expect(run.calls).toHaveLength(4);
    for (const job of REFUSED) expect(run.calls.some((c) => c.includes(`person.fullName: ${job.input.lead.person.fullName}\n`) && c.includes(job.language === "de" ? "German" : "English")), keyOf(job)).toBe(true);
    expect(run.out()).toContain("replaced: 4");
  });

  it("replaces a refused draft by the new one: its provider, model, request hash, today's date, reviewed: false and the mark that it was asked", async () => {
    const run = setup();
    await runDemoDrafts(OPENROUTER, run.options);
    for (const job of REFUSED) {
      const entry = run.file().find((e) => keyOf(e) === keyOf(job))!;
      expect(entry.subject, keyOf(job)).toBe("A new short question");
      expect(entry).toMatchObject({ provider: "openrouter", model: HAIKU, requestHash: hashOf(job), reviewed: false, redone: hashOf(job), date: "2026-12-09" });
      expect(checkDraft({ subject: entry.subject, body: entry.body, factsUsed: entry.factsUsed }, job.input)).toEqual([]);
    }
  });

  it("leaves every other entry exactly as it was, and keeps the old drafts on the side", async () => {
    const run = setup();
    const before = run.file();
    await runDemoDrafts(OPENROUTER, run.options);
    const after = run.file();
    expect(after).toHaveLength(33);
    for (const entry of before.filter((e) => !REFUSED.some((job) => keyOf(job) === keyOf(e)))) expect(after.find((e) => keyOf(e) === keyOf(entry)), keyOf(entry)).toEqual(entry);
    const records = run.records();
    expect(records).toHaveLength(4);
    for (const job of REFUSED) expect(records.find((r) => keyOf(r) === keyOf(job))!.before.body).toContain(BAD);
  });

  it("keeps the old draft where the new one is refused too, prints why, and marks it so that a second start does not pay twice", async () => {
    const reply: Reply = (prompt) => partsFor(prompt, BAD, "A new short question");
    const first = setup({ reply });
    await expect(runDemoDrafts(OPENROUTER, first.options)).resolves.toBe(0);
    expect(first.calls).toHaveLength(4);
    expect(first.out()).toContain("The old draft stays");
    expect(first.out()).toContain(`Reason: ${DRAFT_REASONS.number}: “900”.`);
    expect(first.out()).toContain("refused: 4");
    for (const job of REFUSED) {
      const entry = first.file().find((e) => keyOf(e) === keyOf(job))!;
      expect(entry.body, keyOf(job)).toContain(BAD);
      expect(entry.provider, keyOf(job)).toBeUndefined();
    }
    const second = setup({ file: first.file(), store: first.records(), reply });
    await expect(runDemoDrafts(OPENROUTER, second.options)).resolves.toBe(0);
    expect(second.calls).toEqual([]);
    expect(second.out()).toContain("Already asked with this request: 4.");
    expect(second.out()).toContain("Calls to make: 0.");
  });

  it("asks again, after a stop on a 402, only for the jobs that got no answer", async () => {
    const reply: Reply = (prompt, call) => {
      if (call === 3) throw refusal(402);
      return newParts(prompt);
    };
    const first = setup({ reply });
    await expect(runDemoDrafts(OPENROUTER, first.options)).resolves.toBe(1);
    expect(first.calls).toHaveLength(3);
    expect(first.out()).toContain("OpenRouter refused the request for money");
    const second = setup({ file: first.file(), store: first.records() });
    await expect(runDemoDrafts(OPENROUTER, second.options)).resolves.toBe(0);
    expect(second.calls).toHaveLength(2); // the job that got no answer and the one never reached; the two replaced ones pass and are not refused any more
    expect(second.file().filter((e) => e.provider === "openrouter")).toHaveLength(4);
  });

  it("asks for nothing where today's checks refuse none", async () => {
    const run = setup({ file: KEPT.map((job) => entryFor(job)) });
    await expect(runDemoDrafts(OPENROUTER, run.options)).resolves.toBe(0);
    expect(run.calls).toEqual([]);
    expect(run.out()).toContain("Calls to make: 0.");
  });

  it("asks again where the request has changed (another model), once more", async () => {
    const reply: Reply = (prompt) => partsFor(prompt, BAD, "A new short question");
    const first = setup({ reply });
    await runDemoDrafts(OPENROUTER, first.options);
    const second = setup({ file: first.file(), store: first.records(), reply });
    await runDemoDrafts({ ...OPENROUTER, DRAFT_MODEL: "anthropic/claude-haiku-5.5-other" }, second.options);
    expect(second.calls).toHaveLength(4);
  });

  it("does not touch the plain run or --redo-all: without --redo-refused no entry gets the new mark", async () => {
    const run = setup({ file: KEPT.map((job) => entryFor(job)) });
    run.options.redoRefused = false;
    await runDemoDrafts(OPENROUTER, run.options);
    for (const entry of run.file()) expect(entry.redoneRefused, keyOf(entry)).toBeUndefined();
  });
});

describe("the file's shape", () => {
  it("takes the mark of a refused redo and refuses a wrong one", () => {
    const entry = entryFor(KEPT[0], GOOD, { redoneRefused: "0123456789" });
    expect(preparedSchema.parse([entry])).toEqual([entry]);
    expect(preparedSchema.safeParse([{ ...entry, redoneRefused: "xyz" }]).success).toBe(false);
  });

  it("is written down for the script: the command and its option", () => {
    const script = readFileSync("scripts/demo-drafts.ts", "utf8");
    expect(script).toContain("--redo-refused");
    expect(script).toContain("redoRefused: args.redoRefused");
  });
});
