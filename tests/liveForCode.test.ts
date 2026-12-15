import { beforeEach, describe, expect, it, vi } from "vitest";
import { UI } from "@/app/wording";
import { fill } from "@/app/fill";
import { newTryLimiter } from "@/lib/access/tries";
import { unlockEmail, type UnlockDeps } from "@/lib/email/unlock";
import { memoryUsageStore } from "@/lib/limits/memoryStore";
import { HUNTER_ACCOUNT_EVERY_MS, LIVE_SEARCH_MAX, newMonthlyState } from "@/lib/limits/monthly";
import { sendProviderRequest } from "@/lib/net/send";
import { buildHunterAccountRequest, parseHunterAccountResponse } from "@/lib/providers/hunter";
import { readPdlCreditsLeft } from "@/lib/providers/pdl";
import type { ProviderAnswer } from "@/lib/net/send";
import { APP_MESSAGES } from "@/lib/search/messages";
import { findLeads, type SearchDeps } from "@/lib/search/service";
import { exampleIcp, fixture } from "./helpers";

// PF-40, part B: real leads for people with the owner's access code. Stand-ins only: no network (the guard in tests/setup stays on).

const OUR_KEY = "invented-shared-key";
const NOW = new Date("2026-12-07T10:00:00Z");
const HEADER = "x-totallimit-remaining";

const searchAnswer = (left: string | null, status = 200, file = "pdl/search-200.json") =>
  vi.fn<SearchDeps["fetcher"]>(async () => ({ status, body: fixture(file), ...(left === null ? {} : { headers: { [HEADER]: left } }) }));

function searchDeps(change: Partial<SearchDeps> = {}): SearchDeps {
  return {
    switches: { dataEnabled: true, aiEnabled: false, ownKeysEnabled: false },
    ownerAccess: true,
    ourKey: OUR_KEY,
    caps: { pdl: 200, hunter: 5, ai: 20 },
    usage: memoryUsageStore(),
    monthly: newMonthlyState(),
    fetcher: searchAnswer("90"),
    now: () => NOW,
    ...change,
  };
}

