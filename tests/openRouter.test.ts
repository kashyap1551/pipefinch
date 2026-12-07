import { afterEach, describe, expect, it, vi } from "vitest";
import { APICallError } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { OWNER_RUN } from "@/lib/ai/allowance";
import { DEFAULT_OPENROUTER_MODEL, draftApiKey, draftModelName, draftProvider, getDraftModel } from "@/lib/ai/draftProvider";
import { aiFailureKind, describeAiFailure, isSpendStop } from "@/lib/ai/failure";
import { DEFAULT_GROQ_MODEL, InvalidSettingError, MissingSettingError } from "@/lib/ai/model";
import { GENERATION_SETTINGS, generationSettings, OPENROUTER_GENERATION_SETTINGS, OPENROUTER_PROVIDER_PREFERENCES, OPENROUTER_SUPPORTED_PARAMETERS } from "@/lib/ai/settings";
import { DEMO_DRAFT_JOBS } from "@/lib/demo/prepared";
import { draftEmail, serverDraftDeps } from "@/lib/email/draft";
import { DRAFT_MESSAGES } from "@/lib/email/draftMessages";
import { DRAFT_REASONS } from "@/lib/email/draftMessages";
import { estimateLines, estimateRun, PRICE_PER_MILLION, RUN_CAP_USD, worstCallUsd } from "@/lib/eval/cost";
import { REAL_CASES, warehouseCase } from "@/lib/eval/emailCases";
import { runDemoDrafts } from "@/lib/eval/demoDraftsRun";
import { emailRequestHash, runEmailEval } from "@/lib/eval/emailRun";
import { fixture } from "./helpers";

// PF-38: the email drafts asked of OpenRouter (anthropic/claude-haiku-5.5) instead of Groq. Nothing here reaches the network: every
// request is caught by a stand-in for `fetch`, and the key is invented.

const KEY = "sk-or-v1-invented-not-a-key";
const ENV = { DRAFT_PROVIDER: "openrouter", OPENROUTER_API_KEY: KEY, AI_ENABLED: "true" };
const URL = "https://openrouter.ai/api/v1/chat/completions";
const warehouse = warehouseCase("en");
/** The routing options the reviewer asked for, written out here so that no change to the constant can hide a change to the request. */
const ROUTING = { data_collection: "deny", zdr: true, require_parameters: true };

/** What the good saved answer says, as OpenRouter's chat completion answer would carry it. */
const goodContent = () => (fixture("groq/email-good-en.json") as { content: { text: string }[] }).content[0].text;
const completion = (content = goodContent()) => ({
  id: "gen-invented",
  object: "chat.completion",
  created: 1,
  model: DEFAULT_OPENROUTER_MODEL,
  choices: [{ index: 0, finish_reason: "stop", message: { role: "assistant", content } }],
  usage: { prompt_tokens: 1000, completion_tokens: 150, total_tokens: 1150 },
});

type Seen = { url: string; headers: Record<string, string>; body: Record<string, unknown> };

/** A stand-in for fetch: answers one thing for every request, and keeps what each request carried. */
function stand(answer: () => Response) {
  const seen: Seen[] = [];
  const fetchImpl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    seen.push({ url: String(url), headers: Object.fromEntries(new Headers(init?.headers).entries()), body: JSON.parse(String(init?.body)) });
    return answer();
  });
  return { seen, fetchImpl: fetchImpl as unknown as typeof fetch, calls: fetchImpl };
}

const ok = () => Response.json(completion());
const out = () => {
  const lines: string[] = [];
  return { lines, log: (line: string) => void lines.push(line), text: () => lines.join("\n") };
};

afterEach(() => vi.unstubAllGlobals());

