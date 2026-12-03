import { z } from "zod";
import { serverAllowance } from "@/lib/ai/allowance";
import { answer, readBody, refusal, serverContext } from "@/lib/api/http";
import { profileError } from "@/lib/icp/messages";
import { proposeIcp, serverProposeDeps } from "@/lib/icp/propose";
import { APP_MESSAGES } from "@/lib/search/messages";

// POST /api/profile: { description } → a proposed customer profile, checked by our code. Nothing is stored or logged.
// With AI_ENABLED off (the default) nothing is sent to any AI service. Our AI key needs the owner's access code and has a daily cap.

const bodySchema = z.strictObject({ description: z.string() });

export async function POST(request: Request) {
  const { access, deps } = serverContext(request);
  if (access === "wrong") return refusal({ kind: "access", message: APP_MESSAGES.wrong_access_code });

  const body = await readBody(request, bodySchema);
  if (!body) return refusal(profileError("bad_request"));

  const allowance = serverAllowance(access === "granted", deps.caps, deps.usage, deps.now);
  const result = await proposeIcp(body.description, serverProposeDeps(process.env, allowance));
  return result.ok ? answer(result) : refusal(result.error);
}
