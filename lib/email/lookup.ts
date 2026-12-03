import { normalizeDomain } from "../leads/normalize";
import type { Lead } from "../leads/types";
import type { EmailFinderInput } from "../providers/hunter";
import { APP_MESSAGES } from "../search/messages";

// Whether an email lookup can be offered for a lead, and with which names. Pure. A lookup costs a credit, so a doubtful name is
// not tried. The lead record is not changed.

export type Lookup =
  | { offered: true; pick: EmailFinderInput }
  | { offered: false; reason: "needs_two_names" | "needs_company_domain"; message: string };

// Letters, with hyphens or apostrophes inside. A comma, dot, digit or bracket means this is not a plain name.
const NAME_WORD = /^\p{L}[\p{L}\p{M}'’-]*$/u;
const FORMS_OF_ADDRESS = ["dr", "prof", "mr", "mrs", "ms", "herr", "frau"];

/** First and last name of an imported lead that has only a full name: only when that is exactly two plain words. */
function splitFullName(fullName: string): [string, string] | null {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length !== 2 || !parts.every((p) => NAME_WORD.test(p) && !FORMS_OF_ADDRESS.includes(p.toLowerCase()))) return null;
  return [parts[0], parts[1]];
}

function namesOf(lead: Lead): [string, string] | null {
  const { firstName, lastName, fullName } = lead.person;
  if (firstName && lastName) return [firstName, lastName];
  // Half a name is not completed, and a provider's record is taken as it comes.
  if (firstName || lastName || lead.source !== "csv") return null;
  return splitFullName(fullName);
}

export function emailLookupFor(lead: Lead): Lookup {
  const names = namesOf(lead);
  if (!names) return { offered: false, reason: "needs_two_names", message: APP_MESSAGES.lookup_needs_two_names };
  const domain = normalizeDomain(lead.company.domain);
  if (!domain) return { offered: false, reason: "needs_company_domain", message: APP_MESSAGES.lookup_needs_domain };
  return { offered: true, pick: { firstName: names[0], lastName: names[1], domain } };
}
