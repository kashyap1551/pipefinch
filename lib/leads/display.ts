import type { SizeBand } from "./vocab";

export const NOT_STATED = "Not stated"; // DRAFT wording, see docs/WORDING.md

/** A value of our lists as shown: as the list writes it, with a space for an underscore. */
export const plainName = (value: string) => value.replaceAll("_", " ");

export function countryName(country: string | null): string {
  if (!country) return NOT_STATED;
  return country.replace(/(^|[\s-])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());
}

/** Small inside a city name, with a capital only where the name starts with one. */
const SMALL_IN_CITIES = new Set(["am", "an", "der", "die", "das", "im", "ob", "on", "upon", "de", "del", "la", "le", "di", "von", "van"]);

/**
 * A city for a downloaded file. Providers may give it in small letters and the record keeps it so: here each word gets a capital,
 * also after "-", "(" or "/". A city the record already writes with a capital anywhere is left exactly as it is.
 */
export function cityName(city: string): string {
  if (/[\p{Lu}\p{Lt}]/u.test(city)) return city;
  return city.replace(/[^\s(/-]+/g, (word: string, at: number) => (at > 0 && SMALL_IN_CITIES.has(word) ? word : word.replace(/^\p{L}/u, (letter) => letter.toUpperCase())));
}

export function sizeName(size: SizeBand | null): string {
  if (!size) return NOT_STATED;
  return `${size.replace(/\d+/g, (n) => Number(n).toLocaleString("en-US")).replace("-", "–")} people`;
}
