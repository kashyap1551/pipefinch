import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_GROQ_MODEL } from "@/lib/ai/model";
import { AI_STEPS } from "@/lib/ai/models";
import { readEmailInstructions } from "@/lib/email/instructions";
import { runDemoDrafts } from "@/lib/eval/demoDraftsRun";
import { runEmailEval } from "@/lib/eval/emailRun";
import { runEval } from "@/lib/eval/run";
import { readInstructions } from "@/lib/icp/instructions";
import { logCall, type Call } from "@/lib/log/call";
import { askCity } from "@/lib/osm/ask";
import { exampleIcp, exampleLead, fixture } from "./helpers";

// PF-47 part B: one log line for each call to a provider, built only from an allowlist of fields. Nothing here reaches the network.

const FIELDS = ["event", "route", "provider", "model", "promptHash", "ok", "status", "ms", "tokensIn", "tokensOut", "costEstimateCents", "results"];

let printed: string[];
let errors: string[];

beforeEach(() => {
  vi.resetModules(); // fresh counters of caps and monthly numbers for every route test
  printed = [];
  errors = [];
  vi.spyOn(console, "log").mockImplementation((...parts) => void printed.push(parts.join(" ")));
  vi.spyOn(console, "error").mockImplementation((...parts) => void errors.push(parts.join(" ")));
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

type Line = Record<string, unknown>;
const lines = (): Line[] => printed.filter((text) => text.includes('"event":"call"')).map((text) => JSON.parse(text) as Line);

const hash10 = (text: string) => createHash("sha256").update(text, "utf8").digest("hex").slice(0, 10);

describe("the line", () => {
  const PERSONAL = [
    "Jane Sample",
    "jane.sample@example.com",
    "recruiter@example.org",
    "Kestrel Sample Robotics",
    "+49 30 0000000",
    "We sell invented lighting to warehouses",
    "Hello Jane, an invented draft",
    "invented-access-code-long",
    "203.0.113.7",
  ];
  const extras = {
    companyName: "Kestrel Sample Robotics",
    name: "Jane Sample",
    email: "jane.sample@example.com",
    phone: "+49 30 0000000",
    description: "We sell invented lighting to warehouses",
    draft: "Hello Jane, an invented draft",
    accessCode: "invented-access-code-long",
    ip: "203.0.113.7",
    event: "recruiter@example.org",
  };

  it("holds only the allowed fields, whatever it is given", () => {
    const full = {
      ...extras,
      route: "Jane Sample",
      provider: "Kestrel Sample Robotics",
      model: "jane.sample@example.com",
      promptHash: "Hello Jane, an invented draft",
      ok: "recruiter@example.org",
      status: "+49 30 0000000",
      ms: "203.0.113.7",
      tokensIn: "invented-access-code-long",
      tokensOut: "We sell invented lighting to warehouses",
      costEstimateCents: "Jane Sample",
      results: ["jane.sample@example.com"],
    };
    logCall(full as unknown as Call);
    expect(printed).toHaveLength(1);
    expect(Object.keys(JSON.parse(printed[0]))).toEqual(FIELDS);
    for (const value of PERSONAL) expect(printed[0], value).not.toContain(value);
    expect(JSON.parse(printed[0])).toEqual({ event: "call", route: null, provider: null, model: null, promptHash: null, ok: false, status: null, ms: null, tokensIn: null, tokensOut: null, costEstimateCents: null, results: null });
  });

  it("keeps the allowed values, and none of the others", () => {
    const call: Call = { route: "/api/draft", provider: "openrouter", model: "anthropic/claude-haiku-5.5", promptHash: "0123456789", ok: true, status: 200, ms: 1234, tokensIn: 1000, tokensOut: 150, costEstimateCents: 0.0175, results: null };
    logCall({ ...extras, ...call } as unknown as Call);
    expect(JSON.parse(printed[0])).toEqual({ event: "call", ...call });
    expect(Object.keys(JSON.parse(printed[0]))).toEqual(FIELDS);
    for (const value of PERSONAL) expect(printed[0], value).not.toContain(value);
    expect(printed[0]).toContain('"event":"call"'); // what docs/MONITORING.md searches for
  });
});

// ---- The AI calls ----

const CODE = "invented-access-code-long";
const withCode = { "x-pipefinch-access-code": CODE };
const DESCRIPTION = "We sell route-planning software to mid-sized logistics companies in Germany.";

const completion = (content: string) => ({
  id: "invented",
  object: "chat.completion",
  created: 0,
  model: "invented",
  choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
  usage: { prompt_tokens: 1000, completion_tokens: 200, total_tokens: 1200 },
});
const draftContent = () => (fixture("groq/email-good-en.json") as { content: { text: string }[] }).content[0].text;
const nothing = { values: [], evidence: "not enough information" };
const profileContent = () => JSON.stringify({ industries: nothing, industries_note: "none", sizeBands: nothing, hqCountries: nothing, buyers: nothing, exclusions: nothing, notes: "" });

function answers(...queue: (() => Response)[]) {
  const mock = vi.fn(async () => (queue.length > 1 ? queue.shift()! : queue[0])());
  vi.stubGlobal("fetch", mock);
  return mock;
}

const ROUTES = {
  profile: { path: "@/app/api/profile/route", body: { description: DESCRIPTION } },
  draft: { path: "@/app/api/draft/route", body: { lead: exampleLead(), icp: exampleIcp(), sellerDescription: DESCRIPTION, language: "en" } },
  search: { path: "@/app/api/search/route", body: { icp: exampleIcp(), size: 5 } },
  email: { path: "@/app/api/email/route", body: { picked: true, lead: { firstName: "Jane", lastName: "Sample", domain: "kestrel.example.com" } } },
};

async function ask(name: keyof typeof ROUTES, headers: Record<string, string> = withCode) {
  const { POST } = (await import(/* @vite-ignore */ ROUTES[name].path)) as { POST: (request: Request) => Promise<Response> };
  return POST(new Request(`http://localhost/api/${name}`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(ROUTES[name].body) }));
}

function liveEnv() {
  vi.stubEnv("DATA_ENABLED", "true");
  vi.stubEnv("AI_ENABLED", "true");
  vi.stubEnv("PIPEFINCH_ACCESS_CODE", CODE);
  vi.stubEnv("PDL_API_KEY", "invented-pdl-key");
  vi.stubEnv("HUNTER_API_KEY", "invented-hunter-key");
  vi.stubEnv("GROQ_API_KEY", "invented-groq-key");
}

/** No line may hold anything of the request: the names, the company, the description, the code, a key. */
function nothingPrivate() {
  for (const text of printed) {
    for (const value of ["Jane", "Sample", "kestrel", "route-planning", CODE, "invented-pdl-key", "invented-hunter-key", "invented-groq-key", "@"]) expect(text, value).not.toContain(value);
  }
}

describe.each([
  ["profile", "/api/profile", profileContent, readInstructions],
  ["draft", "/api/draft", draftContent, readEmailInstructions],
] as const)("POST /api/%s writes one line for each call to Groq", (name, route, content, instructions) => {
  it("for an answer", async () => {
    liveEnv();
    const fetch = answers(() => Response.json(completion(content())));
    await ask(name);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(lines()).toEqual([
      // 1,000 tokens in at $0.33 and 200 out at $0.71 per million: $0.000472, so 0.0472 cents.
      // PF-73: the owner asked for the step, the prompt version and the cost in dollars on the line of every AI call.
      { event: "call", route, provider: "groq", model: DEFAULT_GROQ_MODEL, promptHash: hash10(instructions()), ok: true, status: 200, ms: expect.any(Number), tokensIn: 1000, tokensOut: 200, costEstimateCents: 0.0472, results: null, step: name, promptVersion: AI_STEPS[name].promptVersion, costUsd: 0.000472 },
    ]);
    expect(printed).toHaveLength(1);
    nothingPrivate();
  });

  it("for a failure, beside the line that explains it", async () => {
    liveEnv();
    const fetch = answers(() => Response.json({ error: { message: "Invalid API Key", type: "invalid_request_error" } }, { status: 401 }));
    expect((await ask(name)).status).toBe(503);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(lines()).toEqual([expect.objectContaining({ route, provider: "groq", ok: false, status: 401, tokensIn: null, tokensOut: null, costEstimateCents: null, results: null })]);
    expect(errors).toEqual([expect.stringContaining("AI call failed")]);
    nothingPrivate();
  });

  it("once for each request, when the AI library sends a failed one again", async () => {
    liveEnv();
    const fetch = answers(() => Response.json({ error: { message: "Over capacity" } }, { status: 503, headers: { "retry-after-ms": "1" } }));
    await ask(name);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(lines().map((line) => [line.ok, line.status])).toEqual([[false, 503], [false, 503], [false, 503]]);
  });

  it("not at all when nothing is sent", async () => {
    liveEnv();
    const fetch = answers(() => Response.json(completion(content())));
    await ask(name, {});
    vi.stubEnv("AI_ENABLED", "false");
    await ask(name);
    expect(fetch).not.toHaveBeenCalled();
    expect(lines()).toEqual([]);
  });
});

describe("POST /api/draft with OpenRouter", () => {
  function openRouterEnv() {
    liveEnv();
    vi.stubEnv("DRAFT_PROVIDER", "openrouter");
    vi.stubEnv("OPENROUTER_API_KEY", "sk-or-v1-invented-not-a-key");
  }

  it("writes one line, with the cost at Claude Haiku's price", async () => {
    openRouterEnv();
    answers(() => Response.json(completion(draftContent())));
    await ask("draft");
    // 1,000 in at $0.10 and 200 out at $0.50 per million: $0.0002, so 0.02 cents.
    expect(lines()).toEqual([expect.objectContaining({ route: "/api/draft", provider: "openrouter", model: "anthropic/claude-haiku-5.5", ok: true, status: 200, tokensIn: 1000, tokensOut: 200, costEstimateCents: 0.02 })]);
    nothingPrivate();
  });

  it("writes one line with the error's own code for an error inside a 200 answer", async () => {
    openRouterEnv();
    const fetch = answers(() => Response.json({ error: { code: 402, message: "Insufficient credits" } }));
    await ask("draft");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(lines()).toEqual([expect.objectContaining({ provider: "openrouter", ok: false, status: 402, tokensIn: null, costEstimateCents: null })]);
  });

  it("gives no cost for a model whose price is not recorded", async () => {
    openRouterEnv();
    vi.stubEnv("DRAFT_MODEL", "invented/other-model");
    answers(() => Response.json(completion(draftContent())));
    await ask("draft");
    expect(lines()).toEqual([expect.objectContaining({ model: "invented/other-model", tokensIn: 1000, costEstimateCents: null })]);
  });
});

// ---- The data services ----

const noAi = { model: null, promptHash: null, tokensIn: null, tokensOut: null, costEstimateCents: null, ms: expect.any(Number) };

describe("POST /api/search writes one line for each call to People Data Labs", () => {
  const found = (fixture("pdl/search-200.json") as { data: unknown[] }).data.length;

  it("with the number of records returned", async () => {
    liveEnv();
    answers(() => Response.json(fixture("pdl/search-200.json")));
    await ask("search");
    expect(lines()).toEqual([{ event: "call", route: "/api/search", provider: "peopledatalabs", ...noAi, ok: true, status: 200, results: found }]);
    expect(printed).toHaveLength(1);
    nothingPrivate();
  });

  it("for a refusal", async () => {
    liveEnv();
    answers(() => Response.json(fixture("pdl/error-402.json"), { status: 402 }));
    await ask("search");
    expect(lines()).toEqual([expect.objectContaining({ ok: false, status: 402, results: null })]);
  });

  it("with no records for 'nobody matches', which is not a failure", async () => {
    liveEnv();
    answers(() => Response.json(fixture("pdl/error-404.json"), { status: 404 }));
    await ask("search");
    expect(lines()).toEqual([expect.objectContaining({ ok: true, status: 404, results: 0 })]);
  });

  it("with no status when no answer came", async () => {
    liveEnv();
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("invented network failure"))));
    await ask("search");
    expect(lines()).toEqual([expect.objectContaining({ ok: false, status: null, results: null })]);
    expect(printed).toHaveLength(1);
  });

  it("not at all for a demo search", async () => {
    liveEnv();
    const fetch = answers(() => Response.json(fixture("pdl/search-200.json")));
    await ask("search", {});
    expect(fetch).not.toHaveBeenCalled();
    expect(lines()).toEqual([]);
  });
});

