import type { ProviderRequest } from "../providers/types";

// The only code that sends a request to a provider. Who may call it, and when, is decided before: the data switch, access and the caps.
// It logs nothing: a request carries a key.

export type ProviderAnswer = { status: number; body: unknown };
export type Fetcher = (request: ProviderRequest) => Promise<ProviderAnswer>;

const PROVIDER_HOSTS = ["api.peopledatalabs.com", "api.hunter.io"];
const TIMEOUT_MS = 20_000;

export const sendProviderRequest: Fetcher = async ({ method, url, headers, body }) => {
  const address = new URL(url);
  if (address.protocol !== "https:" || !PROVIDER_HOSTS.includes(address.host)) throw new Error("Refused: not a provider address");
  // No redirects: a key must never follow one to another address.
  const response = await fetch(url, { method, headers, body, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  return { status: response.status, body: await response.json().catch(() => null) };
};
