import { describe, expect, it } from "vitest";
import { NO_ALLOWANCE, OWNER_RUN, serverAllowance } from "@/lib/ai/allowance";
import { usageDay } from "@/lib/limits/caps";
import { memoryUsageStore } from "@/lib/limits/memoryStore";
import { takeFromCap } from "@/lib/limits/spend";

// PF-81, path 1 and 10 of the ten (docs/rounds/PF-81-report.md): the daily cap on OUR AI key. tests/caps.test.ts holds the sums
// (reserve, settle); nothing held the step that every AI call goes through (lib/limits/spend.ts, lib/ai/allowance.ts), where a slip
// would spend the owner's money. All invented: no key, no network.

const CAPS = { pdl: 20, hunter: 5, ai: 3 };
const NOON = new Date("2026-12-03T12:00:00Z");
const NEXT_DAY = new Date("2026-12-04T00:00:01Z");
const used = async (store: ReturnType<typeof memoryUsageStore>, at = NOON) => (await store.load(usageDay(at))).used;

describe("taking a call from today's cap", () => {
  it("lets exactly the cap through and then says no, without counting the refusals", async () => {
    const store = memoryUsageStore();
    const answers = [];
    for (let call = 0; call < 5; call++) answers.push((await takeFromCap(store, "ai", 1, CAPS, NOON)).ok);
    expect(answers).toEqual([true, true, true, false, false]);
    expect((await used(store)).ai).toBe(3);
  });

  it("takes all the units asked for or none", async () => {
    const store = memoryUsageStore();
    expect((await takeFromCap(store, "pdl", 15, CAPS, NOON)).ok).toBe(true);
    expect((await takeFromCap(store, "pdl", 6, CAPS, NOON)).ok).toBe(false);
    expect((await used(store)).pdl).toBe(15);
    expect((await takeFromCap(store, "pdl", 5, CAPS, NOON)).ok).toBe(true);
  });

  it("counts each provider on its own", async () => {
    const store = memoryUsageStore();
    for (let call = 0; call < 3; call++) await takeFromCap(store, "ai", 1, CAPS, NOON);
    expect(await used(store)).toEqual({ pdl: 0, hunter: 0, ai: 3 });
    expect((await takeFromCap(store, "hunter", 1, CAPS, NOON)).ok).toBe(true);
  });

  it("starts again with a new day, counted in UTC", async () => {
    const store = memoryUsageStore();
    for (let call = 0; call < 3; call++) await takeFromCap(store, "ai", 1, CAPS, NOON);
    expect((await takeFromCap(store, "ai", 1, CAPS, new Date("2026-12-03T23:59:59Z"))).ok).toBe(false);
    expect((await takeFromCap(store, "ai", 1, CAPS, NEXT_DAY)).ok).toBe(true);
    expect((await used(store, NEXT_DAY)).ai).toBe(1);
    expect((await used(store)).ai).toBe(3);
  });

  it("lets nothing through when the cap is zero", async () => {
    expect((await takeFromCap(memoryUsageStore(), "ai", 1, { ...CAPS, ai: 0 }, NOON)).ok).toBe(false);
  });

  it("does not let two calls at the same moment both take the last one", async () => {
    const store = memoryUsageStore();
    for (let call = 0; call < 2; call++) await takeFromCap(store, "ai", 1, CAPS, NOON);
    const both = await Promise.all([takeFromCap(store, "ai", 1, CAPS, NOON), takeFromCap(store, "ai", 1, CAPS, NOON)]);
    expect(both.filter((taken) => taken.ok)).toHaveLength(1);
    expect((await used(store)).ai).toBe(3);
  });

  it("gives back a call that was never sent, and keeps one that was", async () => {
    const store = memoryUsageStore();
    const first = await takeFromCap(store, "ai", 1, CAPS, NOON);
    const second = await takeFromCap(store, "ai", 1, CAPS, NOON);
    if (!first.ok || !second.ok) throw new Error("the first two calls were allowed");
    await first.settleWith(0);
    await second.settleWith(1);
    expect((await used(store)).ai).toBe(1);
  });
});

describe("who may use our AI key, and how much", () => {
  it("gives nothing to a caller who says nothing, and everything to the owner's own run", async () => {
    expect([NO_ALLOWANCE.ownerAccess, await NO_ALLOWANCE.takeCall()]).toEqual([false, false]);
    expect([OWNER_RUN.ownerAccess, await OWNER_RUN.takeCall()]).toEqual([true, true]);
  });

  it("carries the result of the access check, and counts each call against the cap", async () => {
    const store = memoryUsageStore();
    expect(serverAllowance(false, CAPS, store, () => NOON).ownerAccess).toBe(false);
    const allowance = serverAllowance(true, CAPS, store, () => NOON);
    expect(allowance.ownerAccess).toBe(true);
    expect([await allowance.takeCall(), await allowance.takeCall(), await allowance.takeCall(), await allowance.takeCall()]).toEqual([true, true, true, false]);
  });

  it("is one cap for all three AI jobs (profile, drafts, research) on a server", async () => {
    const store = memoryUsageStore();
    const profile = serverAllowance(true, CAPS, store, () => NOON);
    const draft = serverAllowance(true, CAPS, store, () => NOON);
    const research = serverAllowance(true, CAPS, store, () => NOON);
    expect(await profile.takeCall()).toBe(true);
    expect(await draft.takeCall()).toBe(true);
    expect(await research.takeCall()).toBe(true);
    expect(await profile.takeCall()).toBe(false);
    expect(await research.takeCall()).toBe(false);
  });

  it("follows the clock it is given: yesterday's calls do not count today", async () => {
    const store = memoryUsageStore();
    let now = NOON;
    const allowance = serverAllowance(true, { ...CAPS, ai: 1 }, store, () => now);
    expect(await allowance.takeCall()).toBe(true);
    expect(await allowance.takeCall()).toBe(false);
    now = NEXT_DAY;
    expect(await allowance.takeCall()).toBe(true);
  });
});
