import { emailLookupFor } from "../email/lookup";
import type { Lead, LeadEmail } from "../leads/types";

// INVENTED RESULTS. What "Find email" shows for a demo lead: made here, from the invented record, with nothing sent anywhere.
// The same lead always gets the same outcome. A lead that is not a demo lead never gets a made-up address.

export type DemoEmail = { found: true; email: LeadEmail } | { found: false };

const part = (name: string) =>
  name.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z]+/g, "-");

const OUTCOMES = ["verified", "guessed", null, "verified"] as const;

export function demoEmail(lead: Lead): DemoEmail | null {
  const lookup = emailLookupFor(lead);
  if (lead.source !== "demo" || !lookup.offered) return null;
  const { firstName, lastName, domain } = lookup.pick;
  const sum = [...lead.person.fullName].reduce((total, char) => total + char.codePointAt(0)!, 0);
  const status = OUTCOMES[sum % OUTCOMES.length];
  return status ? { found: true, email: { address: `${part(firstName)}.${part(lastName)}@${domain}`, status, source: "demo" } } : { found: false };
}
