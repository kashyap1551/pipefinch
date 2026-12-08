import type { ProviderRequest } from "../providers/types";

// The only code that sends a request to a provider. Who may call it, and when, is decided before: the data switch, access and the caps.
// It logs nothing: a request carries a key. Its callers write the line about each call (lib/log/call.ts).

/** Of the answer's headers only the ones named in KEPT_HEADERS are passed on (lowercase names): nothing else is read, so nothing else can leak. */
export type ProviderAnswer = { status: number; body: unknown; headers?: Record<string, string> };
export type Fetcher = (request: ProviderRequest) => Promise<ProviderAnswer>;

const PROVIDER_HOSTS = ["api.peopledatalabs.com", "api.hunter.io"];
const TIMEOUT_MS = 20_000;
/** People Data Labs' credit header (https://docs.peopledatalabs.com/docs/usage-limits.md): the total credits left. Every API response includes it. */
const KEPT_HEADERS = ["x-totallimit-remaining"];

export const sendProviderRequest: Fetcher = async ({ method, url, headers, body }) => {
  const address = new URL(url);
  if (address.protocol !== "https:" || !PROVIDER_HOSTS.includes(address.host)) throw new Error("Refused: not a provider address");
  // No redirects: a key must never follow one to another address.
  const response = await fetch(url, { method, headers, body, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  const kept: Record<string, string> = {};
  for (const name of KEPT_HEADERS) {
    const value = response.headers.get(name);
    if (value !== null) kept[name] = value;
  }
  return { status: response.status, body: await response.json().catch(() => null), ...(Object.keys(kept).length ? { headers: kept } : {}) };
};
