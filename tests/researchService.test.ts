import type { LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AiAllowance } from "@/lib/ai/allowance";
import { MissingSettingError } from "@/lib/ai/model";
import { readResearchInstructions } from "@/lib/research/instructions";
import { researchCompany, type ResearchDeps } from "@/lib/research/service";
import type { Get } from "@/lib/research/site";
import { exampleLead } from "./helpers";

// PF-73: one research from start to end, with an invented website and invented answers. Nothing here reaches the network.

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

const HOST = "samplefreight.example.com";
const SELLER = "We sell route-planning software to mid-sized logistics companies in the United States.";
const HOME = "Sample Freight moves refrigerated goods across Ohio and Indiana. Our dispatchers plan every route by hand, each morning. We have done it this way for many years and our customers know us for it.";
const JOBS = "Open positions. We are hiring two account executives to grow our contract freight sales. Drivers are welcome to apply at the front desk on any working day.";
const PAGES: Record<string, string> = { "/": `<p>${HOME}</p><a href="/careers">Careers</a>`, "/careers": `<p>${JOBS}</p>` };

const get: Get = async (url) => (PAGES[url.pathname] ? { status: 200, contentType: "text/html", body: PAGES[url.pathname] } : { status: 404, contentType: "text/html", body: "" });

const lead = () => {
  const base = exampleLead();
  // An invented person whose name shares no word with the company's, so that a leak of it would show.
  const person = { ...base.person, fullName: "Alex Muster", firstName: "Alex", lastName: "Muster" };
  return { ...base, person, source: "pdl" as const, company: { ...base.company, name: "Sample Freight", domain: HOST } };
};

const signalsAnswer = {
  signals: [
    { type: "hiring_sales", quote: "We are hiring two account executives to grow our contract freight sales.", url: `https://${HOST}/careers` },
    { type: "funding", quote: "We raised a very large sum from investors", url: `https://${HOST}/` },
  ],
};
const briefAnswer = {
  whatTheyDo: [{ text: "Sample Freight moves refrigerated goods across Ohio and Indiana.", quote: "Sample Freight moves refrigerated goods across Ohio and Indiana.", url: `https://${HOST}/` }],
  pains: [{ text: "Planning every route by hand may take your dispatchers a long time.", quote: "Our dispatchers plan every route by hand", url: `https://${HOST}/` }],
  questions: ["How do your dispatchers plan a route today?", "What happens when a load changes late?", "Which routes are hardest to plan?", "Who looks at the plan each morning?", "What would you change first?"],
  openers: [{ text: "You are hiring account executives; will your dispatchers get more loads to plan?", quote: "We are hiring two account executives", url: `https://${HOST}/careers` }],
};

const reply = (answer: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(answer) }],
  finishReason: { unified: "stop" as const, raw: "stop" },
  usage: { inputTokens: { total: 900, noCache: 900, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 100, text: 100, reasoning: 0 } },
  warnings: [],
});

function setup(over: Partial<ResearchDeps> = {}, answers: Partial<Record<"research" | "brief", unknown>> = {}, calls = 10) {
  const sent: Record<string, string> = {};
  const settings: Record<string, number | undefined> = {};
  let left = calls;
  const models = {
    research: answers.research ?? signalsAnswer,
    brief: answers.brief ?? briefAnswer,
  };
  const fetched = vi.fn(get);
  const allowance: AiAllowance = { ownerAccess: true, takeCall: vi.fn(async () => left-- > 0) };
  const deps: ResearchDeps = {
    ...allowance,
    switches: { dataEnabled: true, aiEnabled: true, ownKeysEnabled: false },
    model: (step): LanguageModel =>
      new MockLanguageModelV4({
        doGenerate: async (options) => {
          sent[step] = JSON.stringify(options.prompt);
          settings[step] = options.maxOutputTokens;
          const answer = models[step];
          if (answer instanceof Error) throw answer;
          return reply(answer);
        },
      }),
    instructions: readResearchInstructions,
    get: fetched,
    maxRetries: 0,
    ...over,
  };
  return { deps, sent, settings, fetched };
}

