import { z } from "zod";
import { serverAllowance } from "@/lib/ai/allowance";
import { accessRefusal, answer, readBody, refusal, serverContext } from "@/lib/api/http";
import { profileError } from "@/lib/icp/messages";
import { proposeIcp, serverProposeDeps } from "@/lib/icp/propose";
import { logRouteError } from "@/lib/log/routeError";

// POST /api/profile: { description } → a proposed customer profile, checked by our code. Nothing of the request is stored or logged.
// With AI_ENABLED off (the default) nothing is sent to any AI service. Our AI key needs the owner's access code and has a daily cap.

// PF-83: `website` is the user's own, optional; with it, up to 3 of its pages are read (as far as its robots rules allow) when data is on.
const bodySchema = z.strictObject({ description: z.string(), website: z.string().max(200).optional() });

export async function POST(request: Request) {
  const { access, deps } = serverContext(request);
  const denied = accessRefusal(access);
  if (denied) return denied;

  const body = await readBody(request, bodySchema);
  if (!body) return refusal(profileError("bad_request"));

  try {
    const allowance = serverAllowance(access === "granted", deps.caps, deps.usage, deps.now);
    const result = await proposeIcp(body.description, serverProposeDeps(process.env, allowance), body.website);
    return result.ok ? answer(result) : refusal(result.error);
  } catch (error) {
    // The error's own words are dropped: printed by the server, they could repeat the description.
    logRouteError("/api/profile", error);
    return refusal(profileError("unknown"));
  }
}
