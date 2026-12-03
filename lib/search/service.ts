import type { Switches } from "../config/switches";
import type { ExampleId } from "../demo/examples";
import type { Icp } from "../icp/types";
import { loadLeads } from "../leads/source";
import type { Lead } from "../leads/types";
import type { Caps, UsageStore } from "../limits/caps";
import { takeFromCap } from "../limits/spend";
import { looksLikeKey } from "../net/keys";
import type { Fetcher } from "../net/send";
import { failure, type ProviderError } from "../providers/errors";
import { buildPdlSearchRequest, parsePdlSearchResponse, PDL_MAX_SIZE } from "../providers/pdl";
import { rankLeads, type Ranking } from "../ranking/rank";
import { APP_MESSAGES } from "./messages";

// The one way to get a ranked list of leads. No environment and no network of its own: everything is handed in.
// A key passes through into the request and nowhere else: it is not stored, returned or logged.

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
  fetcher: Fetcher;
  now: () => Date;
};

export type SearchError = { kind: ProviderError["kind"] | "daily_cap" | "not_set_up" | "own_keys_off"; message: string };

export type SearchResult =
  | ({
      ok: true;
      mode: "demo" | "live";
      /** How many people the lead database says match; null for demo leads. */
      total: number | null;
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
  const wanted = Math.min(size, PDL_MAX_SIZE);
  const own = ownKey?.trim() || undefined;
  let total: number | null = null;
  // Refused out loud rather than ignored: ignoring it could spend the shared key when the user meant their own. With data off nothing is sent at all.
  if (own && deps.switches.dataEnabled && !deps.switches.ownKeysEnabled) return { ok: false, error: { kind: "own_keys_off", message: APP_MESSAGES.own_keys_off } };

  async function liveSearch(): Promise<Lead[]> {
    const key = own ?? deps.ourKey?.trim();
    if (!key) throw stop("not_set_up", APP_MESSAGES.search_not_set_up);
    if (!looksLikeKey(key)) throw stopFor(failure("pdl", "auth", 0).error);
    const request = buildPdlSearchRequest(icp, key, { size: wanted }); // before the cap: a bad profile spends nothing

    const taken = own ? null : await takeFromCap(deps.usage, "pdl", wanted, deps.caps, deps.now());
    if (taken && !taken.ok) throw stop("daily_cap", APP_MESSAGES.search_cap);

    let answer;
    try {
      answer = await deps.fetcher(request);
    } catch {
      // The units stay taken: the search may have reached the provider and been billed. The error itself is dropped (it could name the key).
      throw stopFor(failure("pdl", "unreachable", 0).error);
    }

    const result = parsePdlSearchResponse(answer.status, answer.body);
    if (result.ok) await taken?.settleWith(result.recordsReturned);
    // PDL bills per record returned, so an error answer cost nothing. A 200 we cannot read may have cost something: keep it counted.
    else if (answer.status !== 200) await taken?.settleWith(0);
    if (!result.ok) throw stopFor(result.error);
    total = result.total;
    return result.leads;
  }

  try {
    const list = await loadLeads(deps.switches, own || deps.ownerAccess ? liveSearch : undefined, demoSet);
    const { ranked, excluded } = rankLeads(list.leads, icp);
    return { ok: true, mode: list.mode, total, ranked: ranked.slice(0, wanted), excluded };
  } catch (error) {
    if (error instanceof Stopped) return { ok: false, error: error.reason };
    throw error;
  }
}