describe("a live search with the shared key", () => {
  it("asks for the 5 records it was asked for, and for fewer when fewer are asked", async () => {
    expect(LIVE_SEARCH_MAX).toBe(5);
    for (const size of [1, 5]) {
      const d = searchDeps();
      await findLeads({ icp: exampleIcp(), size }, d);
      expect(d.fetcher).toHaveBeenCalledTimes(1);
      expect(JSON.parse(vi.mocked(d.fetcher).mock.calls[0][0].body ?? "{}").size).toBe(size);
    }
  });

  it("refuses more than 5 in words, before any request and without taking from the daily cap", async () => {
    for (const size of [6, 10, 100]) {
      const d = searchDeps();
      const result = await findLeads({ icp: exampleIcp(), size }, d);
      expect(result).toEqual({ ok: false, error: { kind: "bad_request", message: APP_MESSAGES.search_too_many } });
      expect(d.fetcher).not.toHaveBeenCalled();
      expect((await d.usage.load("2026-12-07")).used.pdl).toBe(0);
    }
  });

  it("keeps no such limit for the demo leads, nor for the user's own key", async () => {
    const demo = await findLeads({ icp: exampleIcp(), size: 20 }, searchDeps({ switches: { dataEnabled: false, aiEnabled: false, ownKeysEnabled: false } }));
    expect(demo).toMatchObject({ ok: true, mode: "demo" });
    const own = searchDeps({ switches: { dataEnabled: true, aiEnabled: false, ownKeysEnabled: true } });
    await findLeads({ icp: exampleIcp(), size: 20, ownKey: "invented-own-key" }, own);
    expect(JSON.parse(vi.mocked(own.fetcher).mock.calls[0][0].body ?? "{}").size).toBe(20);
  });

  it("reads the credits left from the headers of the search's own answer, and makes no other request", async () => {
    const d = searchDeps({ fetcher: searchAnswer("73") });
    const result = await findLeads({ icp: exampleIcp(), size: 5 }, d);
    expect(d.fetcher).toHaveBeenCalledTimes(1);
    expect(d.monthly?.pdl).toEqual({ left: 73, at: NOW });
    expect(result).toMatchObject({ ok: true, mode: "live", realLeadsLeft: 73 });
  });

  it("knows no number when the answer has no header, and says none", async () => {
    const d = searchDeps({ fetcher: searchAnswer(null) });
    const result = await findLeads({ icp: exampleIcp(), size: 5 }, d);
    expect(d.monthly?.pdl).toBeNull();
    expect(result).toMatchObject({ ok: true, realLeadsLeft: null });
  });

  it.each(["", "abc", "-5", "12.5", "1e3"])("does not take %j for a number", (raw) => {
    expect(readPdlCreditsLeft({ [HEADER]: raw })).toBeNull();
  });

  it("reads a whole number, with or without spaces", () => {
    expect(readPdlCreditsLeft({ [HEADER]: " 42 " })).toBe(42);
    expect(readPdlCreditsLeft(undefined)).toBeNull();
  });

  it("refuses when the last known number is under 10, before any request and without taking from the daily cap", async () => {
    const monthly = newMonthlyState();
    monthly.pdl = { left: 9, at: NOW };
    const d = searchDeps({ monthly });
    const result = await findLeads({ icp: exampleIcp(), size: 5 }, d);
    expect(result).toEqual({ ok: false, error: { kind: "out_of_credits", message: "This month's free real leads are used up. Try an example, or rank your own list." } });
    expect(d.fetcher).not.toHaveBeenCalled();
    expect((await d.usage.load("2026-12-07")).used.pdl).toBe(0);
  });

  it("searches when exactly 10 are left, and when the number is not known (a fresh instance)", async () => {
    const monthly = newMonthlyState();
    monthly.pdl = { left: 10, at: NOW };
    expect((await findLeads({ icp: exampleIcp(), size: 5 }, searchDeps({ monthly }))).ok).toBe(true);
    expect((await findLeads({ icp: exampleIcp(), size: 5 }, searchDeps())).ok).toBe(true);
  });

  it("says the same words for a 402, and then keeps refusing without a request", async () => {
    const d = searchDeps({ fetcher: searchAnswer(null, 402, "pdl/error-402.json") });
    const first = await findLeads({ icp: exampleIcp(), size: 5 }, d);
    expect(first).toEqual({ ok: false, error: { kind: "out_of_credits", message: APP_MESSAGES.search_used_up } });
    expect(d.monthly?.pdl?.left).toBe(0);
    const second = await findLeads({ icp: exampleIcp(), size: 5 }, d);
    expect(second).toMatchObject({ ok: false, error: { message: APP_MESSAGES.search_used_up } });
    expect(d.fetcher).toHaveBeenCalledTimes(1);
  });

  it("shows no number for demo leads, and makes no request", async () => {
    const d = searchDeps({ switches: { dataEnabled: false, aiEnabled: false, ownKeysEnabled: false }, monthly: { pdl: { left: 50, at: NOW }, hunter: null } });
    const result = await findLeads({ icp: exampleIcp(), size: 5 }, d);
    expect(result).toMatchObject({ ok: true, mode: "demo", realLeadsLeft: null });
    expect(d.fetcher).not.toHaveBeenCalled();
  });

  it("leaves a demo answer at the size asked for", async () => {
    const result = await findLeads({ icp: exampleIcp(), size: 20 }, searchDeps({ switches: { dataEnabled: false, aiEnabled: false, ownKeysEnabled: false } }));
    expect(result.ok && result.ranked.length).toBe(20);
  });
});

describe("the line 'Real leads left this month'", () => {
  it("is the approved sentence with the number filled in", () => {
    expect(fill(UI.leadsLeft, { n: 73 })).toBe("Real leads left this month: about 73");
  });
});

