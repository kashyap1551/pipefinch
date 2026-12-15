import type { Switches } from "../config/switches";
import type { ExampleId } from "../demo/examples";
import type { Icp } from "../icp/types";
import { loadLeads } from "../leads/source";
import type { Lead } from "../leads/types";
import type { Caps, UsageStore } from "../limits/caps";
import { dataCall, type Call } from "../log/call";
import { LIVE_SEARCH_MAX, pdlUsedUp, type MonthlyState } from "../limits/monthly";
import { takeFromCap } from "../limits/spend";
import { looksLikeKey } from "../net/keys";
import type { Fetcher } from "../net/send";
import { failure, type ProviderError } from "../providers/errors";
import { buildPdlSearchRequest, parsePdlSearchResponse, PDL_MAX_SIZE, readPdlCreditsLeft } from "../providers/pdl";
import { rankLeads, type Ranking } from "../ranking/rank";
import { unreadTitles } from "../ranking/titleAi";
import type { TitleRead, TitlesResult } from "../ranking/titleService";
import { APP_MESSAGES } from "./messages";

// The one way to get a ranked list of leads. No environment and no network of its own: everything is handed in.
// A key passes through into the request and nowhere else: it is not stored, returned or logged. Each request writes one log line
// without it and without anything of the leads (lib/log/call.ts).

export type SearchInput = {
  icp: Icp;
  /** How many records to ask for. Each one returned costs a credit. */
  size: number;
  /** The user's own lead database key, accepted only with data and own keys switched on. With it, our caps do not apply. */
  ownKey?: string;
  /** While demo leads are shown: the example whose own invented leads to use. Ignored by a live search. */
  demoSet?: ExampleId;
};

export type SearchDeps = {
  switches: Switches;
  /** True only after the owner's access code was checked. Without it the shared key is never used. */
  ownerAccess: boolean;
  ourKey?: string;
  caps: Caps;
  usage: UsageStore;
  /** What is left of the free monthly allowance, as last seen. Without it, no reserve is kept. */
  monthly?: MonthlyState;
  fetcher: Fetcher;
  now: () => Date;
  /** Writes the line about a request to a provider (lib/log/call.ts). The server hands it in. */
  log?: (call: Call) => void;
  /**
   * PF-84: asks the AI about job titles the word list cannot read (lib/ranking/titleService.ts). Only a live search uses it, and only when
   * there are such titles. Without it, or when it fails, those titles stay "no evidence" and the search goes on.
   */
  readTitles?: (titles: string[]) => Promise<TitlesResult>;
};

export type SearchError = { kind: ProviderError["kind"] | "daily_cap" | "not_set_up" | "own_keys_off"; message: string };

export type SearchResult =
  | ({
      ok: true;
      mode: "demo" | "live";
      /** How many people the lead database says match; null for demo leads. */
      total: number | null;
      /** Real leads left this month, as the last search's own answer said; null for demo leads and while it is not known. */
      realLeadsLeft: number | null;
      /** PF-84: every job title the AI was asked about, with the role and level our code kept; absent when none was asked. */
      titlesRead?: TitleRead[];
    } & Ranking)
  | { ok: false; error: SearchError };

class Stopped extends Error {
  constructor(readonly reason: SearchError) {
    super(reason.kind);
  }
}

const stop = (kind: SearchError["kind"], message: string) => new Stopped({ kind, message });
const stopFor = (error: ProviderError) => stop(error.kind, error.message);