describe("which provider writes the drafts", () => {
  it("is Groq, with GROQ_MODEL, when nothing is set: nothing changes", () => {
    expect(draftProvider({})).toBe("groq");
    expect(draftProvider({ DRAFT_PROVIDER: "  " })).toBe("groq");
    expect(draftProvider({ DRAFT_PROVIDER: "groq", DRAFT_MODEL: "anthropic/claude-haiku-5.5" })).toBe("groq");
    expect(draftModelName({})).toBe(DEFAULT_GROQ_MODEL);
    expect(draftModelName({ GROQ_MODEL: "openai/gpt-oss-20b", DRAFT_MODEL: "anthropic/claude-haiku-5.5" })).toBe("openai/gpt-oss-20b");
    expect(draftApiKey({ GROQ_API_KEY: "g", OPENROUTER_API_KEY: "o" })).toBe("g");
    expect(generationSettings("groq")).toBe(GENERATION_SETTINGS);
  });

  it("is OpenRouter with DRAFT_PROVIDER=openrouter, and DRAFT_MODEL or Claude Haiku 5.5", () => {
    expect(draftProvider({ DRAFT_PROVIDER: "openrouter" })).toBe("openrouter");
    expect(draftProvider({ DRAFT_PROVIDER: " OpenRouter " })).toBe("openrouter");
    expect(draftModelName({ DRAFT_PROVIDER: "openrouter" })).toBe("anthropic/claude-haiku-5.5");
    expect(draftModelName({ DRAFT_PROVIDER: "openrouter", DRAFT_MODEL: "anthropic/claude-haiku-5.5" })).toBe("anthropic/claude-haiku-5.5");
    expect(draftModelName({ DRAFT_PROVIDER: "openrouter", DRAFT_MODEL: " other/model " })).toBe("other/model");
    expect(draftApiKey({ DRAFT_PROVIDER: "openrouter", GROQ_API_KEY: "g", OPENROUTER_API_KEY: "o" })).toBe("o");
  });

  it("refuses any other value, naming the setting and not the value", () => {
    expect(() => draftProvider({ DRAFT_PROVIDER: "openai" })).toThrow(InvalidSettingError);
    expect(() => draftProvider({ DRAFT_PROVIDER: "openai" })).toThrow("DRAFT_PROVIDER must be groq or openrouter");
    expect(draftApiKey({ DRAFT_PROVIDER: "openai", GROQ_API_KEY: "g" })).toBe("g"); // never throws: the failure line is built from it
  });

  it("says that the OpenRouter key is missing, by name, before any request", () => {
    expect(() => getDraftModel({ DRAFT_PROVIDER: "openrouter" })).toThrow(MissingSettingError);
    expect(() => getDraftModel({ DRAFT_PROVIDER: "openrouter" })).toThrow("OPENROUTER_API_KEY is not set");
    expect(() => getDraftModel({ DRAFT_PROVIDER: "openrouter", OPENROUTER_API_KEY: "  " })).toThrow("OPENROUTER_API_KEY is not set");
  });

  it("keeps the profile step on Groq whatever is set for the drafts", async () => {
    const source = await import("node:fs").then((fs) => fs.readFileSync("lib/icp/propose.ts", "utf8"));
    expect(source).toContain('import { getModel } from "../ai/model"');
    expect(source).not.toContain("draftProvider");
    expect(source).not.toContain("getDraftModel");
  });

  it("gives a wrong DRAFT_PROVIDER or a missing key as 'not set up' to the person, with no request", async () => {
    const stub = stand(ok);
    vi.stubGlobal("fetch", stub.fetchImpl);
    for (const env of [{ ...ENV, DRAFT_PROVIDER: "openai" }, { ...ENV, OPENROUTER_API_KEY: "" }]) {
      const result = await draftEmail(warehouse, { ...serverDraftDeps(env, OWNER_RUN), report: undefined });
      expect(result).toEqual({ ok: false, error: { kind: "not_set_up", message: DRAFT_MESSAGES.not_set_up } });
    }
    expect(stub.calls).not.toHaveBeenCalled();
  });
});

