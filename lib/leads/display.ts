import type { SizeBand } from "./vocab";

export const NOT_STATED = "Not stated"; // DRAFT wording, see docs/WORDING.md

/** A value of our lists as shown: as the list writes it, with a space for an underscore. */
export const plainName = (value: string) => value.replaceAll("_", " ");

export function countryName(country: string | null): string {
  if (!country) return NOT_STATED;
  return country.replace(/(^|[\s-])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());
}

export function sizeName(size: SizeBand | null): string {
  if (!size) return NOT_STATED;
  return `${size.replace(/\d+/g, (n) => Number(n).toLocaleString("en-US")).replace("-", "–")} people`;
}
