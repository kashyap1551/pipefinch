import { checkAccess, type Access } from "../access/check";
import { ACCESS_HEADER } from "../access/header";
import { clientOf, sharedTries } from "../access/tries";
import { readSwitches } from "../config/switches";
import { readCaps } from "../limits/caps";
import { logCall } from "../log/call";
import { sharedUsageStore } from "../limits/memoryStore";
import { sharedMonthly } from "../limits/monthly";
import { sendProviderRequest } from "../net/send";
import { limitedText, sharedRate } from "./limits";
import { APP_MESSAGES } from "../search/messages";
import type { SearchDeps } from "../search/service";

// What the API routes share. This is where the server's environment is read; the services get it handed in.
// Requests carry keys, an access code and people's names, so nothing of a request is ever written to a log. The one line about a call
// to a provider is built from a fixed list of fields (lib/log/call.ts).

export { ACCESS_HEADER };
export const PDL_KEY_HEADER = "x-pipefinch-pdl-key";
export const HUNTER_KEY_HEADER = "x-pipefinch-hunter-key";

/** "locked": this client sent too many wrong codes lately, so a code from it is not looked at. "busy": too many requests at all. */
export type RouteAccess = Access | "locked" | "busy";

/**
 * Every live route starts here, before it reads anything else: the access code is checked on the server on every request, and a wrong
 * code is counted against the client that sent it. Without a code (or with the code left unset on the server) the answer is "none".
 */
export function serverContext(request: Request): { access: RouteAccess; deps: Omit<SearchDeps, "ourKey" | "ownerAccess"> } {
  const now = new Date();
  const sent = request.headers.get(ACCESS_HEADER);
  const client = clientOf(request.headers);
  let access: RouteAccess;
  if (sharedRate.over(client, now)) access = "busy";
  else if (sent && sharedTries.locked(client, now)) access = "locked";
  else {
    access = checkAccess(process.env.PIPEFINCH_ACCESS_CODE, sent);
    if (access === "wrong") sharedTries.wrong(client, now);
  }
  return {
    access,
    deps: { switches: readSwitches(process.env), caps: readCaps(process.env), usage: sharedUsageStore, monthly: sharedMonthly, fetcher: sendProviderRequest, now: () => new Date(), log: logCall },
  };
}

/** The answer for a code that is wrong or locked out; null when the request may go on. */
export function accessRefusal(access: RouteAccess): Response | null {
  if (access === "wrong") return refusal({ kind: "access", message: APP_MESSAGES.wrong_access_code });
  if (access === "locked") return refusal({ kind: "too_many_tries", message: APP_MESSAGES.too_many_tries });
  if (access === "busy") return refusal({ kind: "rate_limited", message: APP_MESSAGES.too_many_requests });
  return null;
}

const STATUS_BY_KIND: Record<string, number> = {
  bad_request: 400,
  access: 401,
  too_many_tries: 429,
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
  no_website: 422,
  site_unreadable: 422,
  site_forbids: 422,
  site_empty: 422,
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
  const text = await limitedText(request).catch(() => null);
  let body: unknown;
  try {
    body = text === null ? undefined : JSON.parse(text);
  } catch {
    body = undefined;
  }
  const read = schema.safeParse(body);
  return read.success ? read.data : null;
}