const run = (deps: ResearchDeps, sellerDescription = SELLER) => researchCompany({ lead: lead(), sellerDescription }, deps);

describe("a research", () => {
  it("reads the site, keeps the sourced reasons and the sourced brief, and takes two calls from the cap", async () => {
    const { deps, settings } = setup();
    const result = await run(deps);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.research.pages.map((p) => p.kind)).toEqual(["home", "careers"]);
    expect(result.research.signals.map((s) => s.type)).toEqual(["hiring_sales"]);
    expect(result.research.droppedSignals).toBe(1);
    expect(result.research.brief?.questions).toHaveLength(5);
    expect(result.research.droppedSentences).toBe(0);
    expect(result.research.noBrief).toBeUndefined();
    expect(deps.takeCall).toHaveBeenCalledTimes(2);
    expect(settings).toEqual({ research: 6000, brief: 6000 });
  });

  it("does not send the person's name to the AI", async () => {
    const { deps, sent } = setup();
    await run(deps);
    const { fullName, firstName, lastName, jobTitle } = lead().person;
    for (const part of [fullName, firstName, lastName]) {
      expect(sent.research).not.toContain(part);
      expect(sent.brief).not.toContain(part);
    }
    expect(sent.brief).toContain(jobTitle);
    expect(sent.brief).toContain("route-planning software");
    expect(sent.research).not.toContain("route-planning software");
  });

  it("writes one line about the website that names neither the company nor its address", async () => {
    const { deps } = setup({ callRoute: "/api/research" });
    await run(deps);
    const lines = printed.map((text) => JSON.parse(text));
    expect(lines.map((l) => [l.provider, l.step ?? null])).toEqual([["website", null], [lines[1].provider, "research"], [lines[2].provider, "brief"]]);
    expect(lines[0]).toMatchObject({ route: "/api/research", ok: true, results: 2 });
    for (const text of printed) for (const secret of ["Sample", HOST, "Alex", "Muster"]) expect(text).not.toContain(secret);
  });
});

describe("nothing is spent when a research cannot start", () => {
  it.each([
    ["AI is off", { switches: { dataEnabled: true, aiEnabled: false, ownKeysEnabled: false } }, "ai_off"],
    ["live data is off", { switches: { dataEnabled: false, aiEnabled: true, ownKeysEnabled: false } }, "ai_off"],
    ["there is no access code", { ownerAccess: false }, "access"],
    [
      "the AI key is missing",
      {
        model: () => {
          throw new MissingSettingError("ANTHROPIC_API_KEY");
        },
      },
      "not_set_up",
    ],
  ] as const)("%s", async (_name, over, kind) => {
    const { deps, fetched } = setup(over as Partial<ResearchDeps>);
    const result = await run(deps);
    expect(!result.ok && result.error.kind).toBe(kind);
    expect(fetched).not.toHaveBeenCalled();
    expect(deps.takeCall).not.toHaveBeenCalled();
  });

  it.each([
    ["no web address", { domain: null }],
    ["an address of a private network", { domain: "192.168.0.1" }],
  ])("the lead has %s", async (_name, company) => {
    const { deps, fetched } = setup();
    const given = lead();
    const result = await researchCompany({ lead: { ...given, company: { ...given.company, ...company } }, sellerDescription: SELLER }, deps);
    expect(!result.ok && result.error.kind).toBe("no_website");
    expect(fetched).not.toHaveBeenCalled();
    expect(deps.takeCall).not.toHaveBeenCalled();
  });

  it("an invented demo lead is never looked up", async () => {
    const { deps, fetched } = setup();
    const result = await researchCompany({ lead: { ...lead(), source: "demo" }, sellerDescription: SELLER }, deps);
    expect(!result.ok && result.error.kind).toBe("no_website");
    expect(fetched).not.toHaveBeenCalled();
  });

  it.each([
    ["cannot be reached", async () => Promise.reject(new Error("invented")), "site_unreadable"],
    ["forbids reading", async () => ({ status: 200, contentType: "text/plain", body: "User-agent: *\nDisallow: /" }), "site_forbids"],
    ["has hardly any text", async () => ({ status: 200, contentType: "text/html", body: "<p>Soon.</p>" }), "site_empty"],
  ] as const)("the website %s: no AI is asked", async (_name, answer, kind) => {
    const { deps, sent } = setup({ get: answer as Get });
    const result = await run(deps);
    expect(!result.ok && result.error.kind).toBe(kind);
    expect(sent).toEqual({});
    expect(deps.takeCall).not.toHaveBeenCalled();
  });
});

