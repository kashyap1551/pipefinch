// A limit on wrong access codes, per client, counted in this server instance's memory (like the daily caps: a restart or a second
// instance counts from zero). It is a brake on noise, not the lock: a code of 24 or more random characters cannot be guessed.

export const MAX_WRONG_TRIES = 10;
export const TRIES_WINDOW_MS = 15 * 60 * 1000;
const MAX_CLIENTS = 1000;

export type TryLimiter = {
  /** True while this client has used up its wrong tries. */
  locked(client: string, now: Date): boolean;
  /** Counts one wrong code. */
  wrong(client: string, now: Date): void;
};

export function newTryLimiter(max = MAX_WRONG_TRIES, windowMs = TRIES_WINDOW_MS): TryLimiter {
  const clients = new Map<string, { count: number; since: number }>();
  const current = (client: string, at: number) => {
    const known = clients.get(client);
    return known && at - known.since < windowMs ? known : undefined;
  };
  return {
    locked: (client, now) => (current(client, now.getTime())?.count ?? 0) >= max,
    wrong: (client, now) => {
      const at = now.getTime();
      const known = current(client, at);
      if (known) known.count++;
      else {
        if (clients.size >= MAX_CLIENTS) for (const [name, entry] of clients) if (at - entry.since >= windowMs) clients.delete(name);
        if (clients.size >= MAX_CLIENTS) clients.clear(); // a flood of made-up clients: start again rather than grow
        clients.set(client, { count: 1, since: at });
      }
    },
  };
}

export const sharedTries = newTryLimiter();

/** Who is asking, as the host tells us (Vercel sets x-forwarded-for itself). Without it, everybody counts as one client. */
export function clientOf(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (forwarded || headers.get("x-real-ip")?.trim() || "unknown").slice(0, 100);
}
