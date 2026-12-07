import { countryName, sizeName } from "../leads/display";
import { COUNTRY_ALIASES } from "../leads/vocabMap";
import { DRAFT_REASONS } from "./draftMessages";
import type { Draft, DraftInput } from "./draftTypes";
import { GERMAN_INDUSTRY_WORDS, OFFER_AUDIENCE_PATTERNS, OFFER_INDUSTRY_FORMS, OFFER_OWN_PLACE } from "./draftWords";

// PF-43 (rule 19 of the instructions): the OFFER part of a draft may not tell the person whom the seller sells to. The draft is
// built from five parts (PF-39), each one paragraph, so the offer is the third paragraph. The reason part may rightly name the
// lead's own industry; it is not looked at here. Pure.

/** Lowercase words with one space around each, so that a phrase only matches whole words. */
const words = (text: string) => ` ${text.normalize("NFC").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(" ")} `;

/** Is the phrase there, as whole words (a plural "s" more or less allowed)? */
function holds(said: string, phrase: string): boolean {
  const wanted = words(phrase).trim();
  return wanted !== "" && (said.includes(` ${wanted} `) || said.includes(` ${wanted}s `) || (wanted.endsWith("s") && said.includes(` ${wanted.slice(0, -1)} `)));
}

/** The offer part of a draft built from five parts, or null where the body is not of that shape. */
export function offerOf(body: string): string | null {
  const parts = body.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  return parts.length >= 5 ? parts[2] : null;
}

/** The ways the profile's industries are written: the label as shown, its plain forms, and the German words that mean it. */
function industryNames({ icp }: DraftInput): string[] {
  return icp.industries.flatMap((industry) => [
    industry,
    ...(OFFER_INDUSTRY_FORMS[industry] ?? []),
    ...Object.entries(GERMAN_INDUSTRY_WORDS).flatMap(([word, meant]) => ((meant as readonly string[]).includes(industry) ? [word] : [])),
  ]);
}

/** The ways the profile's countries are written. The short ones ("us", "uk") are everyday words and are left out. */
function countryNames({ icp }: DraftInput): string[] {
  return icp.hqCountries.flatMap((country) => [countryName(country), ...Object.entries(COUNTRY_ALIASES).flatMap(([alias, value]) => (value === country && alias.length > 3 ? [alias] : []))]);
}

/** Every reason against the offer part of a draft; none where it names no audience (or the draft has no offer part to read). */
export function offerReasons(draft: Draft, input: DraftInput): string[] {
  const offer = offerOf(draft.body);
  if (!offer) return [];
  const text = offer.replace(/\p{Zs}/gu, " ").replace(/[‐-‒]/g, "-");
  const industries = industryNames(input);
  const countries = countryNames(input);
  const sizes = input.icp.sizeBands.map((band) => sizeName(band));
  const found = text.split(/(?<=[.!?])\s+/).flatMap((sentence) => {
    const said = words(sentence);
    const own = OFFER_OWN_PLACE.test(sentence); // "based in Gothenburg, Sweden" says where the seller is, not whom it sells to
    return [
      ...industries.filter((name) => holds(said, name)),
      ...(own ? [] : countries.filter((name) => holds(said, name))),
      ...sizes.filter((name) => holds(said, name)),
      ...OFFER_AUDIENCE_PATTERNS.flatMap((pattern) => [...sentence.matchAll(pattern)].map(([match]) => match.trim())),
    ];
  });
  return [...new Set(found)].map((phrase) => `${DRAFT_REASONS.targeting}: “${phrase}”.`);
}
