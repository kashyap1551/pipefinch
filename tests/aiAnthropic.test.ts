import { generateText, Output } from "ai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { answerFormat } from "@/lib/ai/answerFormat";
import { anthropicModel } from "@/lib/ai/anthropic";
import { createBudget, BudgetStopError } from "@/lib/ai/budget";
import { aiFailureKind } from "@/lib/ai/failure";
import { createLimiter, estimateTokens, MAX_AT_ONCE, MAX_PROMPT_TOKENS, PromptTooLargeError } from "@/lib/ai/guard";
import { MissingSettingError } from "@/lib/ai/model";
import { AI_STEPS } from "@/lib/ai/models";
import { costUsd } from "@/lib/ai/prices";
import { aiProvider, stepModel } from "@/lib/ai/provider";
import { draftSchema } from "@/lib/email/draftParts";
import { modelAnswerSchema } from "@/lib/icp/proposal";
import { loggedModel } from "@/lib/log/aiCall";
import { briefSchema } from "@/lib/research/brief";
import { signalsSchema } from "@/lib/research/signals";
import { exampleIcp, exampleLead } from "./helpers";

// PF-73: the Anthropic API directly, and the limits on what an AI call may cost. Nothing here reaches the network.

let printed: string[];

beforeEach(() => {
  vi.resetModules();
  printed = [];
  vi.spyOn(console, "log").mockImplementation((...parts) => void printed.push(parts.join(" ")));
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const KEY = "sk-ant-invented-not-a-key";
const schema = z.strictObject({ word: z.string() });

const message = (text: string, extra: Record<string, unknown> = {}) => ({
  id: "msg_invented",
  type: "message",
  role: "assistant",
  model: "claude-sonnet-5-5",
  content: [{ type: "thinking", thinking: "", signature: "invented" }, { type: "text", text }],
  stop_reason: "end_turn",
  stop_sequence: null,
  usage: { input_tokens: 1000, output_tokens: 200 },
  ...extra,
});

const apiError = (status: number, type: string) => Response.json({ type: "error", error: { type, message: "invented" } }, { status, headers: { "retry-after-ms": "1" } });

function fake(...queue: (() => Response)[]) {
  return vi.fn<typeof fetch>(async () => (queue.length > 1 ? queue.shift()! : queue[0])());
}

const ask = (fetch: typeof globalThis.fetch, options: { maxRetries?: number } = {}) =>
  generateText({
    model: anthropicModel({ apiKey: KEY, model: "claude-sonnet-5-5", effort: "medium", fetch }),
    instructions: "Answer with one word.",
    prompt: "<text>hello</text>",
    output: Output.object({ schema: answerFormat(schema) }),
    maxOutputTokens: 1234,
    // Sent by the settings of other providers; the Messages API of today rejects it, so it must not travel.
    temperature: 0,
    ...options,
  });

describe("the steps and their models", () => {
  it("names one model for each AI step, in one place", () => {
    expect(Object.keys(AI_STEPS).sort()).toEqual(["brief", "draft", "meaning", "profile", "research", "titles"]);
    expect(AI_STEPS.draft.model).toBe("claude-haiku-5-5");
    for (const step of ["profile", "research", "brief"] as const) expect(AI_STEPS[step].model, step).toBe("claude-sonnet-5-5");
    for (const [name, step] of Object.entries(AI_STEPS)) {
      expect(step.maxTokens, name).toBeGreaterThan(0);
      expect(step.timeoutMs, name).toBeGreaterThan(0);
      expect(step.promptVersion, name).toMatch(/^[a-z]+-\d+$/);
    }
  });

  it("stays on OpenRouter until the setting says Anthropic", () => {
    expect(aiProvider({})).toBe("openrouter");
    expect(aiProvider({ AI_PROVIDER: " " })).toBe("openrouter");
    expect(aiProvider({ AI_PROVIDER: "openrouter" })).toBe("openrouter");
    expect(aiProvider({ AI_PROVIDER: "Anthropic" })).toBe("anthropic");
    expect(() => aiProvider({ AI_PROVIDER: "claude" })).toThrow(/AI_PROVIDER must be openrouter or anthropic/);
  });

  it("fails closed without the key, naming it", () => {
    expect(() => stepModel("research", { AI_PROVIDER: "anthropic", OPENROUTER_API_KEY: "sk-or-invented" })).toThrow(new MissingSettingError("ANTHROPIC_API_KEY"));
    expect(() => stepModel("research", { ANTHROPIC_API_KEY: KEY })).toThrow(new MissingSettingError("OPENROUTER_API_KEY"));
  });
});

describe("a call to the Anthropic API", () => {
  it("sends the model, a max_tokens, the effort and the answer format, and no sampling settings", async () => {
    const fetch = fake(() => Response.json(message('{"word":"hi"}')));
    const result = await ask(fetch);
    expect(result.output).toEqual({ word: "hi" });
    expect(result.usage.inputTokens).toBe(1000);
    expect(result.usage.outputTokens).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(String(url)).toBe("https://api.anthropic.com/v1/messages");
    // SDK 1.x (API version 2026-10-21) carries the key as a bearer token.
    expect(new Headers(init?.headers).get("authorization")).toBe(`Bearer ${KEY}`);
    const body = JSON.parse(String(init?.body));
    expect(body.model).toBe("claude-sonnet-5-5");
    expect(body.max_tokens).toBe(1234);
    expect(body.system).toBe("Answer with one word.");
    expect(body.messages).toEqual([{ role: "user", content: "<text>hello</text>" }]);
    expect(body.output_config.effort).toBe("medium");
    expect(body.output_config.format.type).toBe("json_schema");
    expect(body.output_config.format.schema.additionalProperties).toBe(false);
    for (const banned of ["temperature", "top_p", "top_k", "thinking", "stream"]) expect(body, banned).not.toHaveProperty(banned);
  });

  it.each([
    [429, "rate_limit_error"],
    [529, "overloaded_error"],
  ])("tries again after a %i, and then succeeds", async (status, type) => {
    const fetch = fake(
      () => apiError(status, type),
      () => Response.json(message('{"word":"hi"}')),
    );
    expect((await ask(fetch)).output).toEqual({ word: "hi" });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("gives up after two more tries", async () => {
    const fetch = fake(() => apiError(529, "overloaded_error"));
    const error = await ask(fetch).catch((e: unknown) => e);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(aiFailureKind(error)).toBe("unreachable");
  });

  it.each([
    [400, "invalid_request_error", "bad_response"],
    [401, "authentication_error", "not_set_up"],
    [500, "api_error", "unreachable"],
  ] as const)("does not send a %i again", async (status, type, kind) => {
    const fetch = fake(() => apiError(status, type));
    const error = await ask(fetch).catch((e: unknown) => e);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(aiFailureKind(error)).toBe(kind);
  });

  it.each([
    ["profile", modelAnswerSchema],
    ["draft", draftSchema],
    ["research", signalsSchema],
    ["brief", briefSchema],
  ] as const)("can send the answer format of the %s step", async (_step, format) => {
    const fetch = fake(() => apiError(400, "invalid_request_error"));
    const model = anthropicModel({ apiKey: KEY, model: "claude-sonnet-5-5", effort: "medium", fetch });
    await generateText({ model, prompt: "hello", maxOutputTokens: 100, output: Output.object({ schema: answerFormat(format as z.ZodType<unknown>) }) }).catch(() => {});
    expect(fetch).toHaveBeenCalledTimes(1);
    const sent = JSON.stringify(JSON.parse(String(fetch.mock.calls[0][1]?.body)).output_config.format.schema);
    // What the API does not take in a schema (structured outputs, "JSON Schema limitations").
    for (const banned of ['"minLength"', '"maxLength"', '"minimum"', '"maximum"', '"maxItems"', '"oneOf"', "$schema"]) expect(sent, banned).not.toContain(banned);
    expect(sent).toContain('"additionalProperties":false');
  });

  it("treats a refusal and a cut-off answer as an answer we cannot use", async () => {
    for (const stop_reason of ["refusal", "max_tokens"]) {
      const error = await ask(fake(() => Response.json(message('{"wor', { stop_reason }))))
        .then((r) => r.output)
        .catch((e: unknown) => e);
      expect(aiFailureKind(error), stop_reason).toBe("bad_response");
    }
  });
});

describe("what a call may cost", () => {
  it("is priced from the table: Haiku $0.10 and $0.50, Sonnet $2 and $10 a million tokens", () => {
    expect(costUsd("anthropic", "claude-sonnet-5-5", 1_000_000, 1_000_000)).toBe(12);
    expect(costUsd("anthropic", "claude-haiku-5-5", 1_000_000, 1_000_000)).toBe(0.6);
    expect(costUsd("openrouter", "anthropic/claude-sonnet-5.5", 1000, 200)).toBe(0.004);
    expect(costUsd("anthropic", "invented-model", 1000, 200)).toBeNull();
    expect(costUsd("anthropic", "claude-sonnet-5-5", null, 200)).toBeNull();
  });

  it("writes one line for each call, with the step, the prompt version and the cost in dollars", async () => {
    const fetch = fake(() => Response.json(message('{"word":"hi"}')));
    await generateText({
      model: loggedModel(anthropicModel({ apiKey: KEY, model: "claude-sonnet-5-5", effort: "medium", fetch }), "/api/research", "invented instructions", "research"),
      prompt: "hello",
      maxOutputTokens: 100,
    });
    expect(printed).toHaveLength(1);
    expect(JSON.parse(printed[0])).toMatchObject({ event: "call", route: "/api/research", step: "research", promptVersion: AI_STEPS.research.promptVersion, provider: "anthropic", model: "claude-sonnet-5-5", ok: true, status: 200, tokensIn: 1000, tokensOut: 200, costUsd: 0.004 });
    expect(JSON.parse(printed[0]).ms).toEqual(expect.any(Number));
    expect(printed[0]).not.toContain("hello");
    expect(printed[0]).not.toContain(KEY);
  });

  it("refuses a prompt of 100,000 tokens or more before it is sent", async () => {
    expect(MAX_PROMPT_TOKENS).toBe(100_000);
    // Counted high: two bytes to a token.
    expect(estimateTokens("abcd")).toBe(2);
    expect(estimateTokens("ü".repeat(10))).toBe(10);
    const fetch = fake(() => Response.json(message('{"word":"hi"}')));
    const model = loggedModel(anthropicModel({ apiKey: KEY, model: "claude-sonnet-5-5", effort: "medium", fetch }), "/api/research", "i", "research");
    const error = await generateText({ model, prompt: "x".repeat(MAX_PROMPT_TOKENS * 2), maxOutputTokens: 100 }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(PromptTooLargeError);
    expect(fetch).not.toHaveBeenCalled();
    expect(printed).toEqual([]);
  });

  it("runs two calls at once at most", async () => {
    expect(MAX_AT_ONCE).toBe(2);
    const limit = createLimiter(MAX_AT_ONCE);
    let running = 0;
    let most = 0;
    const job = () =>
      limit(async () => {
        most = Math.max(most, ++running);
        await new Promise((done) => setTimeout(done, 5));
        running--;
        return true;
      });
    await Promise.all([job(), job(), job(), job(), job()]);
    expect(most).toBe(2);
  });

  it("frees its place when a call fails", async () => {
    const limit = createLimiter(1);
    await expect(limit(async () => Promise.reject(new Error("invented")))).rejects.toThrow("invented");
    await expect(limit(async () => "next")).resolves.toBe("next");
  });

  it("stops before a run could pass its budget, and counts what was really spent", async () => {
    // Worst case of one call: 3 bytes -> 2 tokens in, 100,000 out at $10 a million: just over $1.
    const budget = createBudget(2);
    const fetch = fake(() => Response.json(message('{"word":"hi"}')));
    const model = () => budget.watch(anthropicModel({ apiKey: KEY, model: "claude-sonnet-5-5", effort: "medium", fetch }));
    await generateText({ model: model(), prompt: "abc", maxOutputTokens: 100_000 });
    expect(budget.spentUsd()).toBeCloseTo(0.004, 6);
    const error = await generateText({ model: model(), prompt: "abc", maxOutputTokens: 200_000 }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BudgetStopError);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("counts a call that failed at its worst case", async () => {
    const budget = createBudget(2);
    const model = budget.watch(anthropicModel({ apiKey: KEY, model: "claude-sonnet-5-5", effort: "medium", fetch: fake(() => apiError(500, "api_error")) }));
    await generateText({ model, prompt: "abc", maxOutputTokens: 10_000 }).catch(() => {});
    expect(budget.spentUsd()).toBeGreaterThanOrEqual(0.1);
  });
});

// ---- The two steps that existed, with the setting on Anthropic ----

const CODE = "invented-access-code-long";
const DESCRIPTION = "We sell route-planning software to mid-sized logistics companies in Germany.";

async function post(name: "draft" | "profile") {
  const body = name === "draft" ? { lead: exampleLead(), icp: exampleIcp(), sellerDescription: DESCRIPTION, language: "en" } : { description: DESCRIPTION };
  const { POST } = (await import(/* @vite-ignore */ `@/app/api/${name}/route`)) as { POST: (request: Request) => Promise<Response> };
  return POST(new Request(`http://localhost/api/${name}`, { method: "POST", headers: { "Content-Type": "application/json", "x-pipefinch-access-code": CODE }, body: JSON.stringify(body) }));
}

function anthropicEnv() {
  vi.stubEnv("AI_ENABLED", "true");
  vi.stubEnv("PIPEFINCH_ACCESS_CODE", CODE);
  vi.stubEnv("AI_PROVIDER", "anthropic");
  vi.stubEnv("GROQ_API_KEY", "invented-groq-key");
}

describe.each([
  ["profile", "claude-sonnet-5-5"],
  ["draft", "claude-haiku-5-5"],
] as const)("POST /api/%s with AI_PROVIDER=anthropic", (name, model) => {
  it("asks Anthropic, with the step's model and a max_tokens", async () => {
    anthropicEnv();
    vi.stubEnv("ANTHROPIC_API_KEY", KEY);
    const mock = fake(() => apiError(400, "invalid_request_error"));
    vi.stubGlobal("fetch", mock);
    await post(name);
    expect(mock).toHaveBeenCalledTimes(1);
    expect(String(mock.mock.calls[0][0])).toBe("https://api.anthropic.com/v1/messages");
    const sent = JSON.parse(String(mock.mock.calls[0][1]?.body));
    expect(sent.model).toBe(model);
    expect(sent.max_tokens).toBe(AI_STEPS[name].maxTokens);
  });

  it("sends nothing anywhere without the Anthropic key, though other keys are there", async () => {
    anthropicEnv();
    const response = await post(name); // the network guard fails the test if anything is sent
    expect(response.status).toBe(503);
    expect((await response.json()).error.kind).toBe("not_set_up");
  });
});
