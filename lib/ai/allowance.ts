import type { Caps, UsageStore } from "../limits/caps";
import { sharedUsageStore } from "../limits/memoryStore";
import { takeFromCap } from "../limits/spend";

// Who may use OUR AI key: only with the owner's access code, and only up to today's cap. Both AI jobs go through this.

export type AiAllowance = {
  /** True only after the owner's access code was checked. Without it the shared key is never used. */
  ownerAccess: boolean;
  /** Takes one call from today's cap, just before it is made. False when none is left. A call that was sent stays counted. */
  takeCall: () => Promise<boolean>;
};

/** What a caller gets who says nothing: no AI. */
export const NO_ALLOWANCE: AiAllowance = { ownerAccess: false, takeCall: async () => false };

/** For a run the owner starts by hand on their own machine (the evals), which has its own go. */
export const OWNER_RUN: AiAllowance = { ownerAccess: true, takeCall: async () => true };

export function serverAllowance(ownerAccess: boolean, caps: Caps, usage: UsageStore = sharedUsageStore, now: () => Date = () => new Date()): AiAllowance {
  return { ownerAccess, takeCall: async () => (await takeFromCap(usage, "ai", 1, caps, now())).ok };
}
