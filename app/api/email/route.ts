import { z } from "zod";
import { answer, HUNTER_KEY_HEADER, readBody, refusal, serverContext } from "@/lib/api/http";
import { unlockEmail } from "@/lib/email/unlock";
import { PROVIDER_MESSAGES } from "@/lib/providers/messages";
import { APP_MESSAGES } from "@/lib/search/messages";

// POST /api/email: { picked: true, lead: { firstName, lastName, domain } } → that one person's work email.
// One person per request, and only when the request says the user picked them.

const text = z.string().trim().min(1).max(100);
const bodySchema = z.strictObject({
  picked: z.literal(true),
  lead: z.strictObject({ firstName: text, lastName: text, domain: z.string().trim().min(1).max(253) }),
});

export async function POST(request: Request) {
  const { access, deps } = serverContext(request);
  if (access === "wrong") return refusal({ kind: "access", message: APP_MESSAGES.wrong_access_code });

  const body = await readBody(request, bodySchema);
  if (!body) return refusal({ kind: "bad_request", message: APP_MESSAGES.email_bad_request });

  try {
    const result = await unlockEmail(
      { pick: body.lead, ownKey: request.headers.get(HUNTER_KEY_HEADER) ?? undefined },
      { ...deps, ownerAccess: access === "granted", ourKey: process.env.HUNTER_API_KEY },
    );
    return result.ok ? answer(result) : refusal(result.error);
  } catch {
    // Swallowed on purpose: an unexpected error printed by the server could carry a key or a name.
    return refusal({ kind: "unknown", message: PROVIDER_MESSAGES.hunter.unknown });
  }
}
