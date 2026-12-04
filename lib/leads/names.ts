import type { Lead } from "./types";

// Names for a download. A CRM wants a first and a last name; some records state only a full name. Pure; the record is not changed.
//
// The rule (PF-7N) is blunt on purpose: the first word is the first name, everything after it is the last name. So "Ludwig van
// Beispiel" gives "Ludwig" and "van Beispiel", and one word gives only a first name. It is wrong for a double first name or a title
// in front, which is why a download marks every row where the rule was used.
//
// Not the rule for an email lookup, which costs a credit and so takes only two plain words (lib/email/lookup.ts).

/** What the download's "name split" column says on a row where the rule was used. Import reads it back. */
export const NAME_SPLIT_NOTE = "from full name";

export type Names = { firstName: string | null; lastName: string | null; split: boolean };

export function splitFullName(fullName: string): { firstName: string | null; lastName: string | null } {
  const [first, ...rest] = fullName.trim().split(/\s+/);
  return { firstName: first || null, lastName: rest.join(" ") || null };
}

/** A record that states either name keeps what it states: half a name is not completed. */
export function namesForExport({ firstName, lastName, fullName }: Lead["person"]): Names {
  if (firstName || lastName) return { firstName, lastName, split: false };
  const parts = splitFullName(fullName);
  return { ...parts, split: parts.firstName !== null };
}
