import { describe, expect, it } from "vitest";
import { looksLikeKey } from "@/lib/net/keys";
import { freshHunter, HUNTER_ACCOUNT_EVERY_MS, HUNTER_RESERVE, hunterUsedUp, LIVE_SEARCH_MAX, newMonthlyState, PDL_RESERVE, pdlUsedUp } from "@/lib/limits/monthly";

// PF-81, paths 7 and 8 of the ten (docs/rounds/PF-81-report.md). Both were only reached through a route, which never tried the edges.

describe("what may be sent as a key", () => {
  it.each(["invented-key_0123456789", "a", "a".repeat(200), "AbC.123~!#$%&'()*+,/:;<=>?@[]^`{|}"])("accepts %j", (key) => {
    expect(looksLikeKey(key)).toBe(true);
  });

  // A key goes into a request header: a line break would let a pasted text add headers of its own.
  it.each([
    ["nothing", ""],
    ["a space inside", "invented key"],
    ["a space at the end", "invented-key "],
    ["a line break", "invented-key\nX-Injected: 1"],
    ["a carriage return", "invented-key\r\nX-Injected: 1"],
    ["a tab", "invented\tkey"],
    ["a letter with an accent", "invented-kéy"],
    ["201 characters", "a".repeat(201)],
  ])("refuses %s", (_what, key) => {
    expect(looksLikeKey(key)).toBe(false);
  });
});

describe("the monthly reserve of the free plans", () => {
  const NOW = new Date("2026-12-03T12:00:00Z");
  const after = (ms: number) => new Date(NOW.getTime() + ms);

  it("keeps the numbers the owner chose: 5 real leads a search, a reserve of 10 and of 2", () => {
    expect([LIVE_SEARCH_MAX, PDL_RESERVE, HUNTER_RESERVE]).toEqual([5, 10, 2]);
  });

  it("calls People Data Labs used up only when it is known and under the reserve", () => {
    const state = (left: number) => ({ ...newMonthlyState(), pdl: { left, at: NOW } });
    expect(pdlUsedUp(newMonthlyState())).toBe(false); // unknown is not used up: the provider's own limit decides
    expect(pdlUsedUp(state(PDL_RESERVE))).toBe(false);
    expect(pdlUsedUp(state(PDL_RESERVE - 1))).toBe(true);
    expect(pdlUsedUp(state(0))).toBe(true);
  });

  it("calls Hunter used up only when it is known and under the reserve", () => {
    expect(hunterUsedUp(null)).toBe(false);
    expect(hunterUsedUp(HUNTER_RESERVE)).toBe(false);
    expect(hunterUsedUp(HUNTER_RESERVE - 1)).toBe(true);
    expect(hunterUsedUp(0)).toBe(true);
  });

  it("reuses Hunter's answer for 10 minutes and then asks again", () => {
    const state = { ...newMonthlyState(), hunter: { left: 12, at: NOW } };
    expect(freshHunter(state, NOW)).toEqual({ left: 12 });
    expect(freshHunter(state, after(HUNTER_ACCOUNT_EVERY_MS - 1))).toEqual({ left: 12 });
    expect(freshHunter(state, after(HUNTER_ACCOUNT_EVERY_MS))).toBeUndefined();
  });

  it("asks when nothing is known, and remembers that Hunter did not say", () => {
    expect(freshHunter(newMonthlyState(), NOW)).toBeUndefined();
    expect(freshHunter({ ...newMonthlyState(), hunter: { left: null, at: NOW } }, after(1000))).toEqual({ left: null });
  });
});
