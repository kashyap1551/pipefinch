import { z } from "zod";
import { answer, readBody, refusal } from "@/lib/api/http";
import { profileError } from "@/lib/icp/messages";
import { proposeIcp } from "@/lib/icp/propose";

// POST /api/profile: { description } → a proposed customer profile, checked by our code. Nothing is stored or logged.
// With AI_ENABLED off (the default) nothing is sent to any AI service.

const bodySchema = z.strictObject({ description: z.string() });

export async function POST(request: Request) {
  const body = await readBody(request, bodySchema);
  if (!body) return refusal(profileError("bad_request"));

  const result = await proposeIcp(body.description);
  return result.ok ? answer(result) : refusal(result.error);
}
