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
