import { z } from "zod";
import { serverAllowance } from "@/lib/ai/allowance";
import { accessRefusal, answer, readBody, refusal, serverContext } from "@/lib/api/http";
import { DESCRIPTION_MAX } from "@/lib/icp/proposal";
import { leadSchema } from "@/lib/leads/types";
import { logRouteError } from "@/lib/log/routeError";
import { researchError } from "@/lib/research/messages";
import { researchCompany, serverResearchDeps } from "@/lib/research/service";

// POST /api/research: { lead, sellerDescription } → reasons to call and a call prep brief, from the company's own website.
// Needs the owner's access code, live data and AI switched on; each AI call counts toward the daily cap. NOTHING IS SENT to the
// lead or the company: their public pages are read. Nothing of the request is stored or logged.

/** Reading the pages (20 s at most) and two answers of up to a minute each. */
export const maxDuration = 180;

const MAX_LEAD_CHARACTERS = 4000;

const bodySchema = z.strictObject({
  lead: leadSchema.refine((lead) => JSON.stringify(lead).length <= MAX_LEAD_CHARACTERS),
  sellerDescription: z.string().max(DESCRIPTION_MAX),
});

export async function POST(request: Request) {
  const { access, deps } = serverContext(request);
  const denied = accessRefusal(access);
  if (denied) return denied;

  const body = await readBody(request, bodySchema);
  if (!body) return refusal(researchError("bad_request"));

  try {
    const allowance = serverAllowance(access === "granted", deps.caps, deps.usage, deps.now);
    const result = await researchCompany(body, serverResearchDeps(process.env, allowance));
    return result.ok ? answer(result) : refusal(result.error);
  } catch (error) {
    // The error's own words are dropped: printed by the server, they could carry a name.
    logRouteError("/api/research", error);
    return refusal(researchError("unknown"));
  }
}
