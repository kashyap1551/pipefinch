import { checkAccess, type Access } from "../access/check";
import { ACCESS_HEADER } from "../access/header";
import { readSwitches } from "../config/switches";
import { readCaps } from "../limits/caps";
import { sharedUsageStore } from "../limits/memoryStore";
import { sendProviderRequest } from "../net/send";
import type { SearchDeps } from "../search/service";

// What the API routes share. This is where the server's environment is read; the services get it handed in.
// Nothing here or in the routes writes a log: requests carry keys, an access code and people's names.

export { ACCESS_HEADER };
export const PDL_KEY_HEADER = "x-pipefinch-pdl-key";
export const HUNTER_KEY_HEADER = "x-pipefinch-hunter-key";

export function serverContext(request: Request): { access: Access; deps: Omit<SearchDeps, "ourKey" | "ownerAccess"> } {
  return {
    access: checkAccess(process.env.PIPEFINCH_ACCESS_CODE, request.headers.get(ACCESS_HEADER)),
    deps: { switches: readSwitches(process.env), caps: readCaps(process.env), usage: sharedUsageStore, fetcher: sendProviderRequest, now: () => new Date() },
  };
}

const STATUS_BY_KIND: Record<string, number> = {
  bad_request: 400,
  access: 401,
  auth: 401,
  own_keys_off: 403,
  out_of_credits: 402,
  no_match: 404,
  daily_cap: 429,
  rate_limited: 429,
  legal_block: 451,
  not_set_up: 503,
  data_off: 503,
  ai_off: 503,
  needs_description: 400,
  rejected: 422,
  pending: 503,
  try_later: 503,
};

export function answer(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export function refusal(error: { kind: string; message: string }): Response {
  // Only these two parts ever leave: nothing a provider wrote. Anything not listed above is the other side's fault.
  return answer({ ok: false, error: { kind: error.kind, message: error.message } }, STATUS_BY_KIND[error.kind] ?? 502);
}

/** The body, if it is JSON of the expected shape. What was wrong with it is not repeated back. */
export async function readBody<T>(request: Request, schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false } }): Promise<T | null> {
  const body = await request.json().catch(() => undefined);
  const read = schema.safeParse(body);
  return read.success ? read.data : null;
}