describe("POST /api/email writes one line for each call to Hunter", () => {
  const account = () => Response.json(fixture("hunter/account-200.json"));
  const finder = () => Response.json(fixture("hunter/finder-200-valid.json"));
  const hunter = { event: "call", route: "/api/email", provider: "hunter", ...noAi };

  it("one for the free account check and one for the lookup; the next lookup has only its own", async () => {
    liveEnv();
    const fetch = answers(account, finder);
    await ask("email");
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(lines()).toEqual([
      { ...hunter, ok: true, status: 200, results: null },
      { ...hunter, ok: true, status: 200, results: 1 },
    ]);
    printed.length = 0;
    await ask("email");
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(lines()).toEqual([{ ...hunter, ok: true, status: 200, results: 1 }]);
    nothingPrivate();
  });

  it("with no records when no address is found, which is not a failure", async () => {
    liveEnv();
    answers(account, () => Response.json(fixture("hunter/finder-200-no-email.json")));
    await ask("email");
    expect(lines()[1]).toEqual({ ...hunter, ok: true, status: 200, results: 0 });
  });

  it("for a failed account check and a refused lookup", async () => {
    liveEnv();
    answers(
      () => Response.json(fixture("hunter/error-500.json"), { status: 500 }),
      () => Response.json(fixture("hunter/error-429.json"), { status: 429 }),
    );
    await ask("email");
    expect(lines()).toEqual([
      { ...hunter, ok: false, status: 500, results: null },
      { ...hunter, ok: false, status: 429, results: null },
    ]);
    nothingPrivate();
  });

  it("with no status when no answer came, for both", async () => {
    liveEnv();
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("invented network failure"))));
    await ask("email");
    expect(lines()).toEqual([
      { ...hunter, ok: false, status: null, results: null },
      { ...hunter, ok: false, status: null, results: null },
    ]);
  });
});

