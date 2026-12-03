import { describe, expect, it } from "vitest";
import { DEFAULT_CAPS, emptyUsage, readCaps, remaining, reserve, settle, usageDay } from "@/lib/limits/caps";

const NOON = new Date("2026-12-03T12:00:00Z");
const NEXT_DAY = new Date("2026-12-04T00:00:01Z");

describe("daily caps for our own keys", () => {
  it("defaults to 20 PDL records, 5 Hunter lookups and 20 AI calls", () => {
    expect(DEFAULT_CAPS).toEqual({ pdl: 20, hunter: 5, ai: 20 });
    expect(readCaps({})).toEqual({ pdl: 20, hunter: 5, ai: 20 });
    expect(readCaps({ PDL_DAILY_RECORD_CAP: "", HUNTER_DAILY_LOOKUP_CAP: "  ", AI_DAILY_CALL_CAP: " " })).toEqual({ pdl: 20, hunter: 5, ai: 20 });
  });

  it("can be set from the environment, including to zero", () => {
    expect(readCaps({ PDL_DAILY_RECORD_CAP: "7", HUNTER_DAILY_LOOKUP_CAP: "0", AI_DAILY_CALL_CAP: "3" })).toEqual({ pdl: 7, hunter: 0, ai: 3 });
  });

  it("spends nothing when a setting cannot be read", () => {
    for (const bad of ["lots", "-1", "2.5", "1e3", "10 records"]) {
      expect(readCaps({ PDL_DAILY_RECORD_CAP: bad }).pdl, bad).toBe(0);
      expect(readCaps({ AI_DAILY_CALL_CAP: bad }).ai, bad).toBe(0);
    }
  });

  it("counts a day in UTC", () => {
    expect(usageDay(new Date("2026-12-03T23:59:59Z"))).toBe("2026-12-03");
    expect(usageDay(NEXT_DAY)).toBe("2026-12-04");
  });
});

describe("the counter", () => {
  const caps = { pdl: 20, hunter: 5, ai: 20 };

  it("counts AI calls beside the others", () => {
    const result = reserve(emptyUsage("2026-12-03"), "ai", 20, caps, NOON);
    expect(result.usage.used).toEqual({ pdl: 0, hunter: 0, ai: 20 });
    expect(reserve(result.usage, "ai", 1, caps, NOON)).toMatchObject({ ok: false, remaining: 0 });
    expect(remaining(result.usage, "pdl", caps, NOON)).toBe(20);
    expect(remaining(result.usage, "ai", caps, NEXT_DAY)).toBe(20);
  });

  it("starts with everything left", () => {
    expect(remaining(emptyUsage("2026-12-03"), "pdl", caps, NOON)).toBe(20);
  });

  it("reserves before a call and never changes the old state", () => {
    const start = emptyUsage("2026-12-03");
    const result = reserve(start, "pdl", 15, caps, NOON);
    expect(result).toMatchObject({ ok: true, usage: { day: "2026-12-03", used: { pdl: 15, hunter: 0 } } });
    expect(start.used.pdl).toBe(0);
    expect(remaining(result.usage, "pdl", caps, NOON)).toBe(5);
  });

  it("refuses all of a request that does not fit", () => {
    const first = reserve(emptyUsage("2026-12-03"), "pdl", 15, caps, NOON);
    const second = reserve(first.usage, "pdl", 6, caps, NOON);
    expect(second).toMatchObject({ ok: false, remaining: 5 });
    expect(second.usage.used.pdl).toBe(15);
  });

  it("keeps the two providers apart", () => {
    const result = reserve(emptyUsage("2026-12-03"), "hunter", 5, caps, NOON);
    expect(remaining(result.usage, "hunter", caps, NOON)).toBe(0);
    expect(remaining(result.usage, "pdl", caps, NOON)).toBe(20);
  });

  it("starts again on a new day", () => {
    const full = reserve(emptyUsage("2026-12-03"), "pdl", 20, caps, NOON).usage;
    expect(remaining(full, "pdl", caps, NEXT_DAY)).toBe(20);
    expect(reserve(full, "pdl", 1, caps, NEXT_DAY).usage).toEqual({ day: "2026-12-04", used: { pdl: 1, hunter: 0, ai: 0 } });
  });

  it("never reports less than nothing when the cap was lowered", () => {
    const used = reserve(emptyUsage("2026-12-03"), "pdl", 20, caps, NOON).usage;
    expect(remaining(used, "pdl", { pdl: 10, hunter: 5, ai: 20 }, NOON)).toBe(0);
  });

  it("refuses a reservation that is not a whole positive number", () => {
    for (const units of [0, -3, 1.5, Number.NaN]) expect(() => reserve(emptyUsage("2026-12-03"), "pdl", units, caps, NOON), String(units)).toThrow("units");
  });

  it("gives back what a call did not use", () => {
    const reserved = reserve(emptyUsage("2026-12-03"), "pdl", 20, caps, NOON).usage;
    expect(settle(reserved, "pdl", { day: "2026-12-03", reserved: 20, spent: 4 }).used.pdl).toBe(4);
    expect(settle(reserved, "pdl", { day: "2026-12-03", reserved: 20, spent: 0 }).used.pdl).toBe(0);
  });

  it("gives nothing back into a new day", () => {
    const today = reserve(emptyUsage("2026-12-04"), "pdl", 3, caps, NEXT_DAY).usage;
    expect(settle(today, "pdl", { day: "2026-12-03", reserved: 20, spent: 0 })).toEqual(today);
  });

  it("counts a call that cost more than was reserved", () => {
    const reserved = reserve(emptyUsage("2026-12-03"), "pdl", 2, caps, NOON).usage;
    expect(settle(reserved, "pdl", { day: "2026-12-03", reserved: 2, spent: 3 }).used.pdl).toBe(3);
  });
});
