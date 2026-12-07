import { beforeEach, describe, expect, it, vi } from "vitest";
import { ALL_EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { PROVIDER_MESSAGES } from "@/lib/providers/messages";
import { PDL_SEARCH_URL } from "@/lib/providers/pdl";
import { APP_MESSAGES } from "@/lib/search/messages";
import { exampleIcp, fixture } from "./helpers";

// The real route, with global fetch mocked. The network guard stays on for everything else.

const CODE = "invented-access-code-long";
const OUR_KEY = "invented-shared-key";
const OWN_KEY = "invented-own-key";

let POST: (request: Request) => Promise<Response>;

beforeEach(async () => {
  vi.resetModules(); // a fresh in-memory cap counter for every test
  ({ POST } = await import("@/app/api/search/route"));
});

function liveEnv() {
  vi.stubEnv("DATA_ENABLED", "true");
  vi.stubEnv("PIPEFINCH_ACCESS_CODE", CODE);
  vi.stubEnv("PDL_API_KEY", OUR_KEY);
}

function mockFetch(status: number, file: string) {
  const mock = vi.fn(async (...call: Parameters<typeof fetch>) => {
    void call;
    return Response.json(fixture(file), { status });
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

function ask(body: unknown = { icp: exampleIcp(), size: 5 }, headers: Record<string, string> = {}) {
  return POST(
    new Request("http://localhost/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

const withCode = { "x-pipefinch-access-code": CODE };
const withOwnKey = { "x-pipefinch-pdl-key": OWN_KEY };

describe("POST /api/search", () => {
  it("answers with demo leads when nothing is switched on", async () => {
    const response = await ask();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.mode).toBe("demo");
    expect(body.ranked).toHaveLength(5);
    expect(ALL_EXAMPLE_LEADS.map((l) => l.person.fullName)).toContain(body.ranked[0].lead.person.fullName);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it.each([
    ["not JSON", "{oops"],
    ["no profile", { size: 5 }],
    ["an unconfirmed profile", { icp: { industries: [] }, size: 5 }],
    ["too many records", { icp: exampleIcp(), size: 101 }],
    ["no records", { icp: exampleIcp(), size: 0 }],
    ["a key in the body", { icp: exampleIcp(), size: 5, ownKey: OWN_KEY }],
  ])("refuses %s with a plain message that repeats nothing", async (_, body) => {
    const response = await ask(body);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "bad_request", message: APP_MESSAGES.search_bad_request } });
  });

  it("gives only demo leads when no access code is configured, even with data on", async () => {
    vi.stubEnv("DATA_ENABLED", "true");
    vi.stubEnv("PDL_API_KEY", OUR_KEY);
    const fetch = mockFetch(200, "pdl/search-200.json");
    expect((await (await ask(undefined, withCode)).json()).mode).toBe("demo");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("gives demo leads to a visitor who sends no code", async () => {
    liveEnv();
    const fetch = mockFetch(200, "pdl/search-200.json");
    expect((await (await ask()).json()).mode).toBe("demo");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("refuses a wrong code", async () => {
    liveEnv();
    const fetch = mockFetch(200, "pdl/search-200.json");
    const response = await ask(undefined, { "x-pipefinch-access-code": "invented-wrong-code" });
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "access", message: APP_MESSAGES.wrong_access_code } });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("searches live for the owner", async () => {
    liveEnv();
    const fetch = mockFetch(200, "pdl/search-200.json");
    const response = await ask(undefined, withCode);
    expect(response.status).toBe(200);
    expect((await response.json()).mode).toBe("live");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toBe(PDL_SEARCH_URL);
    expect(fetch.mock.calls[0][1]).toMatchObject({ method: "POST", redirect: "error", headers: { "X-Api-Key": OUR_KEY } });
  });

  it("stops at the configured daily cap", async () => {
    liveEnv();
    vi.stubEnv("PDL_DAILY_RECORD_CAP", "8");
    const fetch = mockFetch(200, "pdl/search-200.json"); // four records, so four are left and five are asked for
    await ask(undefined, withCode);
    const second = await ask(undefined, withCode);
    expect(second.status).toBe(429);
    expect(await second.json()).toEqual({ ok: false, error: { kind: "daily_cap", message: APP_MESSAGES.search_cap } });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each([
    // PF-40: with the shared key, a 402 (the free allowance is gone) is said in the words of the monthly reserve.
    [402, "pdl/error-402.json", "out_of_credits", APP_MESSAGES.search_used_up],
    [429, "pdl/error-429.json", "rate_limited", PROVIDER_MESSAGES.pdl.rate_limited],
  ] as const)("passes on a %i as a plain message", async (status, file, kind, message) => {
    liveEnv();
    mockFetch(status, file);
    const response = await ask(undefined, withCode);
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ ok: false, error: { kind, message } });
  });

  it("lets a user's own key search without a code and past our caps", async () => {
    vi.stubEnv("DATA_ENABLED", "true");
    vi.stubEnv("OWN_KEYS_ENABLED", "true");
    vi.stubEnv("PDL_DAILY_RECORD_CAP", "0");
    const fetch = mockFetch(200, "pdl/search-200.json");
    const response = await ask(undefined, withOwnKey);
    expect((await response.json()).mode).toBe("live");
    expect(fetch.mock.calls[0][1]).toMatchObject({ headers: { "X-Api-Key": OWN_KEY } });
  });

  it("refuses a user's own key while own keys are switched off", async () => {
    liveEnv();
    const fetch = mockFetch(200, "pdl/search-200.json");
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
    const echo = { error: { type: OWN_KEY, message: `bad key ${OWN_KEY}` } };
    const behaviours = [
      async () => Response.json(fixture("pdl/search-200.json")),
      async () => Response.json(echo, { status: 401 }),
      async () => Promise.reject(new Error(`could not send ${OWN_KEY}`)),
    ];
    for (const behaviour of behaviours) {
      vi.stubGlobal("fetch", vi.fn(behaviour));
      for (const headers of [withOwnKey, withCode]) {
        const response = await ask(undefined, headers);
        answers.push(`${await response.text()} ${JSON.stringify([...response.headers])}`);
      }
    }
    answers.push(await (await ask("{oops", withOwnKey)).text());
    for (const spy of [...spies, ...streams]) spy.mockRestore();

    for (const text of [...answers, ...written]) {
      for (const secret of [OWN_KEY, OUR_KEY, CODE]) expect(text).not.toContain(secret);
    }
  });
});