// ---- The commands run by hand ----

const ownerEnv = { AI_ENABLED: "true", GROQ_API_KEY: "invented-groq-key" };

describe("the commands run by hand write the same line", () => {
  it("eval:icp, one request, one line; none for the saved answers", async () => {
    await runEval(["--dry"], {}, { log: () => {} });
    expect(lines()).toEqual([]);
    const fetch = answers(() => Response.json(completion(profileContent())));
    await runEval(["--only", "T1"], { ...ownerEnv, ICP_EVAL_GO: "yes" }, { log: () => {} });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(lines()).toEqual([expect.objectContaining({ route: "eval:icp", provider: "groq", ok: true })]);
  });

  it("eval:email, one request, one line; none for the saved answers", async () => {
    await runEmailEval(["--dry"], {}, { log: () => {} });
    expect(lines()).toEqual([]);
    const fetch = answers(() => Response.json(completion(draftContent())));
    await runEmailEval(["--only", "email-good-en"], { ...ownerEnv, EMAIL_EVAL_GO: "yes" }, { log: () => {} });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(lines()).toEqual([expect.objectContaining({ route: "eval:email", provider: "groq", ok: true })]);
  });

  it("demo:drafts", async () => {
    // A refused key stops the run after one request.
    const fetch = answers(() => Response.json({ error: { message: "Invalid API Key" } }, { status: 401 }));
    await runDemoDrafts({ ...ownerEnv, DEMO_DRAFTS_GO: "yes" }, { log: () => {}, read: () => null, write: () => {}, pause: async () => {} });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(lines()).toEqual([expect.objectContaining({ route: "demo:drafts", provider: "groq", ok: false, status: 401 })]);
  });
});