describe("every request to OpenRouter", () => {
  it("goes to the chat completions address with the key as a bearer token, for the model that was set", async () => {
    const stub = stand(ok);
    const result = await draftEmail(warehouse, { ...serverDraftDeps(ENV, OWNER_RUN), model: () => getDraftModel(ENV, stub.fetchImpl), report: undefined });
    expect(result.ok).toBe(true);
    expect(stub.seen).toHaveLength(1);
    expect(stub.seen[0].url).toBe(URL);
    expect(stub.seen[0].headers.authorization).toBe(`Bearer ${KEY}`);
    expect(stub.seen[0].body.model).toBe("anthropic/claude-haiku-5.5");
  });

  it("asks for no data collection and Zero Data Retention, and for providers that support every parameter", async () => {
    expect(OPENROUTER_PROVIDER_PREFERENCES).toEqual({ data_collection: "deny", zdr: true, require_parameters: true });
    const stub = stand(ok);
    await draftEmail(warehouse, { ...serverDraftDeps(ENV, OWNER_RUN), model: () => getDraftModel(ENV, stub.fetchImpl), report: undefined });
    expect(stub.seen[0].body.provider).toEqual(ROUTING);
  });

  it("carries those options on every attempt, the one the library sends again too", async () => {
    const failing = stand(() => Response.json({ error: { code: 503, message: "Invented: busy." } }, { status: 503 }));
    const retried = await draftEmail(warehouse, { ...serverDraftDeps(ENV, OWNER_RUN), model: () => getDraftModel(ENV, failing.fetchImpl), report: undefined, maxRetries: 1 });
    expect(retried.ok).toBe(false);
    expect(failing.seen).toHaveLength(2);
    for (const request of failing.seen) expect(request.body.provider).toEqual(ROUTING);
  }, 20_000);

  it("carries those options in every request of a run of the eval, and the run does not wait a minute between two", async () => {
    const stub = stand(ok);
    vi.stubGlobal("fetch", stub.fetchImpl);
    const pause = vi.fn();
    await runEmailEval([], { ...ENV, EMAIL_EVAL_GO: "yes" }, { log: () => {}, pause });
    expect(stub.seen).toHaveLength(5);
    expect(pause).not.toHaveBeenCalled();
    for (const request of stub.seen) {
      expect(request.url).toBe(URL);
      expect(request.body.provider).toEqual(ROUTING);
    }
  });

  // The proof the reviewer asked for: with require_parameters on, a parameter the model's endpoints do not list would leave no provider,
  // so the body may hold only what the page lists as supported (OPENROUTER_SUPPORTED_PARAMETERS, read 2026-12-07), plus the three parts
  // that are not settings: the model, the messages and the routing options.
  it("holds only settings that the model's OpenRouter endpoints list as supported", async () => {
    const stub = stand(ok);
    await draftEmail(warehouse, { ...serverDraftDeps(ENV, OWNER_RUN), model: () => getDraftModel(ENV, stub.fetchImpl), report: undefined });
    const body = stub.seen[0].body;
    const allowed = new Set<string>(["model", "messages", "provider", ...OPENROUTER_SUPPORTED_PARAMETERS]);
    expect(Object.keys(body).filter((key) => !allowed.has(key))).toEqual([]);
    for (const unsupported of ["temperature", "seed", "top_p", "top_k", "frequency_penalty", "presence_penalty", "reasoning_effort", "reasoning", "include_reasoning", "stop", "tools", "plugins", "usage", "stream", "stream_options", "service_tier"]) {
      expect(body, unsupported).not.toHaveProperty(unsupported);
    }
    expect(JSON.stringify(body)).not.toMatch(/groq|reasoningEffort|strictJsonSchema|structuredOutputs/i);
    // what is there: the length of the answer, and the answer format
    expect(body.max_tokens).toBe(OPENROUTER_GENERATION_SETTINGS.maxOutputTokens);
    expect((body.response_format as { type: string }).type).toBe("json_schema");
  });

  it("does not send the Groq settings: the OpenRouter settings hold no seed, no temperature and no Groq options", () => {
    expect(OPENROUTER_GENERATION_SETTINGS).toEqual({ maxOutputTokens: 4096 });
    expect(GENERATION_SETTINGS).toHaveProperty("seed");
    expect(GENERATION_SETTINGS).toHaveProperty("temperature");
    expect([...OPENROUTER_SUPPORTED_PARAMETERS]).toEqual(["max_tokens", "response_format"]);
  });

  it("reads the answer, and our checks judge it as they judge any draft", async () => {
    const stub = stand(ok);
    const result = await draftEmail(warehouse, { ...serverDraftDeps(ENV, OWNER_RUN), model: () => getDraftModel(ENV, stub.fetchImpl), report: undefined });
    expect(result).toMatchObject({ ok: true, source: "ai" });
    const bad = stand(() => Response.json(completion(JSON.stringify({ subject: "Hello", greeting: "Hello Jane Sample,", reason: "I am reaching out about lighting.", offer: "We make lighting.", ask: "Would a call help?", closing: "Kind regards", factsUsed: [] }))));
    const refused = await draftEmail(warehouse, { ...serverDraftDeps(ENV, OWNER_RUN), model: () => getDraftModel(ENV, bad.fetchImpl), report: undefined });
    expect(refused).toMatchObject({ ok: false, error: { kind: "rejected" } });
    expect(refused.ok ? "" : refused.error.message).toContain(DRAFT_REASONS.banned);
  });
});

