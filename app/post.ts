import { accessHeaders } from "@/lib/access/header";
import { UI } from "./wording";

// One way for the screens to ask our own server. The owner's code, when typed, travels in a header.

export type Problem = { kind: string; message: string };
export type Failed = { ok: false; error: Problem };

/** Every answer of ours says `ok`, and a refusal says why. Anything else is not our server speaking (PF-106). */
function ours(answer: unknown): boolean {
  if (typeof answer !== "object" || answer === null) return false;
  const { ok, error } = answer as { ok?: unknown; error?: { message?: unknown } };
  return ok === true || (ok === false && typeof error?.message === "string");
}

export async function post<Answer>(url: string, body: unknown, accessCode: string): Promise<Answer | Failed> {
  const failed: Failed = { ok: false, error: { kind: "request", message: UI.requestFailed } };
  try {
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...accessHeaders(accessCode) }, body: JSON.stringify(body) });
    const answer: unknown = await response.json();
    return ours(answer) ? (answer as Answer) : failed;
  } catch {
    return failed;
  }
}
