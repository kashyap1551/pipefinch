import { describe, expect, it, vi } from "vitest";
import { readSwitches } from "@/lib/config/switches";
import { unlockEmail, type UnlockDeps } from "@/lib/email/unlock";
import { memoryUsageStore } from "@/lib/limits/memoryStore";
import { APP_MESSAGES } from "@/lib/search/messages";
import { findLeads, type SearchDeps } from "@/lib/search/service";
import { exampleIcp, fixture } from "./helpers";

// Every combination of: data on or off, own keys on or off, owner access or not, an own key sent or not.

const OUR_KEY = "invented-shared-key";
const OWN_KEY = "invented-own-key";
const NOW = new Date("2026-12-03T10:00:00Z");
const TODAY = "2026-12-03";
const yesNo = [false, true];

const combos = yesNo.flatMap((dataEnabled) =>
  yesNo.flatMap((ownKeysEnabled) => yesNo.flatMap((ownerAccess) => yesNo.map((sendsOwn) => ({ dataEnabled, ownKeysEnabled, ownerAccess, sendsOwn })))),
);
type Combo = (typeof combos)[number];

const name = (c: Combo) => `data ${c.dataEnabled ? "on" : "off"}, own keys ${c.ownKeysEnabled ? "on" : "off"}, ${c.ownerAccess ? "with" : "without"} access, ${c.sendsOwn ? "own key sent" : "no own key"}`;

function deps(c: Combo, file: string) {
  return {
    switches: { dataEnabled: c.dataEnabled, aiEnabled: false, ownKeysEnabled: c.ownKeysEnabled },
    ownerAccess: c.ownerAccess,
    ourKey: OUR_KEY,
    caps: { pdl: 20, hunter: 5, ai: 20 },
    usage: memoryUsageStore(),
    fetcher: vi.fn<SearchDeps["fetcher"]>(async () => ({ status: 200, body: fixture(file) })),
    now: () => NOW,
  } satisfies SearchDeps & UnlockDeps;
}

type Expected = "closed" | "own_keys_off" | "own" | "shared" | "no_access";

function expected(c: Combo): Expected {
  if (!c.dataEnabled) return "closed";
  if (c.sendsOwn) return c.ownKeysEnabled ? "own" : "own_keys_off";
  return c.ownerAccess ? "shared" : "no_access";
}

describe("the own-keys switch", () => {
  it("is off unless set to exactly true", () => {
    expect(readSwitches({}).ownKeysEnabled).toBe(false);
    expect(readSwitches({ OWN_KEYS_ENABLED: "true" }).ownKeysEnabled).toBe(true);
    for (const value of ["TRUE", "1", "yes", " true", "false", ""]) expect(readSwitches({ OWN_KEYS_ENABLED: value }).ownKeysEnabled, value).toBe(false);
  });
});

describe("search", () => {
  it.each(combos.map((c) => [name(c), c] as const))("%s", async (_, c) => {
    const d = deps(c, "pdl/search-200.json");
    const result = await findLeads({ icp: exampleIcp(), size: 10, ...(c.sendsOwn ? { ownKey: OWN_KEY } : {}) }, d);
    const used = (await d.usage.load(TODAY)).used.pdl;
    const sentKey = d.fetcher.mock.calls[0]?.[0].headers["X-Api-Key"];

    switch (expected(c)) {
      case "closed":
      case "no_access":
        expect(result).toMatchObject({ ok: true, mode: "demo" });
        expect([sentKey, used]).toEqual([undefined, 0]);
        break;
      case "own_keys_off":
        expect(result).toEqual({ ok: false, error: { kind: "own_keys_off", message: APP_MESSAGES.own_keys_off } });
        expect([sentKey, used]).toEqual([undefined, 0]);
        break;
      case "own":
        expect(result).toMatchObject({ ok: true, mode: "live" });
        expect([sentKey, used]).toEqual([OWN_KEY, 0]);
        break;
      case "shared":
        expect(result).toMatchObject({ ok: true, mode: "live" });
        expect([sentKey, used]).toEqual([OUR_KEY, 4]);
        break;
    }
  });
});

describe("email lookup", () => {
  const pick = { firstName: "Jane", lastName: "Sample", domain: "kestrel.example.com" };

  it.each(combos.map((c) => [name(c), c] as const))("%s", async (_, c) => {
    const d = deps(c, "hunter/finder-200-valid.json");
    const result = await unlockEmail({ pick, ...(c.sendsOwn ? { ownKey: OWN_KEY } : {}) }, d);
    const used = (await d.usage.load(TODAY)).used.hunter;
    const sentKey = d.fetcher.mock.calls[0]?.[0].headers["X-API-KEY"];
    const refusal = (kind: "data_off" | "own_keys_off" | "access", message: string) => {
      expect(result).toEqual({ ok: false, error: { kind, message } });
      expect([sentKey, used]).toEqual([undefined, 0]);
    };

    switch (expected(c)) {
      case "closed":
        refusal("data_off", APP_MESSAGES.email_data_off);
        break;
      case "own_keys_off":
        refusal("own_keys_off", APP_MESSAGES.own_keys_off);
        break;
      case "no_access":
        refusal("access", APP_MESSAGES.email_needs_access);
        break;
      case "own":
        expect(result.ok).toBe(true);
        expect([sentKey, used]).toEqual([OWN_KEY, 0]);
        break;
      case "shared":
        expect(result.ok).toBe(true);
        expect([sentKey, used]).toEqual([OUR_KEY, 1]);
        break;
    }
  });
});