export async function findLeads({ icp, size, ownKey, demoSet }: SearchInput, deps: SearchDeps): Promise<SearchResult> {
  const own = ownKey?.trim() || undefined;
  // A live search with the shared key asks for at most LIVE_SEARCH_MAX records and is refused above that; demo answers keep the size asked for.
  const wanted = Math.min(size, PDL_MAX_SIZE);
  let total: number | null = null;
  // Refused out loud rather than ignored: ignoring it could spend the shared key when the user meant their own. With data off nothing is sent at all.
  if (own && deps.switches.dataEnabled && !deps.switches.ownKeysEnabled) return { ok: false, error: { kind: "own_keys_off", message: APP_MESSAGES.own_keys_off } };

  async function liveSearch(): Promise<Lead[]> {
    const key = own ?? deps.ourKey?.trim();
    if (!key) throw stop("not_set_up", APP_MESSAGES.search_not_set_up);
    if (!looksLikeKey(key)) throw stopFor(failure("pdl", "auth", 0).error);
    if (!own && wanted > LIVE_SEARCH_MAX) throw stop("bad_request", APP_MESSAGES.search_too_many);
    const request = buildPdlSearchRequest(icp, key, { size: wanted }); // before the cap: a bad profile spends nothing

    // The monthly reserve: with the shared key, a search is not made when the last answer said fewer than PDL_RESERVE credits are left.
    if (!own && deps.monthly && pdlUsedUp(deps.monthly)) throw stop("out_of_credits", APP_MESSAGES.search_used_up);

    const taken = own ? null : await takeFromCap(deps.usage, "pdl", wanted, deps.caps, deps.now());
    if (taken && !taken.ok) throw stop("daily_cap", APP_MESSAGES.search_cap);

    let answer;
    const started = Date.now();
    const line = (ok: boolean, status: number | null, results: number | null) => deps.log?.(dataCall("/api/search", "peopledatalabs", { ok, status, results, ms: Date.now() - started }));
    try {
      answer = await deps.fetcher(request);
    } catch {
      line(false, null, null);
      // The units stay taken: the search may have reached the provider and been billed. The error itself is dropped (it could name the key).
      throw stopFor(failure("pdl", "unreachable", 0).error);
    }

    // What is left, from the headers of THIS answer (never from an extra request). A 402 means none is left.
    if (!own && deps.monthly) {
      const left = readPdlCreditsLeft(answer.headers) ?? (answer.status === 402 ? 0 : null);
      if (left !== null) deps.monthly.pdl = { left, at: deps.now() };
    }

    const result = parsePdlSearchResponse(answer.status, answer.body);
    // "Nobody matches" is an answer with no records, not a failed call.
    const noMatch = !result.ok && result.error.kind === "no_match";
    line(result.ok || noMatch, answer.status, result.ok ? result.recordsReturned : noMatch ? 0 : null);
    if (result.ok) await taken?.settleWith(result.recordsReturned);
    // PDL bills per record returned, so an error answer cost nothing. A 200 we cannot read may have cost something: keep it counted.
    else if (answer.status !== 200) await taken?.settleWith(0);
    if (!result.ok) {
      // With the shared key a 402 is the free allowance running out: say it in the same words as the reserve.
      if (!own && deps.monthly && result.error.kind === "out_of_credits") throw stop("out_of_credits", APP_MESSAGES.search_used_up);
      throw stopFor(result.error);
    }
    total = result.total;
    return result.leads;
  }

  try {
    const list = await loadLeads(deps.switches, own || deps.ownerAccess ? liveSearch : undefined, demoSet);
    const live = list.mode === "live";
    // A failed call is not a failed search: the titles then stay "no evidence", as before PF-84.
    const unread = live && deps.readTitles ? unreadTitles(list.leads) : [];
    const titles = unread.length ? await deps.readTitles?.(unread).catch((): TitlesResult => ({ ok: false, why: "failed" })) : undefined;
    const { ranked, excluded } = rankLeads(list.leads, icp, titles?.ok ? { titles: titles.readings } : {});
    return {
      ok: true,
      mode: list.mode,
      total,
      realLeadsLeft: live && !own ? (deps.monthly?.pdl?.left ?? null) : null,
      ranked: ranked.slice(0, wanted),
      excluded,
      ...(titles?.ok && titles.read.length ? { titlesRead: titles.read } : {}),
    };
  } catch (error) {
    if (error instanceof Stopped) return { ok: false, error: error.reason };
    throw error;
  }
}
