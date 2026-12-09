import type { SizeBand } from "./vocab";

export const NOT_STATED = "Not stated"; // DRAFT wording, see docs/WORDING.md

/** A value of our lists as shown: as the list writes it, with a space for an underscore. */
export const plainName = (value: string) => value.replaceAll("_", " ");

/**
 * An industry of our list as people write it (PF-68): a capital, and a slash read as "and", as in "Transportation, trucking and railroad".
 * The lists keep the provider's value, which the search and the ranking use; only what a screen shows goes through here.
 */
export function industryName(value: string): string {
  const parts = value.split("/").map((part) => part.trim()).filter(Boolean);
  const text = parts.length > 2 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts.join(" and ");
  return text.replace(/^\p{L}/u, (letter) => letter.toUpperCase());
}

/** A lead's industry as shown, or "Not stated". */
export const industryShown = (industry: string | null): string => (industry ? industryName(industry) : NOT_STATED);

/** Written small inside a country's name, as in "Isle of Man" and "Trinidad and Tobago"; the first word always has its capital. */
const SMALL_IN_COUNTRIES = new Set(["and", "of", "the"]);

/** The few names a rule cannot write: an apostrophe, dots, a bracket, a "Mc". */
const COUNTRY_EXCEPTIONS: Record<string, string> = {
  "côte d'ivoire": "Côte d'Ivoire",
  "u.s. virgin islands": "U.S. Virgin Islands",
  "cocos (keeling) islands": "Cocos (Keeling) Islands",
  "heard island and mcdonald islands": "Heard Island and McDonald Islands",
};

/** A country of our list as it is written: each word has a capital, except "and", "of" and "the" inside the name. */
export function countryName(country: string | null): string {
  if (!country) return NOT_STATED;
  const exception = COUNTRY_EXCEPTIONS[country];
  if (exception) return exception;
  return country.replace(/[^\s-]+/gu, (word, at: number) => (at > 0 && SMALL_IN_COUNTRIES.has(word) ? word : word.replace(/^\p{L}/u, (letter) => letter.toUpperCase())));
}

/** A fact of a draft as shown beside its field name: a country or a city in the way it is written, anything else as it is. */
export function factShown(fieldPath: string, value: string): string {
  if (fieldPath === "company.hqCountry") return countryName(value);
  if (fieldPath === "company.hqCity") return cityName(value);
  return value;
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