describe("the OpenStreetMap query writes one line", () => {
  const city = { name: "Sampletown", adminLevel: "6" } as const; // the city of the invented answer
  const osm = { event: "call", route: "osm:day0", provider: "openstreetmap", ...noAi };

  it("for an answer, with the number of entries", async () => {
    const fetch = answers(() => Response.json(fixture("osm/overpass-city.json")));
    const saved = await askCity(city, "Pipefinch test");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(saved.entries.length).toBeGreaterThan(0);
    expect(lines()).toEqual([{ ...osm, ok: true, status: 200, results: saved.entries.length }]);
  });

  it("for a refusal, an unreadable answer and no answer", async () => {
    answers(() => new Response("<p>too many requests</p>", { status: 429 }));
    await expect(askCity(city, "Pipefinch test")).rejects.toThrow("HTTP 429");
    answers(() => new Response("not JSON"));
    await expect(askCity(city, "Pipefinch test")).rejects.toThrow();
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("invented network failure"))));
    await expect(askCity(city, "Pipefinch test")).rejects.toThrow("invented network failure");
    expect(lines()).toEqual([
      { ...osm, ok: false, status: 429, results: null },
      { ...osm, ok: false, status: 200, results: null },
      { ...osm, ok: false, status: null, results: null },
    ]);
  });
});
