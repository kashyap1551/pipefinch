import { z } from "zod";
import { answer, PDL_KEY_HEADER, readBody, refusal, serverContext } from "@/lib/api/http";
import { EXAMPLE_IDS } from "@/lib/demo/examples";
import { icpSchema } from "@/lib/icp/types";
import { PDL_MAX_SIZE } from "@/lib/providers/pdl";
import { PROVIDER_MESSAGES } from "@/lib/providers/messages";
import { APP_MESSAGES } from "@/lib/search/messages";
import { findLeads } from "@/lib/search/service";

// POST /api/search: { icp, size, demoSet? } → ranked leads. `demoSet` only picks which invented leads a demo answer ranks.
// The shared key is only used with the owner's access code; a user's own key comes in a header, is accepted only with OWN_KEYS_ENABLED, and is never kept.

const bodySchema = z.strictObject({ icp: icpSchema, size: z.number().int().min(1).max(PDL_MAX_SIZE).default(10), demoSet: z.enum(EXAMPLE_IDS).optional() });

export async function POST(request: Request) {
  const { access, deps } = serverContext(request);
  if (access === "wrong") return refusal({ kind: "access", message: APP_MESSAGES.wrong_access_code });

  const body = await readBody(request, bodySchema);
  if (!body) return refusal({ kind: "bad_request", message: APP_MESSAGES.search_bad_request });

  try {
    const result = await findLeads(
      { ...body, ownKey: request.headers.get(PDL_KEY_HEADER) ?? undefined },
      { ...deps, ownerAccess: access === "granted", ourKey: process.env.PDL_API_KEY },
    );
    return result.ok ? answer(result) : refusal(result.error);
  } catch {
    // Swallowed on purpose: an unexpected error printed by the server could carry a key.
    return refusal({ kind: "unknown", message: PROVIDER_MESSAGES.pdl.unknown });
  }
}