// Hunter.

const lookup = { firstName: "Jane", lastName: "Sample", domain: "kestrel.example.com" };
const isAccount = (url: string) => url.startsWith("https://api.hunter.io/v2/account");

function hunterFetcher(account: { status: number; body: unknown } | "throws", finder = { status: 200, body: fixture("hunter/finder-200-valid.json") }) {
  return vi.fn<UnlockDeps["fetcher"]>(async (request): Promise<ProviderAnswer> => {
    if (isAccount(request.url)) {
      if (account === "throws") throw new Error("down");
      return account;
    }
    return finder;
  });
}
const account = (file: string) => ({ status: 200, body: fixture(file) });

function unlockDeps(change: Partial<UnlockDeps> = {}): UnlockDeps & { clock: { now: Date } } {
  const clock = { now: NOW };
  return {
    switches: { dataEnabled: true, aiEnabled: false, ownKeysEnabled: false },
    ownerAccess: true,
    ourKey: OUR_KEY,
    caps: { pdl: 20, hunter: 50, ai: 20 },
    usage: memoryUsageStore(),
    monthly: newMonthlyState(),
    fetcher: hunterFetcher(account("hunter/account-200.json")),
    now: () => clock.now,
    clock,
    ...change,
  };
}
const accountCalls = (d: UnlockDeps) => vi.mocked(d.fetcher).mock.calls.filter(([request]) => isAccount(request.url));

describe("the account call of Hunter's request builder and reader", () => {
  it("is a free GET with the key in a header, never in the address", () => {
    const request = buildHunterAccountRequest("invented-key");
    expect(request).toEqual({ method: "GET", url: "https://api.hunter.io/v2/account", headers: { "X-API-KEY": "invented-key" } });
  });

  it("reads remaining from the credits pool when there is one, else from searches", () => {
    expect(parseHunterAccountResponse(200, fixture("hunter/account-200.json"))).toEqual({ ok: true, remaining: 38 });
    expect(parseHunterAccountResponse(200, fixture("hunter/account-200-searches-only.json"))).toEqual({ ok: true, remaining: 1 });
  });

  it("does not take an answer it cannot read, and passes on an error status", () => {
    expect(parseHunterAccountResponse(200, { data: { requests: {} } })).toMatchObject({ ok: false });
    expect(parseHunterAccountResponse(200, null)).toMatchObject({ ok: false });
    expect(parseHunterAccountResponse(429, fixture("hunter/error-429.json"))).toMatchObject({ ok: false, error: { kind: "out_of_credits" } });
  });
});

