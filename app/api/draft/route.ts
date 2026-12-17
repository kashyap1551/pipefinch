import { z } from "zod";
import { serverAllowance } from "@/lib/ai/allowance";
import { accessRefusal, answer, readBody, refusal, serverContext } from "@/lib/api/http";
import { draftEmail, serverDraftDeps } from "@/lib/email/draft";
import { draftError } from "@/lib/email/draftMessages";
import { draftReasonSchema, LANGUAGES } from "@/lib/email/draftTypes";
import { DESCRIPTION_MAX } from "@/lib/icp/proposal";
import { icpSchema } from "@/lib/icp/types";
import { leadSchema } from "@/lib/leads/types";
import { logRouteError } from "@/lib/log/routeError";

// POST /api/draft: { lead, icp, sellerDescription, language } → a first email to read, copy and send yourself. NOTHING IS SENT.
// With AI off, or without the owner's access code, it is a template made by code. With AI, our key has the daily cap.
// Nothing of the request is stored or logged: it holds a person's name.

/** No record of a person needs more than this; what is sent to the AI is paid for by length. */
const MAX_LEAD_CHARACTERS = 4000;

const bodySchema = z.strictObject({
  lead: leadSchema.refine((lead) => JSON.stringify(lead).length <= MAX_LEAD_CHARACTERS),
  icp: icpSchema,
  sellerDescription: z.string().max(DESCRIPTION_MAX),
  language: z.enum(LANGUAGES),
  /** PF-97: the first reason the research found, in the company's own words. */
  reason: draftReasonSchema.optional(),
});

export async function POST(request: Request) {
  const { access, deps } = serverContext(request);
  const denied = accessRefusal(access);
  if (denied) return denied;

  const body = await readBody(request, bodySchema);
  if (!body) return refusal(draftError("bad_request"));

  try {
    const allowance = serverAllowance(access === "granted", deps.caps, deps.usage, deps.now);
    const result = await draftEmail(body, serverDraftDeps(process.env, allowance));
    return result.ok ? answer(result) : refusal(result.error);
  } catch (error) {
    // The error's own words are dropped: printed by the server, they could carry a name.
    logRouteError("/api/draft", error);
    return refusal(draftError("unknown"));
  }
}
