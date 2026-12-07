import { beforeEach, describe, expect, it, vi } from "vitest";
import { PROVIDER_MESSAGES } from "@/lib/providers/messages";
import { APP_MESSAGES } from "@/lib/search/messages";
import { fixture } from "./helpers";

// The real route, with global fetch mocked. The network guard stays on for everything else.

const CODE = "invented-access-code-long";
const OUR_KEY = "invented-shared-key";
const OWN_KEY = "invented-own-key";
const pick = { firstName: "Jane", lastName: "Sample", domain: "kestrel.example.com" };
const withCode = { "x-pipefinch-access-code": CODE };
const withOwnKey = { "x-pipefinch-hunter-key": OWN_KEY };

let POST: (request: Request) => Promise<Response>;

beforeEach(async () => {
  vi.resetModules(); // a fresh in-memory cap counter for every test
  ({ POST } = await import("@/app/api/email/route"));
});

function liveEnv() {
  vi.stubEnv("DATA_ENABLED", "true");
  vi.stubEnv("PIPEFINCH_ACCESS_CODE", CODE);
  vi.stubEnv("HUNTER_API_KEY", OUR_KEY);
}

/** PF-40: before a lookup with the shared key, the route also makes Hunter's free account call. These are the lookups only. */
const lookups = (mock: { mock: { calls: unknown[][] } }) => mock.mock.calls.filter((call) => String(call[0]).includes("/v2/email-finder"));

function mockFetch(status: number, file: string) {
  const mock = vi.fn(async (...call: Parameters<typeof fetch>) => {
    void call;
    return Response.json(fixture(file), { status });
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

function ask(body: unknown = { picked: true, lead: pick }, headers: Record<string, string> = {}) {
  return POST(
    new Request("http://localhost/api/email", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

describe("POST /api/email", () => {
  it("looks up nothing when nothing is switched on", async () => {
    const response = await ask();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "data_off", message: APP_MESSAGES.email_data_off } });
  });

  it.each([
    ["not JSON", "{oops"],
    ["no pick", { lead: pick }],
    ["a pick that says no", { picked: false, lead: pick }],
    ["no lead", { picked: true }],
    ["a whole list of leads", { picked: true, lead: [pick, pick] }],
    ["a list under another name", { picked: true, lead: pick, leads: [pick] }],
    ["a key in the body", { picked: true, lead: pick, ownKey: OWN_KEY }],
  ])("refuses %s, and looks nothing up", async (_, body) => {
    liveEnv();
    const fetch = mockFetch(200, "hunter/finder-200-valid.json");
    const response = await ask(body, withCode);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "bad_request", message: APP_MESSAGES.email_bad_request } });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("looks up one email for the owner", async () => {
    liveEnv();
    const fetch = mockFetch(200, "hunter/finder-200-valid.json");
    const response = await ask(undefined, withCode);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect((await response.json()).email).toEqual({ address: "jane.sample@example.com", status: "verified", source: "hunter" });
    expect(lookups(fetch)).toHaveLength(1);
    expect(lookups(fetch)[0][1]).toMatchObject({ method: "GET", headers: { "X-API-KEY": OUR_KEY } });
  });

  it("refuses a visitor and a wrong code", async () => {
    liveEnv();
    const fetch = mockFetch(200, "hunter/finder-200-valid.json");
    expect(await (await ask()).json()).toEqual({ ok: false, error: { kind: "access", message: APP_MESSAGES.email_needs_access } });
    const wrong = await ask(undefined, { "x-pipefinch-access-code": "invented-wrong-code" });
    expect(wrong.status).toBe(401);
    expect(await wrong.json()).toEqual({ ok: false, error: { kind: "access", message: APP_MESSAGES.wrong_access_code } });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("stops at the configured daily cap", async () => {
    liveEnv();
    vi.stubEnv("HUNTER_DAILY_LOOKUP_CAP", "1");
    const fetch = mockFetch(200, "hunter/finder-200-valid.json");
    await ask(undefined, withCode);
    const second = await ask(undefined, withCode);
    expect(second.status).toBe(429);
    expect(await second.json()).toEqual({ ok: false, error: { kind: "daily_cap", message: APP_MESSAGES.email_cap } });
    expect(lookups(fetch)).toHaveLength(1);
  });

  it.each([
    // PF-40: with the shared key, Hunter's 429 (the usage limit) is said in the words of the monthly reserve.
    [429, "hunter/error-429.json", "out_of_credits", 402, APP_MESSAGES.email_used_up],
    [403, "hunter/error-403.json", "rate_limited", 429, PROVIDER_MESSAGES.hunter.rate_limited],
    [451, "hunter/error-451.json", "legal_block", 451, PROVIDER_MESSAGES.hunter.legal_block],
  ] as const)("passes on Hunter's %i as a plain message", async (status, file, kind, ours, message) => {
    liveEnv();
    mockFetch(status, file);
    const response = await ask(undefined, withCode);
    expect(response.status).toBe(ours);
    expect(await response.json()).toEqual({ ok: false, error: { kind, message } });
  });

  it("lets a user's own key look up without a code and past our cap", async () => {
    vi.stubEnv("DATA_ENABLED", "true");
    vi.stubEnv("OWN_KEYS_ENABLED", "true");
    vi.stubEnv("HUNTER_DAILY_LOOKUP_CAP", "0");
    const fetch = mockFetch(200, "hunter/finder-200-valid.json");
    expect((await ask(undefined, withOwnKey)).status).toBe(200);
    expect(fetch.mock.calls[0][1]).toMatchObject({ headers: { "X-API-KEY": OWN_KEY } });
  });

  it("refuses a user's own key while own keys are switched off", async () => {
    liveEnv();
    const fetch = mockFetch(200, "hunter/finder-200-valid.json");
    const response = await ask(undefined, withOwnKey);
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "own_keys_off", message: APP_MESSAGES.own_keys_off } });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("never writes a key to the log or into an answer", async () => {
    liveEnv();
    vi.stubEnv("OWN_KEYS_ENABLED", "true");
    const written: string[] = [];
    const keep = (...parts: unknown[]) => {
      written.push(parts.map((p) => (p instanceof Error ? `${p.message} ${p.stack}` : JSON.stringify(p))).join(" "));
      return true;
    };
    const spies = (["log", "info", "warn", "error", "debug", "trace"] as const).map((method) => vi.spyOn(console, method).mockImplementation(keep));
    const streams = [vi.spyOn(process.stdout, "write").mockImplementation(keep), vi.spyOn(process.stderr, "write").mockImplementation(keep)];

    const answers: string[] = [];
    const behaviours = [
      async () => Response.json(fixture("hunter/finder-200-valid.json")),
      async () => Response.json({ errors: [{ id: OWN_KEY, details: `bad key ${OWN_KEY}` }] }, { status: 401 }),
      async () => Promise.reject(new Error(`could not send ${OWN_KEY}`)),
    ];
    for (const behaviour of behaviours) {
      vi.stubGlobal("fetch", vi.fn(behaviour));
      for (const headers of [withOwnKey, withCode]) {
        const response = await ask(undefined, headers);
        answers.push(`${await response.text()} ${JSON.stringify([...response.headers])}`);
      }
    }
    for (const spy of [...spies, ...streams]) spy.mockRestore();

    for (const text of [...answers, ...written]) {
      for (const secret of [OWN_KEY, OUR_KEY, CODE]) expect(text).not.toContain(secret);
    }
  });
});