describe("a failed call to OpenRouter", () => {
  const apiError = (statusCode: number, body: unknown) => new APICallError({ message: "invented", url: URL, requestBodyValues: {}, statusCode, responseBody: JSON.stringify(body) });

  it("counts 402 and 403 as a refusal for money, and 429 and 500 as something else", () => {
    expect(isSpendStop(apiError(402, { error: { code: 402, message: "Insufficient credits" } }))).toBe(true);
    expect(isSpendStop(apiError(403, { error: { code: 403, message: "Key limit exceeded" } }))).toBe(true);
    expect(isSpendStop(apiError(429, { error: { code: 429, message: "Rate limited" } }))).toBe(false);
    expect(isSpendStop(apiError(500, { error: { code: 500, message: "Down" } }))).toBe(false);
    expect(isSpendStop(new Error("invented"))).toBe(false);
    expect(aiFailureKind(apiError(402, {}))).toBe("not_set_up");
    expect(aiFailureKind(apiError(403, {}))).toBe("not_set_up");
  });

  // https://openrouter.ai/docs/api-reference/errors: "the returned HTTP response status will be `200`" when the error happens while the
  // model writes, "any error ... emitted in the response body".
  it("counts a 200 answer with an error in its body as a failed call, and reads the error's own code", async () => {
    const stub = stand(() => Response.json({ error: { code: 500, message: "Invented: the provider broke while writing." } }));
    const lines: string[] = [];
    const result = await draftEmail(warehouse, { ...serverDraftDeps(ENV, OWNER_RUN), model: () => getDraftModel(ENV, stub.fetchImpl), report: (error, context) => lines.push(describeAiFailure(error, context)) });
    expect(result).toEqual({ ok: false, error: { kind: "unreachable", message: DRAFT_MESSAGES.unreachable } });
    expect(stub.calls).toHaveBeenCalledTimes(1); // an answer, however bad, is not sent again
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("HTTP 200");
    expect(lines[0]).toContain("code 500");
    expect(lines[0]).toContain("the provider broke while writing");
  });

  it("stops on a 200 answer that carries a 402 or a 403", async () => {
    for (const code of [402, 403]) {
      const stub = stand(() => Response.json({ error: { code, message: "Invented: money." } }));
      let stopped = false;
      const result = await draftEmail(warehouse, { ...serverDraftDeps(ENV, OWNER_RUN), model: () => getDraftModel(ENV, stub.fetchImpl), report: (error) => void (stopped = isSpendStop(error)) });
      expect(result.ok).toBe(false);
      expect(stopped, String(code)).toBe(true);
    }
  });

  it("never writes the key into the line about the failure", () => {
    const error = apiError(401, { error: { code: 401, message: `Invented: bad key ${KEY} and Bearer ${KEY}` } });
    const line = describeAiFailure(error, { key: KEY });
    expect(line).not.toContain(KEY);
    expect(line).not.toContain("sk-or-");
    expect(describeAiFailure(error, {})).not.toContain("sk-or-v1");
  });
});

