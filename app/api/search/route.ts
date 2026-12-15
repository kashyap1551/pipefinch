import { z } from "zod";
import { accessRefusal, answer, PDL_KEY_HEADER, readBody, refusal, serverContext } from "@/lib/api/http";
import { EXAMPLE_IDS } from "@/lib/demo/examples";
import { icpSchema } from "@/lib/icp/types";
import { logRouteError } from "@/lib/log/routeError";
import { PDL_MAX_SIZE } from "@/lib/providers/pdl";
import { PROVIDER_MESSAGES } from "@/lib/providers/messages";
import { APP_MESSAGES } from "@/lib/search/messages";
import { findLeads } from "@/lib/search/service";
import { serverAllowance } from "@/lib/ai/allowance";
import { readTitlesWithAi, serverTitleDeps } from "@/lib/ranking/titleService";

// POST /api/search: { icp, size, demoSet? } → ranked leads. `demoSet` only picks which invented leads a demo answer ranks.
// The shared key is only used with the owner's access code; a user's own key comes in a header, is accepted only with OWN_KEYS_ENABLED, and is never kept.

const bodySchema = z.strictObject({ icp: icpSchema, size: z.number().int().min(1).max(PDL_MAX_SIZE).default(10), demoSet: z.enum(EXAMPLE_IDS).optional() });

export async function POST(request: Request) {
  const { access, deps } = serverContext(request);
  const denied = accessRefusal(access);
  if (denied) return denied;

  const body = await readBody(request, bodySchema);
  if (!body) return refusal({ kind: "bad_request", message: APP_MESSAGES.search_bad_request });

  try {
    // PF-84: job titles the word list cannot read go to the AI, in one call, only with the owner's access code and only for a live search.
    const titleDeps = serverTitleDeps(process.env, serverAllowance(access === "granted", deps.caps, deps.usage, deps.now));
    const result = await findLeads(
      { ...body, ownKey: request.headers.get(PDL_KEY_HEADER) ?? undefined },
      { ...deps, ownerAccess: access === "granted", ourKey: process.env.PDL_API_KEY, readTitles: (titles) => readTitlesWithAi(titles, titleDeps) },
    );
    return result.ok ? answer(result) : refusal(result.error);
  } catch (error) {
    // The error's own words are dropped: printed by the server, they could carry a key.
    logRouteError("/api/search", error);
    return refusal({ kind: "unknown", message: PROVIDER_MESSAGES.pdl.unknown });
  }
}
