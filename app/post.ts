import { accessHeaders } from "@/lib/access/header";
import { UI } from "./wording";

// One way for the screens to ask our own server. The owner's code, when typed, travels in a header.

export type Problem = { kind: string; message: string };
export type Failed = { ok: false; error: Problem };

export async function post<Answer>(url: string, body: unknown, accessCode: string): Promise<Answer | Failed> {
  try {
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...accessHeaders(accessCode) }, body: JSON.stringify(body) });
    return await response.json();
  } catch {
    return { ok: false, error: { kind: "request", message: UI.requestFailed } };
  }
}