describe("the eval with OpenRouter", () => {
  const go = { ...ENV, EMAIL_EVAL_GO: "yes" };

  it("names the provider and the model in its first line, and has a request hash that is not Groq's", async () => {
    const dry = out();
    await runEmailEval(["--dry"], { DRAFT_PROVIDER: "openrouter" }, { log: dry.log });
    expect(dry.lines[0]).toMatch(/^Request hash: [0-9a-f]{10} \(provider openrouter, model anthropic\/claude-haiku-5\.5, 5 drafts\)$/);
    const groq = out();
    await runEmailEval(["--dry"], {}, { log: groq.log });
    // PF-39: the answer in parts and rules 1 and 20 changed the request: it was 44e02048dc.
    expect(groq.lines[0]).toMatch(/^Request hash: ee24daacb1 \(provider groq, model openai\/gpt-oss-120b, 5 drafts\)$/);
    expect(dry.lines[0].split(" ")[2]).not.toBe("ee24daacb1");
    // the hash follows the provider, the model, and the routing options
    const hash = (model: string, provider: "groq" | "openrouter") => emailRequestHash(model, REAL_CASES, provider);
    expect(hash("anthropic/claude-haiku-5.5", "openrouter")).not.toBe(hash("anthropic/claude-haiku-5.5", "groq"));
    expect(hash("anthropic/claude-haiku-5.5", "openrouter")).not.toBe(hash("other/model", "openrouter"));
    expect(emailRequestHash(DEFAULT_GROQ_MODEL)).toBe("ee24daacb1");
  });

  it("prints the cost estimate before any call, and in --dry, where there is no call", async () => {
    const events: string[] = [];
    const stub = stand(() => {
      events.push("call");
      return ok();
    });
    vi.stubGlobal("fetch", stub.fetchImpl);
    await runEmailEval([], go, { log: (line) => void events.push(line), pause: async () => {} });
    const estimate = events.findIndex((line) => line.startsWith("Cost estimate:"));
    expect(estimate).toBeGreaterThan(-1);
    expect(estimate).toBeLessThan(events.indexOf("call"));
    expect(events[estimate]).toContain("$0.10 per million");
    expect(events[estimate]).toContain("$0.50 per million");
    expect(events[estimate + 1]).toContain("Hard cap for this run: $0.5000");

    const dry = out();
    await runEmailEval(["--dry"], { DRAFT_PROVIDER: "openrouter" }, { log: dry.log });
    expect(dry.text()).toContain("Cost estimate:");
    const groq = out();
    await runEmailEval(["--dry"], {}, { log: groq.log });
    expect(groq.text()).not.toContain("Cost estimate:");
  });

  it("estimates far under its cap for the five cases, from the documented prices", () => {
    expect(PRICE_PER_MILLION).toEqual({ input: 0.1, output: 0.5 });
    expect(RUN_CAP_USD).toBe(0.5);
    const { inputTokens, likelyUsd, worstUsd } = estimateRun(REAL_CASES);
    expect(inputTokens).toBeGreaterThan(1000);
    expect(likelyUsd).toBeLessThan(worstUsd);
    expect(worstUsd).toBeLessThan(0.05);
    expect(worstUsd).toBeCloseTo(REAL_CASES.reduce((sum, input) => sum + worstCallUsd(input), 0), 10);
    expect(estimateLines(REAL_CASES)).toHaveLength(2);
  });

  it("makes no call that could take the run past its cap", async () => {
    const stub = stand(ok);
    vi.stubGlobal("fetch", stub.fetchImpl);
    const log = out();
    await expect(runEmailEval([], go, { log: log.log, pause: async () => {}, capUsd: 0.0001 })).resolves.toBe(1);
    expect(stub.calls).not.toHaveBeenCalled();
    expect(log.text()).toContain("Stopped before warehouse-en");
    expect(log.text()).toContain("No further call was made");
  });

  it("stops after the call that would leave no room for the next one", async () => {
    const stub = stand(ok);
    vi.stubGlobal("fetch", stub.fetchImpl);
    const log = out();
    // room for the first call's worst case, and not for a second one after it has been counted
    const cap = worstCallUsd(REAL_CASES[0]) + 0.0005;
    await expect(runEmailEval([], go, { log: log.log, pause: async () => {}, capUsd: cap })).resolves.toBe(1);
    expect(stub.calls.mock.calls.length).toBeLessThan(5);
    expect(stub.calls.mock.calls.length).toBeGreaterThanOrEqual(1);
    expect(log.text()).toMatch(/Stopped before \S+: this run has cost about \$/);
  });

  it.each([402, 403])("stops cleanly on a %i: one request, a plain line, the rest not asked", async (status) => {
    const stub = stand(() => Response.json({ error: { code: status, message: "Invented: no credit." } }, { status }));
    vi.stubGlobal("fetch", stub.fetchImpl);
    const log = out();
    await expect(runEmailEval([], go, { log: log.log, pause: async () => {} })).resolves.toBe(1);
    expect(stub.calls).toHaveBeenCalledTimes(1);
    expect(log.text()).toContain("Stopped after warehouse-en: OpenRouter refused the request for money (HTTP 402, no credits left, or 403, the key's limit is spent). No further call was made.");
    expect(log.text()).toContain("| warehouse-en | en | no answer (not_set_up) |");
    expect(log.text()).not.toContain("| warehouse-de |");
    expect(log.text()).not.toContain(KEY);
  });

  it("stops cleanly on a 200 answer that carries a 402", async () => {
    const stub = stand(() => Response.json({ error: { code: 402, message: "Invented: no credit." } }));
    vi.stubGlobal("fetch", stub.fetchImpl);
    const log = out();
    await expect(runEmailEval([], go, { log: log.log, pause: async () => {} })).resolves.toBe(1);
    expect(stub.calls).toHaveBeenCalledTimes(1);
    expect(log.text()).toContain("Stopped after warehouse-en");
  });

  it("does not stop on a 429: that is a wait, not a refusal for money", async () => {
    const stub = stand(() => Response.json({ error: { code: 429, message: "Invented: slow down." } }, { status: 429 }));
    vi.stubGlobal("fetch", stub.fetchImpl);
    const log = out();
    await expect(runEmailEval(["--only", "email-good-en"], go, { log: log.log })).resolves.toBe(0);
    expect(stub.calls).toHaveBeenCalledTimes(1);
    expect(log.text()).toContain("no answer (rate_limited)");
    expect(log.text()).not.toContain("Stopped");
  });

  it("still waits a minute between two calls with Groq, as before", async () => {
    const pause = vi.fn();
    const model = () => new MockLanguageModelV4({ doGenerate: async () => fixture("groq/email-good-en.json") as never });
    await runEmailEval([], { EMAIL_EVAL_GO: "yes", AI_ENABLED: "true" }, { log: () => {}, model, pause });
    expect(pause).toHaveBeenCalledTimes(4);
  });

  it("refuses a wrong DRAFT_PROVIDER before anything is asked", async () => {
    const stub = stand(ok);
    vi.stubGlobal("fetch", stub.fetchImpl);
    const log = out();
    await expect(runEmailEval([], { ...go, DRAFT_PROVIDER: "openai" }, { log: log.log })).resolves.toBe(1);
    expect(log.text()).toContain("No call was made. DRAFT_PROVIDER must be groq or openrouter.");
    expect(stub.calls).not.toHaveBeenCalled();
  });
});

