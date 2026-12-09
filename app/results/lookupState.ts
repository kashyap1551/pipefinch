import { emailLookupFor } from "@/lib/email/lookup";
import type { Lead, LeadEmail } from "@/lib/leads/types";

// What "Find email" has done for one lead in the panel. Pure; safe to load in the browser.

export type LookupState = {
  busy: boolean;
  email?: LeadEmail;
  message?: string;
  /** The lookup is done and there is no address: pressing again would change nothing (PF-60). */
  none?: boolean;
  invented?: boolean;
};

type Answer = { ok: true; email: LeadEmail } | { ok: false; error: { kind: string; message: string } };

export function lookupAfter(answer: Answer): LookupState {
  if (answer.ok) return { busy: false, email: answer.email };
  return { busy: false, message: answer.error.message, none: answer.error.kind === "no_match" };
}

/** Whether the panel offers the button: not for an address in the record, one that was found, or one that does not exist. */
export function offersLookup(lead: Lead, { email, none }: LookupState): boolean {
  return !lead.email && !email && !none && emailLookupFor(lead).offered;
}
