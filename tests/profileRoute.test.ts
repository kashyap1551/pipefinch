import { beforeEach, describe, expect, it, vi } from "vitest";
import { PROFILE_MESSAGES } from "@/lib/icp/messages";
import { APP_MESSAGES } from "@/lib/search/messages";

const CODE = "invented-access-code-long";
const withCode = { "x-pipefinch-access-code": CODE };

let POST: (request: Request) => Promise<Response>;

beforeEach(async () => {
  vi.resetModules(); // a fresh in-memory cap counter for every test
  ({ POST } = await import("@/app/api/profile/route"));
});

const request = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api/profile", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });

const description = "We sell lighting to warehouses in Germany and Austria.";
const nothing = { values: [], evidence: "not enough information" };

function aiOn() {
  vi.stubEnv("AI_ENABLED", "true");
  vi.stubEnv("GROQ_API_KEY", "invented-not-a-key");
  vi.stubEnv("PIPEFINCH_ACCESS_CODE", CODE);
}

function mockAi() {
  const content = JSON.stringify({
    industries: { values: ["warehousing"], evidence: "warehouses" },
    industries_note: "none",
    sizeBands: nothing,
    hqCountries: { values: ["germany", "austria"], evidence: "in Germany and Austria" },
    buyers: nothing,
    exclusions: nothing,
    notes: "",
  });
  const fetch = vi.fn(async () =>
    Response.json({
      id: "invented",
      object: "chat.completion",
      created: 0,
      model: "openai/gpt-oss-20b",
      choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
      usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
    }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

describe("POST /api/profile", () => {
  it("says AI is switched off, and sends nothing", async () => {
    const response = await POST(request({ description }));
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: false, error: { kind: "ai_off", message: PROFILE_MESSAGES.ai_off } });
  });

  it.each([
    ["no body", ""],
    ["a body that is not JSON", "{"],
    ["no description", {}],
    ["a description that is not text", { description: 5 }],
    ["something extra", { description, apiKey: "invented-not-a-key" }],
  ])("refuses %s", async (_, body) => {
    const response = await POST(request(body));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "bad_request", message: PROFILE_MESSAGES.bad_request } });
  });

  it("answers a server without a key plainly, naming nothing secret", async () => {
    vi.stubEnv("AI_ENABLED", "true");
    vi.stubEnv("PIPEFINCH_ACCESS_CODE", CODE);
    const response = await POST(request({ description }, withCode));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "not_set_up", message: PROFILE_MESSAGES.not_set_up } });
  });

  it("returns the checked proposal when the (mocked) AI service answers", async () => {
    aiOn();
    mockAi();
    const response = await POST(request({ description }, withCode));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(body.proposal.hqCountries.values).toEqual(["germany", "austria"]);
    expect(body.proposal.sizeBands).toEqual(nothing);
  });
});

describe("POST /api/profile: the user's own website (PF-83)", () => {
  it.each([
    ["a website that is not text", { description, website: 5 }],
    ["a website that is far too long", { description, website: `https://${"a".repeat(300)}.example.com` }],
  ])("refuses %s", async (_, body) => {
    expect((await POST(request(body, withCode))).status).toBe(400);
  });

  it("reads nothing while data is switched off, says so, and still proposes from the description", async () => {
    aiOn();
    mockAi();
    // DATA_ENABLED is not set: no page is asked for, so nothing can leave this test.
    const response = await POST(request({ description, website: "https://www.example.com" }, withCode));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.site).toEqual({ state: "unread", why: "off" });
    expect(body.proposal.hqCountries.values).toEqual(["germany", "austria"]);
  });

  it("answers as before, with no website note, when none is given", async () => {
    aiOn();
    mockAi();
    expect(await (await POST(request({ description }, withCode))).json()).not.toHaveProperty("site");
  });
});

describe("POST /api/profile: our AI key", () => {
  it("is not used without the access code", async () => {
    aiOn();
    const fetch = mockAi();
    const response = await POST(request({ description }));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "access", message: PROFILE_MESSAGES.access } });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("refuses a wrong code out loud, even with AI off", async () => {
    vi.stubEnv("PIPEFINCH_ACCESS_CODE", CODE);
    const response = await POST(request({ description }, { "x-pipefinch-access-code": "not-the-invented-code-0000" }));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "access", message: APP_MESSAGES.wrong_access_code } });
  });

  it("is not used when no code is set up on the server", async () => {
    aiOn();
    vi.stubEnv("PIPEFINCH_ACCESS_CODE", "");
    const fetch = mockAi();
    expect((await POST(request({ description }, withCode))).status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("stops at the daily cap", async () => {
    aiOn();
    vi.stubEnv("AI_DAILY_CALL_CAP", "2");
    const fetch = mockAi();
    expect((await POST(request({ description }, withCode))).status).toBe(200);
    expect((await POST(request({ description }, withCode))).status).toBe(200);
    const third = await POST(request({ description }, withCode));
    expect(third.status).toBe(429);
    expect(await third.json()).toEqual({ ok: false, error: { kind: "daily_cap", message: PROFILE_MESSAGES.daily_cap } });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("spends nothing when the cap setting cannot be read", async () => {
    aiOn();
    vi.stubEnv("AI_DAILY_CALL_CAP", "lots");
    const fetch = mockAi();
    expect((await POST(request({ description }, withCode))).status).toBe(429);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("POST /api/profile: buyers the description names (PF-41)", () => {
  it("fills buyers the model left without a usable quote, from the description's own words", async () => {
    aiOn();
    const named = "We sell invented lighting to warehouses in Germany and Austria. We sell to founders, CEOs and heads of operations.";
    const content = JSON.stringify({
      industries: { values: ["warehousing"], evidence: "warehouses" },
      industries_note: "none",
      sizeBands: nothing,
      hqCountries: { values: ["germany", "austria"], evidence: "in Germany and Austria" },
      buyers: { values: [{ role: "operations", levels: ["director"] }], evidence: "founders, CEOs, heads of operations" },
      exclusions: nothing,
      notes: "",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ id: "invented", object: "chat.completion", created: 0, model: "openai/gpt-oss-20b", choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } }),
      ),
    );
    const body = await (await POST(request({ description: named }, withCode))).json();
    expect(body.proposal.buyers).toEqual({
      values: [
        { role: null, levels: ["owner", "cxo"] },
        { role: "operations", levels: ["director"] },
      ],
      evidence: "founders, CEOs and heads of operations",
    });
  });
});
