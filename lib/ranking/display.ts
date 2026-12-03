import { countryName, NOT_STATED, sizeName } from "../leads/display";
import type { LeadFieldPath, LeadFieldValue } from "../leads/types";
import type { SizeBand } from "../leads/vocab";

/** A record's value as shown next to its field name: recognisably what the record says, so it can be checked. */
export function shownValue(fieldPath: LeadFieldPath, value: LeadFieldValue): string {
  if (value === null || value.length === 0) return NOT_STATED;
  if (Array.isArray(value)) return value.join(", ");
  if (fieldPath === "company.sizeRange") return sizeName(value as SizeBand);
  if (fieldPath === "company.hqCountry") return countryName(value);
  return value;
}
