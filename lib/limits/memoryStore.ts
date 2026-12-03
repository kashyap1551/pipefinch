import { emptyUsage, type Usage, type UsageStore } from "./caps";

// The cap counter, held in the server's memory. IT RESETS WHEN THE SERVER RESTARTS, and every server process (on Vercel: every
// instance) counts for itself. Good enough while data is off or on one machine; a shared, lasting store is needed before it is public.

export function memoryUsageStore(): UsageStore {
  const days = new Map<string, Usage>();
  const read = (day: string) => days.get(day) ?? emptyUsage(day);
  return {
    load: async (day) => read(day),
    // No await between reading and saving: nothing else can run in between.
    update: async (day, change) => {
      const { usage, result } = change(read(day));
      days.set(day, usage);
      return result;
    },
  };
}

/** The one counter the routes of a running server use. */
export const sharedUsageStore = memoryUsageStore();
