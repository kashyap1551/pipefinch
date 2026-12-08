import type { Switches } from "../config/switches";
import { normalizeDomain } from "../leads/normalize";
import type { Caps, UsageStore } from "../limits/caps";
import { freshHunter, hunterUsedUp, type MonthlyState } from "../limits/monthly";
import { takeFromCap } from "../limits/spend";
import { dataCall, type Call } from "../log/call";
import { looksLikeKey } from "../net/keys";
import type { Fetcher } from "../net/send";
import { failure, type ProviderError } from "../providers/errors";
import { buildEmailFinderRequest, buildHunterAccountRequest, parseEmailFinderResponse, parseHunterAccountResponse, type EmailFinderInput, type EmailFinderResult } from "../providers/hunter";
import { APP_MESSAGES } from "../search/messages";

// The work email of ONE person the user picked, from Hunter's Email Finder. There is no list version: a search never looks up emails.
// No environment and no network of its own. A key passes into the request and nowhere else. Each request writes one log line without
// the key and without the person (lib/log/call.ts).

export type UnlockInput = {
  /** The picked person: what the Finder needs, and nothing more. */
  pick: EmailFinderInput;
  /** The user's own email service key, accepted only with own keys switched on. With it, our cap does not apply. */
  ownKey?: string;
};

export type UnlockDeps = {
  switches: Switches;
  /** True only after the owner's access code was checked. Without it the shared key is never used. */
  ownerAccess: boolean;
  ourKey?: string;
  caps: Caps;
  usage: UsageStore;
  /** What is left of the free monthly allowance, as last seen. Without it, no reserve is kept and the free account call is never made. */
  monthly?: MonthlyState;
  fetcher: Fetcher;
  now: () => Date;
  /** Writes the line about a request to a provider (lib/log/call.ts). The server hands it in. */
  log?: (call: Call) => void;
};

export type UnlockError = { kind: ProviderError["kind"] | "daily_cap" | "not_set_up" | "data_off" | "own_keys_off" | "access"; message: string };

export type UnlockResult = Extract<EmailFinderResult, { ok: true }> | { ok: false; error: UnlockError };

const refused = (kind: UnlockError["kind"], message: string): UnlockResult => ({ ok: false, error: { kind, message } });
const providerRefusal = (kind: "auth" | "bad_request" | "unreachable") => {
  const { error } = failure("hunter", kind, 0);
  return refused(error.kind, error.message);
};

/** One request to Hunter is about to be sent: what is returned writes its line, once, when the outcome is known. */
function hunterLine(deps: UnlockDeps) {
  const started = Date.now();
  return (ok: boolean, status: number | null, results: number | null) => deps.log?.(dataCall("/api/email", "hunter", { ok, status, results, ms: Date.now() - started }));
}

/**
 * What Hunter says is left this month, for the shared key only. Hunter's account call is free ("This call is free", https://hunter.io/api-documentation)
 * and is made at most once every ten minutes per instance. If it does not answer, the value stays unknown and Hunter's own limit (429) is the stop.
 */
async function hunterLeft(deps: UnlockDeps, state: MonthlyState, key: string): Promise<number | null> {
  const now = deps.now();
  const cached = freshHunter(state, now);
  if (cached) return cached.left;
  let left: number | null = null;
  const request = buildHunterAccountRequest(key);
  const line = hunterLine(deps);
  try {
    const answer = await deps.fetcher(request);
    const result = parseHunterAccountResponse(answer.status, answer.body);
    if (result.ok) left = result.remaining;
    line(result.ok, answer.status, null); // the account check returns no records
  } catch {
    line(false, null, null);
    // Dropped: the error could name the key. The value stays unknown.
  }
  state.hunter = { left, at: now };
  return left;
}

export async function unlockEmail({ pick, ownKey }: UnlockInput, deps: UnlockDeps): Promise<UnlockResult> {
  if (!deps.switches.dataEnabled) return refused("data_off", APP_MESSAGES.email_data_off);
  const own = ownKey?.trim() || undefined;
  if (own && !deps.switches.ownKeysEnabled) return refused("own_keys_off", APP_MESSAGES.own_keys_off);
  if (!own && !deps.ownerAccess) return refused("access", APP_MESSAGES.email_needs_access);

  // Everything that can be checked is checked before a unit of the cap is taken.
  const person = { firstName: pick.firstName.trim(), lastName: pick.lastName.trim(), domain: normalizeDomain(pick.domain) ?? "" };
  if (!person.firstName || !person.lastName || !person.domain) return providerRefusal("bad_request");
  const key = own ?? deps.ourKey?.trim();
  if (!key) return refused("not_set_up", APP_MESSAGES.email_not_set_up);
  if (!looksLikeKey(key)) return providerRefusal("auth");
  const request = buildEmailFinderRequest(person, key);

  // The monthly reserve (the shared key only): refused before a unit of the daily cap is taken.
  if (!own && deps.monthly && hunterUsedUp(await hunterLeft(deps, deps.monthly, key))) return refused("out_of_credits", APP_MESSAGES.email_used_up);

  const taken = own ? null : await takeFromCap(deps.usage, "hunter", 1, deps.caps, deps.now());
  if (taken && !taken.ok) return refused("daily_cap", APP_MESSAGES.email_cap);

  let answer;
  const line = hunterLine(deps);
  try {
    answer = await deps.fetcher(request);
  } catch {
    line(false, null, null);
    // The lookup stays counted: it may have reached Hunter. The error itself is dropped (it could name the key or the person).
    return providerRefusal("unreachable");
  }

  // Our cap counts lookups. An error answer was not one; an answer with nothing found was.
  if (answer.status !== 200) await taken?.settleWith(0);
  const result = parseEmailFinderResponse(answer.status, answer.body);
  // "No address found" is an answer with no records, not a failed call.
  const noMatch = !result.ok && result.error.kind === "no_match";
  line(result.ok || noMatch, answer.status, result.ok ? 1 : noMatch ? 0 : null);
  if (!own && deps.monthly) {
    // A 429 is Hunter's usage limit: none is left. A found address used a credit: count it, until the next account call.
    if (answer.status === 429) deps.monthly.hunter = { left: 0, at: deps.now() };
    else if (result.ok && deps.monthly.hunter?.left) deps.monthly.hunter = { ...deps.monthly.hunter, left: deps.monthly.hunter.left - 1 };
  }
  if (!own && deps.monthly && !result.ok && result.error.kind === "out_of_credits") return refused("out_of_credits", APP_MESSAGES.email_used_up);
  return result.ok ? result : refused(result.error.kind, result.error.message);
}
