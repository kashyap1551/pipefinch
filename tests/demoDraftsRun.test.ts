import { readFileSync } from "node:fs";
import { APICallError, type LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/draft/route";
import { ACCESS_HEADER } from "@/lib/access/header";
import { DEFAULT_GROQ_MODEL } from "@/lib/ai/model";
import { DEMO_DRAFT_JOBS, preparedSchema, type DemoDraftJob, type PreparedDraft } from "@/lib/demo/prepared";
import { DRAFT_REASONS } from "@/lib/email/draftMessages";
import { buildDraft } from "@/lib/email/draftParts";
import { createPacer, GROQ_LIMITS, requestReserve, runDemoDrafts } from "@/lib/eval/demoDraftsRun";
import { emailRequestHash } from "@/lib/eval/emailRun";
import { fixture } from "./helpers";

// `npm run demo:drafts`. Every model here is a mock and the network guard fails any real call.

const GO = { AI_ENABLED: "true", DEMO_DRAFTS_GO: "yes" };
const KEY = "invented-not-a-key";
const START = Date.parse("2026-12-05T10:00:00Z");

/** What the model answers, in parts, for a draft our checks accept: made from the facts and the language in the prompt. Invented, by code. */
function plainParts(prompt: string) {
  const name = /person\.fullName: (.+)/.exec(prompt)![1];
  const german = prompt.includes("<language>German</language>");
  return german
    ? { subject: "Eine kurze Frage", greeting: `Guten Tag ${name},`, reason: "Es geht um Ihre Aufgabe im Betrieb.", offer: "Wir bieten eine Lösung dafür.", ask: "Passt Ihnen nächste Woche ein Gespräch von 15 Minuten?", closing: "Mit freundlichen Grüßen", factsUsed: [{ fieldPath: "person.fullName" as const, value: name }] }
    : { subject: "A short question", greeting: `Hello ${name},`, reason: "This is about your work at the company.", offer: "We offer a solution for it.", ask: "Would a 15-minute call next week be useful?", closing: "Kind regards", factsUsed: [{ fieldPath: "person.fullName" as const, value: name }] };
}

/** The same, as the draft the app builds from it (what a prepared entry holds). */
const plainAnswer = (prompt: string) => buildDraft(plainParts(prompt));

const result = (answer: unknown, tokens: number) => ({
  content: [{ type: "text" as const, text: JSON.stringify(answer) }],
  finishReason: { unified: "stop" as const, raw: "stop" },
  usage: { inputTokens: { total: tokens, noCache: tokens, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: 0, text: 0, reasoning: undefined } },
  warnings: [],
});

const promptOf = (options: { prompt: { role: string; content: unknown }[] }) => (options.prompt.at(-1)!.content as { text: string }[])[0].text;

type Reply = (prompt: string, call: number) => unknown;

type Setup = { file?: PreparedDraft[] | string; reply?: Reply; tokens?: number };

/** A run with a mock model, a clock that only waiting moves, and the file kept in memory. */
function setup({ file = [], reply = plainParts, tokens = 1500 }: Setup = {}) {
  let clock = START;
  let text: string | null = typeof file === "string" ? file : JSON.stringify(file);
  const lines: string[] = [];
  const waits: number[] = [];
  const calls: { at: number; prompt: string }[] = [];
  const writes: string[] = [];
  const model = new MockLanguageModelV4({
    doGenerate: async (options) => {
      const prompt = promptOf(options as never);
      calls.push({ at: clock, prompt });
      lines.push("<call>");
      return result(reply(prompt, calls.length), tokens);
    },
  });
  const options = {
    log: (line: string) => void lines.push(line),
    read: () => text,
    write: (next: string) => {
      text = next;
      writes.push(next);
    },
    model: vi.fn((): LanguageModel => model),
    pause: async (ms: number) => {
      waits.push(ms);
      clock += ms;
    },
    now: () => clock,
  };
  return { options, lines, waits, calls, writes, model, out: () => lines.join("\n"), file: () => preparedSchema.parse(JSON.parse(text!)) };
}

const entryFor = (job: DemoDraftJob, change: Partial<PreparedDraft> = {}): PreparedDraft => {
  const prompt = `person.fullName: ${job.input.lead.person.fullName}\n<language>${job.language === "de" ? "German" : "English"}</language>`;
  return { leadId: job.leadId, language: job.language, ...(plainAnswer(prompt) as Pick<PreparedDraft, "subject" | "body" | "factsUsed">), requestHash: "0123456789", model: "invented", date: "2026-12-01", ...change };
};
const allBut = (...left: DemoDraftJob[]) => DEMO_DRAFT_JOBS.filter((job) => !left.includes(job)).map((job) => entryFor(job));

const first = DEMO_DRAFT_JOBS[0];
const last = DEMO_DRAFT_JOBS.at(-1)!;

const refusal = (status: number, headers: Record<string, string> = {}) =>
  new APICallError({ message: "Invented: slow down.", url: "https://example.com", requestBodyValues: {}, statusCode: status, responseHeaders: headers, isRetryable: true });

describe("without both switches", () => {
  it.each([
    {},
    { AI_ENABLED: "true" },
    { DEMO_DRAFTS_GO: "yes" },
    { AI_ENABLED: "true", DEMO_DRAFTS_GO: "YES" },
    { AI_ENABLED: "1", DEMO_DRAFTS_GO: "yes" },
    { AI_ENABLED: "true", EMAIL_EVAL_GO: "yes", GROQ_API_KEY: KEY },
  ])("only says what it would do (%o)", async (env) => {
    const run = setup();
    await expect(runDemoDrafts(env, run.options)).resolves.toBe(0);
    expect(run.options.model).not.toHaveBeenCalled();
    expect(run.writes).toEqual([]);
    expect(run.waits).toEqual([]);
    expect(run.out()).toContain("48 drafts (40 English, 8 German)");
    expect(run.out()).toContain("Calls to make: 48");
    expect(run.out()).toContain("Expected run time: about 26 to 52 minutes");
    expect(run.out()).toContain("No call was made.");
    expect(run.out()).toContain("AI_ENABLED=true DEMO_DRAFTS_GO=yes npm run demo:drafts");
  });

  it("the script reads both switches before it loads any settings file", () => {
    const script = readFileSync("scripts/demo-drafts.ts", "utf8");
    expect(script.indexOf("process.env.DEMO_DRAFTS_GO")).toBeGreaterThan(-1);
    expect(script.indexOf("process.env.DEMO_DRAFTS_GO")).toBeLessThan(script.indexOf("loadEnvFile"));
    expect(script.indexOf("process.env.AI_ENABLED")).toBeLessThan(script.indexOf("loadEnvFile"));
    expect(JSON.parse(readFileSync("package.json", "utf8")).scripts["demo:drafts"]).toBe("tsx scripts/demo-drafts.ts");
  });
});

describe("a run", () => {
  it("says how many calls and how long before the first one", async () => {
    const run = setup();
    await runDemoDrafts(GO, run.options);
    const before = run.lines.slice(0, run.lines.indexOf("<call>")).join("\n");
    expect(before).toContain("Calls to make: 48");
    expect(before).toContain("Expected run time: about 26 to 52 minutes");
    expect(before).toContain(`Model: ${DEFAULT_GROQ_MODEL}`);
  });

  it("asks once for each of the 48 and writes the accepted ones, sorted, with their request, model and date", async () => {
    const run = setup();
    await expect(runDemoDrafts(GO, run.options)).resolves.toBe(0);
    expect(run.calls).toHaveLength(48);
    const file = run.file();
    expect(file).toHaveLength(48);
    const keys = file.map((e) => `${e.leadId}\n${e.language}`);
    expect(keys).toEqual([...keys].sort());
    for (const entry of file) {
      const job = DEMO_DRAFT_JOBS.find((j) => j.leadId === entry.leadId && j.language === entry.language)!;
      expect(entry.requestHash).toBe(emailRequestHash(DEFAULT_GROQ_MODEL, [job.input]));
      expect(entry.model).toBe(DEFAULT_GROQ_MODEL);
      expect(entry.date).toBe("2026-12-05");
    }
    expect(run.out()).toContain("[1/48]");
    expect(run.out()).toContain("[48/48]");
    expect(run.out()).toContain("Accepted: 48 of 48");
    expect(run.lines.filter((l) => l.startsWith("\n--- ") && l.includes(": accepted ---"))).toHaveLength(48);
  });

  it("keeps each accepted draft as soon as it comes", async () => {
    const run = setup();
    await runDemoDrafts(GO, run.options);
    expect(run.writes).toHaveLength(48);
    expect(preparedSchema.parse(JSON.parse(run.writes[0]))).toHaveLength(1);
  });

  it("does not ask again for what the file holds", async () => {
    const run = setup({ file: allBut(first, last) });
    await runDemoDrafts(GO, run.options);
    expect(run.out()).toContain("In the file already: 46. Calls to make: 2.");
    expect(run.calls).toHaveLength(2);
    expect(run.file()).toHaveLength(48);
    expect(run.file().filter((e) => e.model === "invented")).toHaveLength(46);
    expect(run.out()).toContain("Accepted: 48 of 48 (new in this run: 2)");
  });

  it("with all of them there makes no call", async () => {
    const run = setup({ file: allBut() });
    await expect(runDemoDrafts(GO, run.options)).resolves.toBe(0);
    expect(run.options.model).not.toHaveBeenCalled();
    expect(run.writes).toEqual([]);
  });

  it("says when a draft in the file is one today's checks reject, and does not ask for it by itself", async () => {
    const run = setup({ file: [...allBut(first), entryFor(first, { body: "Hello,\n\nwe have 900 customers." })] });
    await runDemoDrafts(GO, run.options);
    expect(run.calls).toHaveLength(0);
    expect(run.out()).toContain("today's checks reject it");
    expect(run.out()).toContain("Accepted: 47 of 48");
  });

  it("prints a rejected draft in full with its reasons, and does not write it", async () => {
    const reply: Reply = (prompt) => ({ ...plainParts(prompt), offer: "We have 900 customers." });
    const run = setup({ file: allBut(first), reply });
    await expect(runDemoDrafts(GO, run.options)).resolves.toBe(0);
    expect(run.writes).toEqual([]);
    const printed = run.lines.find((l) => l.startsWith(`\n--- ${first.leadId} (en): rejected ---`))!;
    expect(printed).toContain(`Reason: ${DRAFT_REASONS.number}: “900”.`);
    expect(printed).toContain("Subject: A short question");
    expect(printed).toContain("We have 900 customers.");
    expect(run.lines).toContain(`| ${first.leadId.replace("|", ", ")} | en | rejected: ${DRAFT_REASONS.number}: “900”. |`);
    expect(run.out()).toContain("Accepted: 47 of 48 (new in this run: 0). Rejected in this run: 1.");
  });

  it("refuses to touch a file it cannot read", async () => {
    const run = setup({ file: "{ not a list" });
    await expect(runDemoDrafts(GO, run.options)).resolves.toBe(1);
    expect(run.options.model).not.toHaveBeenCalled();
    expect(run.writes).toEqual([]);
    expect(run.out()).toContain("preparedDrafts.json");
  });

  it("stops at once where the server is not set up", async () => {
    const run = setup();
    // No model replaced and no key: nothing is sent (the network guard would fail the test).
    await expect(runDemoDrafts(GO, { ...run.options, model: undefined })).resolves.toBe(1);
    expect(run.out()).toContain("no answer (not_set_up)");
    expect(run.out()).toContain("not asked");
    expect(run.lines.filter((l) => /^\[\d+\/48\]/.test(l))).toHaveLength(1);
  });
});

describe("when the service says to wait (429)", () => {
  it("waits as long as the answer says and tries again", async () => {
    const run = setup({
      file: allBut(first),
      reply: (prompt, call) => {
        if (call < 3) throw refusal(429, { "retry-after": "7" });
        return plainParts(prompt);
      },
    });
    await expect(runDemoDrafts(GO, run.options)).resolves.toBe(0);
    expect(run.calls).toHaveLength(3);
    expect(run.waits).toEqual([7000, 7000]);
    expect(run.file()).toHaveLength(48);
  });

  it("tries at most twice more, then stops the run and keeps what it has", async () => {
    const run = setup({
      file: allBut(first, last),
      reply: () => {
        throw refusal(429, { "retry-after": "7" });
      },
    });
    await expect(runDemoDrafts(GO, run.options)).resolves.toBe(1);
    expect(run.calls).toHaveLength(3);
    expect(run.writes).toEqual([]);
    expect(run.out()).toContain("no answer (rate_limited)");
    expect(run.out()).toContain("Run the same command again later");
  });

  it("waits a minute when the answer names no time", async () => {
    const run = setup({
      file: allBut(first),
      reply: (prompt, call) => {
        if (call === 1) throw refusal(429);
        return plainParts(prompt);
      },
    });
    await runDemoDrafts(GO, run.options);
    expect(run.waits).toEqual([60_000]);
  });

  it("does not sit through a wait of more than ten minutes", async () => {
    const run = setup({
      file: allBut(first),
      reply: () => {
        throw refusal(429, { "retry-after": "3600" });
      },
    });
    await expect(runDemoDrafts(GO, run.options)).resolves.toBe(1);
    expect(run.calls).toHaveLength(1);
    expect(run.waits).toEqual([]);
    expect(run.out()).toContain("60 minutes");
  });

  it("does not try another failure again, and goes on to the next draft", async () => {
    const run = setup({
      file: allBut(first, last),
      reply: (prompt, call) => {
        if (call === 1) throw refusal(503);
        return plainParts(prompt);
      },
    });
    await expect(runDemoDrafts(GO, run.options)).resolves.toBe(0);
    expect(run.calls).toHaveLength(2);
    expect(run.file()).toHaveLength(47);
    expect(run.out()).toContain("no answer (unreachable)");
    expect(run.out()).toContain("AI call failed: error AI_APICallError | HTTP 503");
  });
});

describe("pacing", () => {
  it("keeps to the documented limits of the model", () => {
    expect(GROQ_LIMITS).toEqual({ requestsPerMinute: 30, tokensPerMinute: 8000, requestsPerDay: 1000, tokensPerDay: 200_000 });
  });

  it("counts on a request using its whole allowed answer", () => {
    const reserve = requestReserve(first.input);
    expect(reserve).toBeGreaterThan(4096);
    expect(reserve).toBeLessThan(GROQ_LIMITS.tokensPerMinute);
  });

  it.each([100, 1500, 2700, 4000, 7000])("never starts a call that could pass the tokens of a minute (%i tokens a call)", async (tokens) => {
    const run = setup({ tokens });
    await runDemoDrafts(GO, run.options);
    const asked = run.calls.length; // a very large use meets the day's limit before all 48
    expect(asked).toBe(Math.min(48, run.file().length));
    for (const [index, call] of run.calls.entries()) {
      const recent = run.calls.slice(0, index).filter((c) => call.at - c.at < 60_000);
      expect(recent.length).toBeLessThan(GROQ_LIMITS.requestsPerMinute);
      expect(recent.length * tokens + requestReserve(DEMO_DRAFT_JOBS[index].input)).toBeLessThanOrEqual(GROQ_LIMITS.tokensPerMinute);
    }
  });

  it("stops before the tokens of a day are passed", async () => {
    const run = setup({ tokens: 7000 });
    await expect(runDemoDrafts(GO, run.options)).resolves.toBe(1);
    expect(run.calls.length * 7000).toBeLessThanOrEqual(GROQ_LIMITS.tokensPerDay);
    expect(run.calls.length).toBeGreaterThan(20);
    expect(run.out()).toContain("tokens");
    expect(run.out()).toContain("not asked");
  });

  it("holds the requests of a minute too", async () => {
    let clock = 0;
    const waits: number[] = [];
    const pacer = createPacer({
      now: () => clock,
      pause: async (ms) => {
        waits.push(ms);
        clock += ms;
      },
    });
    for (let i = 0; i < GROQ_LIMITS.requestsPerMinute; i++) {
      await pacer.room(100);
      pacer.spent(1);
    }
    expect(waits).toEqual([]);
    await pacer.room(100);
    expect(clock).toBeGreaterThanOrEqual(60_000);
  });
});

describe("the same code path as POST /api/draft", () => {
  /** What would leave for Groq: every call is answered by a mocked fetch. */
  function mockedGroq(content: unknown) {
    const fetch = vi.fn(async () =>
      Response.json({
        id: "invented",
        object: "chat.completion",
        created: 0,
        model: DEFAULT_GROQ_MODEL,
        choices: [{ index: 0, message: { role: "assistant", content: JSON.stringify(content) }, finish_reason: "stop" }],
        usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
      }),
    );
    vi.stubGlobal("fetch", fetch);
    return fetch;
  }
  const sent = (fetch: ReturnType<typeof mockedGroq>) => {
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    return { url: String(url), body: JSON.parse(String(init.body)) };
  };

  it.each([first, last])("sends the same request body for $leadId ($language)", async (job) => {
    const content = JSON.parse((fixture("groq/email-good-en.json") as { content: { text: string }[] }).content[0].text);

    const script = mockedGroq(content);
    const run = setup({ file: allBut(job) });
    await runDemoDrafts({ ...GO, GROQ_API_KEY: KEY }, { ...run.options, model: undefined });
    expect(script).toHaveBeenCalledTimes(1);

    const route = mockedGroq(content);
    const code = "invented-access-code-long-000";
    vi.stubEnv("AI_ENABLED", "true");
    vi.stubEnv("GROQ_API_KEY", KEY);
    vi.stubEnv("PIPEFINCH_ACCESS_CODE", code);
    await POST(new Request("http://localhost/api/draft", { method: "POST", headers: { "Content-Type": "application/json", [ACCESS_HEADER]: code }, body: JSON.stringify(job.input) }));
    expect(route).toHaveBeenCalledTimes(1);

    expect(sent(script)).toEqual(sent(route));
  });
});
