import { beforeEach, describe, expect, it, vi } from "vitest";
import { APP_MESSAGES } from "@/lib/search/messages";
import { exampleIcp, exampleLead, fixture } from "./helpers";

// PF-40, part B2: every live route checks the access code on the server, on every request, before anything else. The real routes,
// with global fetch replaced by a counter. With every switch on and every key set, no request without a valid code may reach a provider.

const CODE = "invented-access-code-long";
const withCode = { "x-pipefinch-access-code": CODE };
const wrongCode = { "x-pipefinch-access-code": "invented-wrong-code" };

type Route = (request: Request) => Promise<Response>;
const ROUTES: Record<string, { path: string; body: unknown }> = {
  profile: { path: "@/app/api/profile/route", body: { description: "We sell route-planning software to mid-sized logistics companies in Germany." } },
  search: { path: "@/app/api/search/route", body: { icp: exampleIcp(), size: 5 } },
  email: { path: "@/app/api/email/route", body: { picked: true, lead: { firstName: "Jane", lastName: "Sample", domain: "kestrel.example.com" } } },
  draft: { path: "@/app/api/draft/route", body: { lead: exampleLead(), icp: exampleIcp(), sellerDescription: "We sell route-planning software to mid-sized logistics companies in Germany.", language: "en" } },
};

let fetchMock: ReturnType<typeof vi.fn>;

function liveEnv() {
  vi.stubEnv("DATA_ENABLED", "true");
  vi.stubEnv("AI_ENABLED", "true");
  vi.stubEnv("PIPEFINCH_ACCESS_CODE", CODE);
  vi.stubEnv("PDL_API_KEY", "invented-pdl-key");
  vi.stubEnv("HUNTER_API_KEY", "invented-hunter-key");
  vi.stubEnv("GROQ_API_KEY", "invented-groq-key");
}

beforeEach(() => {
  vi.resetModules(); // a fresh counter of wrong codes and of the monthly numbers for every test
  fetchMock = vi.fn(async () => Response.json(fixture("pdl/search-200.json"), { headers: { "x-totallimit-remaining": "61" } }));
  vi.stubGlobal("fetch", fetchMock);
});

async function ask(name: string, headers: Record<string, string>, body: unknown = ROUTES[name].body) {
  const { POST } = (await import(/* @vite-ignore */ ROUTES[name].path)) as { POST: Route };
  return POST(new Request(`http://localhost/api/${name}`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) }));
}

describe.each(Object.keys(ROUTES))("POST /api/%s with everything switched on", (name) => {
  it("sends nothing to any provider without a code", async () => {
    liveEnv();
    const response = await ask(name, {});
    expect(fetchMock).not.toHaveBeenCalled();
    // A search without a code is the demo; a draft without a code is the template; the profile and the email lookup need the code.
    if (name === "search") expect(await response.json()).toMatchObject({ ok: true, mode: "demo", realLeadsLeft: null });
    else if (name === "draft") expect(await response.json()).toMatchObject({ ok: true, source: "template", why: "no_access" });
    else expect(response.status).toBe(401);
  });

  it("sends nothing to any provider with a wrong code, and says so", async () => {
    liveEnv();
    const response = await ask(name, wrongCode);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "access", message: APP_MESSAGES.wrong_access_code } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends nothing to any provider when the server has no code set, whatever is sent", async () => {
    liveEnv();
    vi.stubEnv("PIPEFINCH_ACCESS_CODE", "");
    await ask(name, withCode);
    await ask(name, wrongCode);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends nothing to any provider while its switch is off, even with the right code", async () => {
    liveEnv();
    vi.stubEnv("DATA_ENABLED", "false");
    vi.stubEnv("AI_ENABLED", "false");
    const response = await ask(name, withCode);
    expect(fetchMock).not.toHaveBeenCalled();
    if (name === "search") expect(await response.json()).toMatchObject({ mode: "demo" });
  });
});

describe("a search with the code, on the real route", () => {
  it("is a live search of at most 5, and answers with the number of real leads left from its own answer", async () => {
    liveEnv();
    const response = await ask("search", withCode, { icp: exampleIcp(), size: 5 });
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ ok: true, mode: "live", realLeadsLeft: 61 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).size).toBe(5);
  });

  it("refuses to ask for more than 5, with no request to the provider", async () => {
    liveEnv();
    const response = await ask("search", withCode, { icp: exampleIcp(), size: 6 });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "bad_request", message: APP_MESSAGES.search_too_many } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses the next search when that answer said fewer than 10 are left, with no further request", async () => {
    liveEnv();
    fetchMock.mockImplementation(async () => Response.json(fixture("pdl/search-200.json"), { headers: { "x-totallimit-remaining": "9" } }));
    expect((await ask("search", withCode)).status).toBe(200);
    const second = await ask("search", withCode);
    expect(second.status).toBe(402);
    expect(await second.json()).toEqual({ ok: false, error: { kind: "out_of_credits", message: APP_MESSAGES.search_used_up } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("gives no number when the answer carried none", async () => {
    liveEnv();
    fetchMock.mockImplementation(async () => Response.json(fixture("pdl/search-200.json")));
    expect(await (await ask("search", withCode)).json()).toMatchObject({ mode: "live", realLeadsLeft: null });
  });
});

describe("the limit on wrong codes, on the real routes", () => {
  const from = (client: string, code: Record<string, string>) => ({ ...code, "x-forwarded-for": client });

  it("stops a client after 10 wrong codes, even for the right one, and sends nothing on", async () => {
    liveEnv();
    for (let i = 0; i < 10; i++) expect((await ask("search", from("203.0.113.7", wrongCode))).status).toBe(401);
    const locked = await ask("search", from("203.0.113.7", withCode));
    expect(locked.status).toBe(429);
    expect(await locked.json()).toEqual({ ok: false, error: { kind: "too_many_tries", message: APP_MESSAGES.too_many_tries } });
    expect(fetchMock).not.toHaveBeenCalled();
    // The lock covers every route, for a request that carries a code.
    expect((await ask("email", from("203.0.113.7", withCode))).status).toBe(429);
  });

  it("leaves other clients, and a request without a code, alone", async () => {
    liveEnv();
    for (let i = 0; i < 10; i++) await ask("search", from("203.0.113.7", wrongCode));
    expect((await ask("search", from("198.51.100.9", withCode))).status).toBe(200);
    expect(await (await ask("search", from("203.0.113.7", {}))).json()).toMatchObject({ mode: "demo" });
  });
});
