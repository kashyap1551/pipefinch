import { describe, expect, it, vi } from "vitest";
import { ALL_EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { emptyUsage, type Caps } from "@/lib/limits/caps";
import { memoryUsageStore } from "@/lib/limits/memoryStore";
import { PROVIDER_MESSAGES } from "@/lib/providers/messages";
import { PDL_SEARCH_URL } from "@/lib/providers/pdl";
import type { ProviderRequest } from "@/lib/providers/types";
import { rankLeads } from "@/lib/ranking/rank";
import { APP_MESSAGES } from "@/lib/search/messages";
import { findLeads, type SearchDeps } from "@/lib/search/service";
import { exampleIcp, fixture } from "./helpers";

const OUR_KEY = "invented-shared-key";
const OWN_KEY = "invented-own-key";
const NOW = new Date("2026-12-03T10:00:00Z");
const TODAY = "2026-12-03";

const answer = (status: number, file: string) => vi.fn<SearchDeps["fetcher"]>(async () => ({ status, body: fixture(file) }));
const OWN_KEYS_ON = { dataEnabled: true, aiEnabled: false, ownKeysEnabled: true };
const found = () => answer(200, "pdl/search-200.json"); // four records

function deps(change: Partial<SearchDeps> = {}): SearchDeps {
  return {
    switches: { dataEnabled: true, aiEnabled: false, ownKeysEnabled: false },
    ownerAccess: true,
    ourKey: OUR_KEY,
    caps: { pdl: 20, hunter: 5, ai: 20 } as Caps,
    usage: memoryUsageStore(),
    fetcher: found(),
    now: () => NOW,
    ...change,
  };
}

const icp = exampleIcp();
const used = async (d: SearchDeps) => (await d.usage.load(TODAY)).used.pdl;
const sent = (fetcher: ReturnType<typeof found>, call = 0): ProviderRequest => fetcher.mock.calls[call][0];

describe("where leads come from", () => {
  it("gives the ranked demo leads while data is off, whatever keys are around", async () => {
    const d = deps({ switches: { dataEnabled: false, aiEnabled: false, ownKeysEnabled: false } });
    const result = await findLeads({ icp, size: 100, ownKey: OWN_KEY }, d);
    expect(result).toMatchObject({ ok: true, mode: "demo" });
    if (!result.ok) return;
    expect(result.ranked).toEqual(rankLeads(ALL_EXAMPLE_LEADS, icp).ranked);
    expect(result.ranked).toHaveLength(40);
    expect(d.fetcher).not.toHaveBeenCalled();
    expect(await used(d)).toBe(0);
  });

  it("gives no more demo leads than asked for", async () => {
    const result = await findLeads({ icp, size: 3 }, deps({ switches: { dataEnabled: false, aiEnabled: false, ownKeysEnabled: false } }));
    expect(result.ok && result.ranked).toEqual(rankLeads(ALL_EXAMPLE_LEADS, icp).ranked.slice(0, 3));
  });

  it("gives demo leads without owner access and without an own key", async () => {
    const d = deps({ ownerAccess: false });
    expect(await findLeads({ icp, size: 10 }, d)).toMatchObject({ ok: true, mode: "demo" });
    expect(d.fetcher).not.toHaveBeenCalled();
  });
});

describe("a live search with the shared key", () => {
  it("sends the built request, reads the answer and ranks it", async () => {
    const fetcher = found();
    const result = await findLeads({ icp, size: 10 }, deps({ fetcher }));
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(sent(fetcher).url).toBe(PDL_SEARCH_URL);
    expect(sent(fetcher).headers["X-Api-Key"]).toBe(OUR_KEY);
    expect(JSON.parse(sent(fetcher).body!).size).toBe(10);
    expect(result).toMatchObject({ ok: true, mode: "live", total: 57 });
    expect(result.ok && result.ranked.map((r) => [r.lead.person.fullName, r.fit])).toEqual([
      ["jane sample", "high"],
      ["max muster", "medium"],
      ["tomas probe", "low"],
      ["erika beispiel", "low"],
    ]);
  });

  it("filters title keywords here, after the search", async () => {
    const result = await findLeads({ icp: exampleIcp({ exclusions: { companyDomains: [], industries: [], titleKeywords: ["consultant"] } }), size: 10 }, deps());
    expect(result.ok && result.ranked).toHaveLength(3);
    expect(result.ok && result.excluded.map((e) => e.lead.person.fullName)).toEqual(["tomas probe"]);
  });

  it("counts only the records that came back", async () => {
    const d = deps();
    await findLeads({ icp, size: 10 }, d);
    expect(await used(d)).toBe(4);
  });

  it("stops a second search when the daily cap is used up", async () => {
    const d = deps({ caps: { pdl: 4, hunter: 5, ai: 20 } });
    expect((await findLeads({ icp, size: 4 }, d)).ok).toBe(true);
    const second = await findLeads({ icp, size: 4 }, d);
    expect(second).toEqual({ ok: false, error: { kind: "daily_cap", message: APP_MESSAGES.search_cap } });
    expect(d.fetcher).toHaveBeenCalledTimes(1);
  });

  it("does not let two searches at the same moment both take the last records", async () => {
    const d = deps({ caps: { pdl: 10, hunter: 5, ai: 20 } });
    const results = await Promise.all([findLeads({ icp, size: 10 }, d), findLeads({ icp, size: 10 }, d)]);
    expect(results.map((r) => r.ok).sort()).toEqual([false, true]);
    expect(d.fetcher).toHaveBeenCalledTimes(1);
  });

  it("starts again the next day", async () => {
    let now = NOW;
    const d = deps({ caps: { pdl: 4, hunter: 5, ai: 20 }, now: () => now });
    await findLeads({ icp, size: 4 }, d);
    now = new Date("2026-12-04T00:00:01Z");
    expect((await findLeads({ icp, size: 4 }, d)).ok).toBe(true);
  });

  it("sends nothing when the shared key is not set up", async () => {
    const d = deps({ ourKey: "  " });
    expect(await findLeads({ icp, size: 4 }, d)).toEqual({ ok: false, error: { kind: "not_set_up", message: APP_MESSAGES.search_not_set_up } });
    expect(d.fetcher).not.toHaveBeenCalled();
    expect(await used(d)).toBe(0);
  });

  it.each([
    [402, "pdl/error-402.json", "out_of_credits"],
    [429, "pdl/error-429.json", "rate_limited"],
    [401, "pdl/error-401.json", "auth"],
    [500, "pdl/error-500.json", "server"],
  ] as const)("turns a %i answer into its plain message and gives the cap back", async (status, file, kind) => {
    const d = deps({ fetcher: answer(status, file) });
    expect(await findLeads({ icp, size: 10 }, d)).toEqual({ ok: false, error: { kind, message: PROVIDER_MESSAGES.pdl[kind] } });
    expect(await used(d)).toBe(0);
  });

  it("keeps the units taken when no answer came back, because the search may have been billed", async () => {
    const d = deps({ fetcher: vi.fn(async () => Promise.reject(new Error(`socket closed for ${OUR_KEY}`))) });
    expect(await findLeads({ icp, size: 10 }, d)).toEqual({ ok: false, error: { kind: "unreachable", message: PROVIDER_MESSAGES.pdl.unreachable } });
    expect(await used(d)).toBe(10);
  });

  it("keeps the units taken when the answer cannot be read", async () => {
    const d = deps({ fetcher: vi.fn(async () => ({ status: 200, body: null })) });
    expect(await findLeads({ icp, size: 10 }, d)).toMatchObject({ ok: false, error: { kind: "bad_response" } });
    expect(await used(d)).toBe(10);
  });
});

describe("a search with the user's own key", () => {
  it("skips our caps and sends that key", async () => {
    const fetcher = found();
    const d = deps({ switches: OWN_KEYS_ON, fetcher, caps: { pdl: 0, hunter: 0, ai: 0 }, ownerAccess: false, ourKey: undefined });
    expect(await findLeads({ icp, size: 50, ownKey: OWN_KEY }, d)).toMatchObject({ ok: true, mode: "live" });
    expect(sent(fetcher).headers["X-Api-Key"]).toBe(OWN_KEY);
    expect(await d.usage.load(TODAY)).toEqual(emptyUsage(TODAY));
  });

  it("never puts a key in the result", async () => {
    for (const fetcher of [found(), answer(401, "pdl/error-401.json"), vi.fn(async () => Promise.reject(new Error(OWN_KEY)))]) {
      expect(JSON.stringify(await findLeads({ icp, size: 10, ownKey: OWN_KEY }, deps({ switches: OWN_KEYS_ON, fetcher })))).not.toContain(OWN_KEY);
    }
  });

  it("refuses a key with characters no key has, without sending it", async () => {
    const d = deps({ switches: OWN_KEYS_ON });
    expect(await findLeads({ icp, size: 10, ownKey: "two words\nand a line" }, d)).toEqual({ ok: false, error: { kind: "auth", message: PROVIDER_MESSAGES.pdl.auth } });
    expect(d.fetcher).not.toHaveBeenCalled();
  });
});
