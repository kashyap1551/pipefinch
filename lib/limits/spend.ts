import { reserve, settle, usageDay, type CappedProvider, type Caps, type UsageStore } from "./caps";

export type Taken = { ok: true; settleWith: (spent: number) => Promise<void> } | { ok: false };

/** Takes units from today's cap before a call. Unless `settleWith` says otherwise afterwards, they stay spent. */
export async function takeFromCap(store: UsageStore, provider: CappedProvider, units: number, caps: Caps, now: Date): Promise<Taken> {
  const day = usageDay(now);
  const ok = await store.update(day, (usage) => {
    const reservation = reserve(usage, provider, units, caps, now);
    return { usage: reservation.usage, result: reservation.ok };
  });
  if (!ok) return { ok: false };
  return {
    ok: true,
    settleWith: (spent) => store.update(day, (usage) => ({ usage: settle(usage, provider, { day, reserved: units, spent }), result: undefined })),
  };
}
