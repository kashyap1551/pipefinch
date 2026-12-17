import { INDUSTRIES, type Industry } from "../leads/vocab";

// Product rule (docs/DECISIONS.md, PF-6b): code adds the industries the customer's own words name. A name on our list counts when
// it stands word for word in the quote, whatever the capitals, as it is or with a plain plural "s". No synonyms and no other forms.
// The rule reads words, not meaning. Pure; safe to load in the browser.

/** A hyphen joins words: "non-banking" does not name "banking". */
const BEFORE = "(?<![\\p{L}\\p{N}][-‐‑]?)";
const AFTER = "s?(?![\\p{L}\\p{N}]|[-‐‑][\\p{L}\\p{N}])";

const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Longest first, so that "investment banking" is not read as "banking" too. */
const PATTERNS = [...INDUSTRIES].sort((a, b) => b.length - a.length).map((industry) => ({ industry, pattern: new RegExp(BEFORE + literal(industry) + AFTER, "gu") }));

function inOne(piece: string): Industry[] {
  let text = piece.replace(/\s+/g, " ").toLowerCase();
  const found: { industry: Industry; at: number }[] = [];
  for (const { industry, pattern } of PATTERNS) {
    // What has been read as one name is blanked, keeping the places of the rest.
    text = text.replace(pattern, (match: string, at: number) => {
      found.push({ industry, at });
      return " ".repeat(match.length);
    });
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.industry);
}

/** The industries named in the pieces of a quote, each once, in the order they stand. A name never runs from one piece into the next. */
export const namedIndustries = (pieces: readonly string[]): Industry[] => [...new Set(pieces.flatMap(inOne))];

// PF-100b: the model may leave industries empty although the description names them ("US restaurant groups ... regional food
// distributors" gave "not enough information"). For that case only, our code reads the whole description for the same names, and for a
// few plain spellings of them, each of which names ONE industry. Still words, not meaning: no other forms and no guessing.
const PHRASES: { industry: Industry; pattern: string }[] = [
  { industry: "restaurants", pattern: "restaurant" },
  { industry: "food & beverages", pattern: "food\\s+distribut(?:ors?|ion)" },
  { industry: "food & beverages", pattern: "food\\s+and\\s+beverages?" },
  { industry: "wholesale", pattern: "wholesalers?" },
];
const PHRASE_PATTERNS = PHRASES.map(({ industry, pattern }) => ({ industry, pattern: new RegExp(BEFORE + pattern + "(?![\\p{L}\\p{N}]|[-‐‑][\\p{L}\\p{N}])", "giu") }));
const NAME_PATTERNS = PATTERNS.map(({ industry, pattern }) => ({ industry, pattern: new RegExp(pattern.source, "giu") }));

export type OwnIndustries = { industries: Industry[]; /** One exact piece of the description, or several pieces each in quotation marks. */ evidence: string; pieces: string[] };

/** The industries named anywhere in the description, in the order they stand, with the exact words each rests on. Null when none is named. */
export function namedIndustriesIn(description: string): OwnIndustries | null {
  let text = description;
  const found: { industry: Industry; at: number; words: string }[] = [];
  for (const { industry, pattern } of [...NAME_PATTERNS, ...PHRASE_PATTERNS]) {
    // What has been read as one name is blanked, keeping the places of the rest.
    text = text.replace(pattern, (match: string, ...rest: unknown[]) => {
      const at = rest.find((part): part is number => typeof part === "number") ?? 0;
      found.push({ industry, at, words: description.slice(at, at + match.length) });
      return " ".repeat(match.length);
    });
  }
  const first = new Map<Industry, { at: number; words: string }>();
  for (const f of found.sort((a, b) => a.at - b.at)) if (!first.has(f.industry)) first.set(f.industry, f);
  if (first.size === 0) return null;
  const pieces = [...first.values()].map((f) => f.words);
  return { industries: [...first.keys()], evidence: pieces.length === 1 ? pieces[0] : pieces.map((piece) => `“${piece}”`).join(" and "), pieces };
}