describe("the prepared-drafts run with OpenRouter", () => {
  it("asks with the same routing options, names the provider, and stops on a 402 after one request", async () => {
    const stub = stand(() => Response.json({ error: { code: 402, message: "Invented: no credit." } }, { status: 402 }));
    vi.stubGlobal("fetch", stub.fetchImpl);
    const log = out();
    let clock = 1_000_000;
    const writes: string[] = [];
    const code = await runDemoDrafts(
      { ...ENV, DEMO_DRAFTS_GO: "yes" },
      { log: log.log, read: () => "[]", write: (text) => void writes.push(text), pause: async (ms) => void (clock += ms), now: () => clock },
    );
    expect(code).toBe(1);
    expect(stub.calls).toHaveBeenCalledTimes(1);
    expect(stub.seen[0].body.provider).toEqual(ROUTING);
    expect(stub.seen[0].body.model).toBe("anthropic/claude-haiku-5.5");
    expect(log.text()).toContain("Provider: openrouter. Model: anthropic/claude-haiku-5.5");
    expect(log.text()).toContain("OpenRouter refused the request for money");
    expect(writes).toEqual([]);
    expect(log.text()).not.toContain(KEY);
  });

  // PF-40, part C.
  it.each([402, 403])("stops cleanly on a %i after one request, with a plain line and nothing written", async (status) => {
    const stub = stand(() => Response.json({ error: { code: status, message: "Invented: no credit." } }, { status }));
    vi.stubGlobal("fetch", stub.fetchImpl);
    const log = out();
    const writes: string[] = [];
    await expect(runDemoDrafts({ ...ENV, DEMO_DRAFTS_GO: "yes" }, { log: log.log, read: () => "[]", write: (text) => void writes.push(text), pause: async () => {} })).resolves.toBe(1);
    expect(stub.calls).toHaveBeenCalledTimes(1);
    expect(log.text()).toContain("OpenRouter refused the request for money (HTTP 402, no credits left, or 403, the key's limit is spent). No further call was made.");
    expect(writes).toEqual([]);
  });

  it("waits for no Groq limit, and prints the cost estimate and the cap before the first call", async () => {
    const events: string[] = [];
    const stub = stand(() => {
      events.push("call");
      return Response.json(completion());
    });
    vi.stubGlobal("fetch", stub.fetchImpl);
    const pause = vi.fn(async () => {});
    await runDemoDrafts({ ...ENV, DEMO_DRAFTS_GO: "yes" }, { log: (line) => void events.push(line), read: () => "[]", write: () => {}, pause });
    // 48 drafts, every one asked for; none of the minute waits of Groq's limits.
    expect(stub.calls).toHaveBeenCalledTimes(48);
    expect(pause).not.toHaveBeenCalled();
    const estimate = events.findIndex((line) => line.startsWith("Cost estimate: 48 calls"));
    expect(estimate).toBeGreaterThan(-1);
    expect(estimate).toBeLessThan(events.indexOf("call"));
    expect(events[estimate + 1]).toContain("Hard cap for this run: $0.5000");
    const text = events.join("\n");
    expect(text).not.toContain("Expected run time");
    expect(text).not.toContain("Limits kept to");
    expect(text).not.toContain("waiting");
    expect(text).toMatch(/Counted cost of this run: about \$0\.\d{4} \(cap \$0\.5000;/);
  });

  it("keeps its cap: no call that could take the run past it, and the line says so", async () => {
    const stub = stand(() => Response.json(completion()));
    vi.stubGlobal("fetch", stub.fetchImpl);
    const log = out();
    const first = DEMO_DRAFT_JOBS[0];
    // room for the first call's worst case, and not for a second one after the first has been counted
    const capUsd = worstCallUsd(first.input) + 0.0005;
    await expect(runDemoDrafts({ ...ENV, DEMO_DRAFTS_GO: "yes" }, { log: log.log, read: () => "[]", write: () => {}, pause: async () => {}, capUsd })).resolves.toBe(1);
    expect(stub.calls.mock.calls.length).toBeGreaterThanOrEqual(1);
    expect(stub.calls.mock.calls.length).toBeLessThan(48);
    expect(log.text()).toMatch(/Stopped before .+ \((en|de)\): this run has cost about \$\d\.\d{4}, and one more call could take it past its cap of \$/);
    expect(log.text()).toContain("No further call was made.");
  });

  it("makes the whole run's cap $0.50 by default", () => {
    expect(RUN_CAP_USD).toBe(0.5);
  });
});
