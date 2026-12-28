// PF-106: two brakes on the server's own routes: how large a request may be, and how many one client may send in a minute. The
// count is kept in this server instance's memory, as the wrong-code count is (lib/access/tries.ts): a brake, not a wall.

/** Far more than the largest request the app's own screens make (a lead, a profile and a description). */
export const MAX_BODY_BYTES = 100_000;

export const MAX_REQUESTS_PER_MINUTE = 120;
/** Where the host does not say who is asking, everybody counts as one client and gets more room. */
export const MAX_UNNAMED_PER_MINUTE = 600;
const WINDOW_MS = 60_000;
const MAX_CLIENTS = 1000;

export function newRateLimiter(max = MAX_REQUESTS_PER_MINUTE, unnamedMax = MAX_UNNAMED_PER_MINUTE) {
  const clients = new Map<string, { count: number; since: number }>();
  return {
    /** Counts one request; true when this client has sent too many in the last minute. */
    over(client: string, now: Date): boolean {
      const at = now.getTime();
      const known = clients.get(client);
      if (known && at - known.since < WINDOW_MS) return ++known.count > (client === "unknown" ? unnamedMax : max);
      if (clients.size >= MAX_CLIENTS) clients.clear(); // a flood of made-up clients: start again rather than grow
      clients.set(client, { count: 1, since: at });
      return false;
    },
  };
}

export const sharedRate = newRateLimiter();

/** The body's text, or null when it is larger than any real request: reading stops there. */
export async function limitedText(request: Request, max = MAX_BODY_BYTES): Promise<string | null> {
  if (Number(request.headers.get("content-length") ?? 0) > max) return null;
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}