describe("an email lookup with the shared key", () => {
  it("asks Hunter's account first, and caches the answer for ten minutes", async () => {
    const d = unlockDeps();
    expect((await unlockEmail({ pick: lookup }, d)).ok).toBe(true);
    expect((await unlockEmail({ pick: lookup }, d)).ok).toBe(true);
    expect(accountCalls(d)).toHaveLength(1);
    d.clock.now = new Date(NOW.getTime() + HUNTER_ACCOUNT_EVERY_MS - 1);
    await unlockEmail({ pick: lookup }, d);
    expect(accountCalls(d)).toHaveLength(1);
    d.clock.now = new Date(NOW.getTime() + HUNTER_ACCOUNT_EVERY_MS);
    await unlockEmail({ pick: lookup }, d);
    expect(accountCalls(d)).toHaveLength(2);
  });

  it("refuses under 2 left, before any lookup and without taking from the daily cap", async () => {
    const d = unlockDeps({ fetcher: hunterFetcher(account("hunter/account-200-searches-only.json")) }); // 1 left
    // PF-79: the sentence now also says what to do next.
    expect(await unlockEmail({ pick: lookup }, d)).toEqual({ ok: false, error: { kind: "out_of_credits", message: "This month's free email lookups are used up. You can still draft and export without an address." } });
    expect(vi.mocked(d.fetcher).mock.calls.filter(([request]) => !isAccount(request.url))).toHaveLength(0);
    expect((await d.usage.load("2026-12-07")).used.hunter).toBe(0);
  });

  it("looks up when 2 are left", async () => {
    const body = { data: { requests: { searches: { used: 48, available: 50, remaining: 2 } } } };
    const d = unlockDeps({ fetcher: hunterFetcher({ status: 200, body }) });
    expect((await unlockEmail({ pick: lookup }, d)).ok).toBe(true);
  });

  it("says the same words for a 429, and remembers that none is left", async () => {
    const d = unlockDeps({ fetcher: hunterFetcher(account("hunter/account-200.json"), { status: 429, body: fixture("hunter/error-429.json") }) });
    expect(await unlockEmail({ pick: lookup }, d)).toEqual({ ok: false, error: { kind: "out_of_credits", message: APP_MESSAGES.email_used_up } });
    expect(d.monthly?.hunter?.left).toBe(0);
    expect(await unlockEmail({ pick: lookup }, d)).toMatchObject({ ok: false, error: { message: APP_MESSAGES.email_used_up } });
  });

  it("goes on when the account call fails or throws (Hunter's own limit is the stop), and does not ask again for ten minutes", async () => {
    for (const failing of [{ status: 500, body: null }, "throws"] as const) {
      const d = unlockDeps({ fetcher: hunterFetcher(failing) });
      expect((await unlockEmail({ pick: lookup }, d)).ok).toBe(true);
      await unlockEmail({ pick: lookup }, d);
      expect(accountCalls(d)).toHaveLength(1);
      expect(d.monthly?.hunter?.left).toBeNull();
    }
  });

  it("counts a found address against the cached number", async () => {
    const d = unlockDeps();
    await unlockEmail({ pick: lookup }, d);
    expect(d.monthly?.hunter?.left).toBe(37);
  });

  it("makes no account call without the reserve's state, or with the user's own key", async () => {
    const withoutState = unlockDeps({ monthly: undefined });
    await unlockEmail({ pick: lookup }, withoutState);
    expect(accountCalls(withoutState)).toHaveLength(0);
    const own = unlockDeps({ switches: { dataEnabled: true, aiEnabled: false, ownKeysEnabled: true } });
    await unlockEmail({ pick: lookup, ownKey: "invented-own-key" }, own);
    expect(accountCalls(own)).toHaveLength(0);
  });
});

describe("the reader of provider answers", () => {
  beforeEach(() => vi.unstubAllGlobals());

  it("passes on the one credit header and no other", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ data: [] }, { headers: { [HEADER]: "88", "x-ratelimit-reset": "x", "set-cookie": "a=b" } })));
    const answer = await sendProviderRequest({ method: "POST", url: "https://api.peopledatalabs.com/v5/person/search", headers: { "X-Api-Key": "invented" }, body: "{}" });
    expect(answer.headers).toEqual({ [HEADER]: "88" });
  });
});

describe("the limit on wrong access codes", () => {
  it("locks a client after 10 wrong codes for 15 minutes, and no other client", () => {
    const tries = newTryLimiter();
    for (let i = 0; i < 9; i++) tries.wrong("a", NOW);
    expect(tries.locked("a", NOW)).toBe(false);
    tries.wrong("a", NOW);
    expect(tries.locked("a", NOW)).toBe(true);
    expect(tries.locked("b", NOW)).toBe(false);
    expect(tries.locked("a", new Date(NOW.getTime() + 15 * 60 * 1000 - 1))).toBe(true);
    expect(tries.locked("a", new Date(NOW.getTime() + 15 * 60 * 1000))).toBe(false);
  });

  it("does not grow without end", () => {
    const tries = newTryLimiter();
    for (let i = 0; i < 5000; i++) tries.wrong(`client-${i}`, NOW);
    expect(tries.locked("client-4999", NOW)).toBe(false);
  });
});