describe("the daily cap and failures", () => {
  it("asks nothing when no call is left", async () => {
    const { deps, sent } = setup({}, {}, 0);
    const result = await run(deps);
    expect(!result.ok && result.error.kind).toBe("daily_cap");
    expect(sent).toEqual({});
  });

  it("gives the reasons without a brief when one call is left", async () => {
    const { deps, sent } = setup({}, {}, 1);
    const result = await run(deps);
    expect(result.ok && [result.research.signals.length, result.research.brief, result.research.noBrief]).toEqual([1, null, "daily_cap"]);
    expect(Object.keys(sent)).toEqual(["research"]);
  });

  it("asks for no brief without a description of the offer", async () => {
    const { deps, sent } = setup();
    const result = await run(deps, "too short");
    expect(result.ok && result.research.noBrief).toBe("needs_description");
    expect(Object.keys(sent)).toEqual(["research"]);
    expect(deps.takeCall).toHaveBeenCalledTimes(1);
  });

  it("keeps the reasons when the brief fails", async () => {
    const { deps } = setup({}, { brief: new Error("invented") });
    const result = await run(deps);
    expect(result.ok && [result.research.signals.length, result.research.brief, result.research.noBrief]).toEqual([1, null, "failed"]);
  });

  it("says so when nothing of the brief holds", async () => {
    const { deps } = setup({}, { brief: { whatTheyDo: [], pains: [], questions: ["How is Berlin?"], openers: [] } });
    const result = await run(deps);
    expect(result.ok && [result.research.brief, result.research.noBrief, result.research.droppedSentences]).toEqual([null, "nothing_held", 1]);
  });

  it("fails as a whole when the first answer cannot be used", async () => {
    const { deps } = setup({}, { research: { wrong: true } });
    const result = await run(deps);
    expect(!result.ok && result.error.kind).toBe("bad_response");
  });
});

// ---- The route ----

const CODE = "invented-access-code-long";

async function post(body: unknown, code = CODE) {
  const { POST } = await import("@/app/api/research/route");
  return POST(new Request("http://localhost/api/research", { method: "POST", headers: { "Content-Type": "application/json", ...(code ? { "x-pipefinch-access-code": code } : {}) }, body: JSON.stringify(body) }));
}

describe("POST /api/research", () => {
  const body = () => ({ lead: lead(), sellerDescription: SELLER });
  const live = () => {
    vi.stubEnv("DATA_ENABLED", "true");
    vi.stubEnv("AI_ENABLED", "true");
    vi.stubEnv("PIPEFINCH_ACCESS_CODE", CODE);
  };

  it("is closed on a server with AI off, and without the access code", async () => {
    expect((await post(body())).status).toBe(503);
    live();
    expect((await post(body(), "")).status).toBe(401);
    expect((await post(body(), "invented-wrong-code-also-long")).status).toBe(401);
  });

  it("refuses what is not a lead and a description", async () => {
    live();
    expect((await post({ lead: lead() })).status).toBe(400);
    expect((await post({ ...body(), extra: true })).status).toBe(400);
  });

  it.each(["openrouter", "anthropic"])("fails closed without the key of %s, before reading any website", async (provider) => {
    live();
    vi.stubEnv("AI_PROVIDER", provider);
    const response = await post(body()); // the network guard fails the test if anything is sent
    expect(response.status).toBe(503);
    expect((await response.json()).error.kind).toBe("not_set_up");
  });
});
