import { z } from "zod";
import { serverAllowance } from "@/lib/ai/allowance";
import { answer, readBody, refusal, serverContext } from "@/lib/api/http";
import { draftEmail, serverDraftDeps } from "@/lib/email/draft";
import { draftError } from "@/lib/email/draftMessages";
import { LANGUAGES } from "@/lib/email/draftTypes";
import { DESCRIPTION_MAX } from "@/lib/icp/proposal";
import { icpSchema } from "@/lib/icp/types";
import { leadSchema } from "@/lib/leads/types";
import { APP_MESSAGES } from "@/lib/search/messages";

// POST /api/draft: { lead, icp, sellerDescription, language } → a first email to read, copy and send yourself. NOTHING IS SENT.
// With AI off, or without the owner's access code, it is a template made by code. With AI, our key has the daily cap.
// Nothing is stored or logged: the request holds a person's name.

/** No record of a person needs more than this; what is sent to the AI is paid for by length. */
const MAX_LEAD_CHARACTERS = 4000;

const bodySchema = z.strictObject({
  lead: leadSchema.refine((lead) => JSON.stringify(lead).length <= MAX_LEAD_CHARACTERS),
  icp: icpSchema,
  sellerDescription: z.string().max(DESCRIPTION_MAX),
  language: z.enum(LANGUAGES),
});

export async function POST(request: Request) {
  const { access, deps } = serverContext(request);
  if (access === "wrong") return refusal({ kind: "access", message: APP_MESSAGES.wrong_access_code });

  const body = await readBody(request, bodySchema);
  if (!body) return refusal(draftError("bad_request"));

  try {
    const allowance = serverAllowance(access === "granted", deps.caps, deps.usage, deps.now);
    const result = await draftEmail(body, serverDraftDeps(process.env, allowance));
    return result.ok ? answer(result) : refusal(result.error);
  } catch {
    // Swallowed on purpose: an unexpected error printed by the server could carry a name.
    return refusal(draftError("unknown"));
  }
}
