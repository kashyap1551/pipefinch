import { describe, expect, it, vi } from "vitest";
import { APP_MESSAGES } from "@/lib/search/messages";
import { unlockEmail, type UnlockDeps } from "@/lib/email/unlock";
import { emptyUsage } from "@/lib/limits/caps";
import { memoryUsageStore } from "@/lib/limits/memoryStore";
import { HUNTER_FINDER_URL } from "@/lib/providers/hunter";
import { PROVIDER_MESSAGES } from "@/lib/providers/messages";
import { fixture } from "./helpers";

const OUR_KEY = "invented-shared-key";
const OWN_KEY = "invented-own-key";
const NOW = new Date("2026-12-03T10:00:00Z");
const TODAY = "2026-12-03";

const answer = (status: number, file: string) => vi.fn<UnlockDeps["fetcher"]>(async () => ({ status, body: fixture(file) }));
const OWN_KEYS_ON = { dataEnabled: true, aiEnabled: false, ownKeysEnabled: true };
const found = () => answer(200, "hunter/finder-200-valid.json");

function deps(change: Partial<UnlockDeps> = {}): UnlockDeps {
  return {
    switches: { dataEnabled: true, aiEnabled: false, ownKeysEnabled: false },
    ownerAccess: true,
    ourKey: OUR_KEY,
    caps: { pdl: 20, hunter: 5, ai: 20 },
    usage: memoryUsageStore(),
    fetcher: found(),
    now: () => NOW,
    ...change,
  };
}

const pick = { firstName: "Jane", lastName: "Sample", domain: "kestrel.example.com" };
const used = async (d: UnlockDeps) => (await d.usage.load(TODAY)).used.hunter;

describe("looking up one picked person's work email", () => {
  it("asks the Finder once, with the name and company domain, and reads the answer", async () => {
    const fetcher = found();
    const d = deps({ fetcher });
    expect(await unlockEmail({ pick }, d)).toEqual({
      ok: true,
      email: { address: "jane.sample@example.com", status: "verified", source: "hunter" },
      score: 90,
      provenance: "found",
      verifiedOn: "2026-10-02",
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    const request = fetcher.mock.calls[0][0];
    expect(request.url).toBe(`${HUNTER_FINDER_URL}?domain=kestrel.example.com&first_name=Jane&last_name=Sample`);
    expect(request.headers["X-API-KEY"]).toBe(OUR_KEY);
    expect(await used(d)).toBe(1);
  });

  it("stops a second lookup when the daily cap is used up", async () => {
    const d = deps({ caps: { pdl: 20, hunter: 1, ai: 20 } });
    expect((await unlockEmail({ pick }, d)).ok).toBe(true);
    expect(await unlockEmail({ pick }, d)).toEqual({ ok: false, error: { kind: "daily_cap", message: APP_MESSAGES.email_cap } });
    expect(d.fetcher).toHaveBeenCalledTimes(1);
  });

  it("does not let two lookups at the same moment both take the last one", async () => {
    const d = deps({ caps: { pdl: 20, hunter: 1, ai: 20 } });
    const results = await Promise.all([unlockEmail({ pick }, d), unlockEmail({ pick }, d)]);
    expect(results.map((r) => r.ok).sort()).toEqual([false, true]);
    expect(d.fetcher).toHaveBeenCalledTimes(1);
  });

  it.each([
    [429, "hunter/error-429.json", "out_of_credits"],
    [403, "hunter/error-403.json", "rate_limited"],
    [401, "hunter/error-401.json", "auth"],
    [451, "hunter/error-451.json", "legal_block"],
    [500, "hunter/error-500.json", "server"],
  ] as const)("turns a %i answer into its plain message and gives the lookup back", async (status, file, kind) => {
    const d = deps({ fetcher: answer(status, file) });
    expect(await unlockEmail({ pick }, d)).toEqual({ ok: false, error: { kind, message: PROVIDER_MESSAGES.hunter[kind] } });
    expect(await used(d)).toBe(0);
  });

  it("counts a lookup that found nothing", async () => {
    const d = deps({ fetcher: answer(200, "hunter/finder-200-no-email.json") });
    expect(await unlockEmail({ pick }, d)).toEqual({ ok: false, error: { kind: "no_match", message: PROVIDER_MESSAGES.hunter.no_match } });
    expect(await used(d)).toBe(1);
  });

  it("keeps the lookup counted when no answer came back", async () => {
    const d = deps({ fetcher: vi.fn(async () => Promise.reject(new Error(`timeout for ${OUR_KEY}`))) });
    expect(await unlockEmail({ pick }, d)).toEqual({ ok: false, error: { kind: "unreachable", message: PROVIDER_MESSAGES.hunter.unreachable } });
    expect(await used(d)).toBe(1);
  });

  it.each([
    ["no first name", { ...pick, firstName: " " }],
    ["no last name", { ...pick, lastName: "" }],
    ["no usable company domain", { ...pick, domain: "not a domain" }],
  ])("spends nothing when the record has %s", async (_, incomplete) => {
    const d = deps();
    expect(await unlockEmail({ pick: incomplete }, d)).toEqual({ ok: false, error: { kind: "bad_request", message: PROVIDER_MESSAGES.hunter.bad_request } });
    expect(d.fetcher).not.toHaveBeenCalled();
    expect(await used(d)).toBe(0);
  });
});

describe("who may look up", () => {
  it("looks up nothing while data is off, even with an own key", async () => {
    const d = deps({ switches: { dataEnabled: false, aiEnabled: false, ownKeysEnabled: false } });
    expect(await unlockEmail({ pick, ownKey: OWN_KEY }, d)).toEqual({ ok: false, error: { kind: "data_off", message: APP_MESSAGES.email_data_off } });
    expect(d.fetcher).not.toHaveBeenCalled();
    expect(await used(d)).toBe(0);
  });

  it("looks up nothing without the owner's access or an own key", async () => {
    const d = deps({ ownerAccess: false });
    expect(await unlockEmail({ pick }, d)).toEqual({ ok: false, error: { kind: "access", message: APP_MESSAGES.email_needs_access } });
    expect(d.fetcher).not.toHaveBeenCalled();
  });

  it("says so when the shared key is not set up", async () => {
    const d = deps({ ourKey: undefined });
    expect(await unlockEmail({ pick }, d)).toEqual({ ok: false, error: { kind: "not_set_up", message: APP_MESSAGES.email_not_set_up } });
    expect(await used(d)).toBe(0);
  });

  it("lets an own key look up past our cap and leaves the cap untouched", async () => {
    const fetcher = found();
    const d = deps({ switches: OWN_KEYS_ON, fetcher, caps: { pdl: 0, hunter: 0, ai: 0 }, ownerAccess: false });
    expect((await unlockEmail({ pick, ownKey: OWN_KEY }, d)).ok).toBe(true);
    expect(fetcher.mock.calls[0][0].headers["X-API-KEY"]).toBe(OWN_KEY);
    expect(fetcher.mock.calls[0][0].url).not.toContain(OWN_KEY);
    expect(await d.usage.load(TODAY)).toEqual(emptyUsage(TODAY));
  });

  it("never puts a key in the result", async () => {
    for (const fetcher of [found(), answer(401, "hunter/error-401.json"), vi.fn(async () => Promise.reject(new Error(OWN_KEY)))]) {
      expect(JSON.stringify(await unlockEmail({ pick, ownKey: OWN_KEY }, deps({ switches: OWN_KEYS_ON, fetcher })))).not.toContain(OWN_KEY);
    }
  });
});
