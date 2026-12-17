import { z } from "zod";
import { COUNTRIES, JOB_LEVELS, JOB_ROLES, SIZE_BANDS, type Country, type Industry, type SizeBand } from "../leads/vocab";
import { mapCountry, mapIndustry } from "../leads/vocabMap";
import { findQuote } from "../research/quote";
import type { Page } from "../research/site";
import { PROFILE_NOTES } from "./messages";
import { namedBuyers } from "./ownBuyers";
import { namedIndustries, namedIndustriesIn } from "./ownWords";
import { allowsNoRole, ANY_INDUSTRY, MAX_BUYERS, MAX_EXCLUSIONS, MAX_INDUSTRIES, type Buyer } from "./types";

// A profile as PROPOSED by the AI, before the user confirms it: the shape the model must answer in, and the checks our code runs
// on that answer. The model is never trusted. Pure; safe to load in the browser.

export const DESCRIPTION_MIN = 20;
export const DESCRIPTION_MAX = 2000;
/** The approved instruction text asks for at most three industries. Our code (lib/icp/ownWords.ts) and the user may go on to add more (MAX_INDUSTRIES). */
export const MAX_PROPOSED_INDUSTRIES = 3;
export const NOT_ENOUGH = "not enough information";
const MAX_NOTES = 1000;
/** How much of the values we could not place is repeated in the notes. */
const MAX_DROPPED = 10;
const MAX_DROPPED_TEXT = 60;
/** "No value" in the model's answer. Its format holds no null and no union: Groq refused a real answer over one (docs/DECISIONS.md, PF-5b). */
export const NO_VALUE = "none";

// The model's answer format. Groq's strict mode wants every property required and no others. Only the SHORT lists travel in it as
// allowed values; industries and countries are plain text there and are mapped onto our lists by our code (lib/leads/vocabMap.ts).
// Caps and duplicates are not in the schema (the documentation does not say which limits strict mode accepts): checkProposal enforces them.
const quoted = <T extends z.ZodType>(value: T) => z.strictObject({ values: z.array(value), evidence: z.string() });

export const modelAnswerSchema = z.strictObject({
  industries: quoted(z.string()),
  // Spelled as in the instruction text.
  industries_note: z.enum([ANY_INDUSTRY, NO_VALUE]),
  sizeBands: quoted(z.enum(SIZE_BANDS)),
  hqCountries: quoted(z.string()),
  buyers: quoted(z.strictObject({ role: z.enum([...JOB_ROLES, NO_VALUE]), levels: z.array(z.enum(JOB_LEVELS)) })),
  exclusions: quoted(z.string()),
  notes: z.string(),
});

export const PROPOSAL_FIELDS = ["industries", "sizeBands", "hqCountries", "buyers", "exclusions"] as const;
export type ProposalField = (typeof PROPOSAL_FIELDS)[number];

/** The values of one field, and the words of the description they rest on (or NOT_ENOUGH, then without values). */
export type Quoted<T> = {
  values: T[];
  evidence: string;
  /** PF-83: the address of the page of the user's own website the quote stands on. Absent when the quote is the description's. */
  from?: string;
};

export type Proposal = {
  industries: Quoted<Industry>;
  industriesNote?: typeof ANY_INDUSTRY;
  sizeBands: Quoted<SizeBand>;
  hqCountries: Quoted<Country>;
  buyers: Quoted<Buyer>;
  /** Industries the seller never sells to. */
  exclusions: Quoted<Industry>;
  notes: string;
};

export type Checked = {
  proposal: Proposal;
  /** Fields where the model proposed something without a quote from the description. They were emptied. */
  unsupported: ProposalField[];
  /** For those fields, what the model gave as its quote: so a failed run can be understood. Absent when nothing was emptied. */
  refused?: { field: ProposalField; quote: string }[];
};

const MAX_REFUSED = 200;

const flat = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();

/** What a model may put around a quote: quotation marks at either end, and punctuation after it. Neither is a word. */
const BEFORE_QUOTE = /^[\s"'“”„‘’‚«»]+/;
const AFTER_QUOTE = /[\s"'“”„‘’‚«».,;:!?…]+$/;

function isPiece(evidence: string, description: string): boolean {
  const quote = flat(evidence);
  // A quote holds at least one letter or number: a full stop alone is a piece of every description.
  return /[\p{L}\p{N}]/u.test(quote) && quote !== NOT_ENOUGH && flat(description).includes(quote);
}

/** One piece of text as an exact piece of the description: as given, or without what stands around it. Null when its words are not there. */
function asPiece(text: string, description: string): string | null {
  if (isPiece(text, description)) return text;
  const bare = text.replace(BEFORE_QUOTE, "").replace(AFTER_QUOTE, "");
  return isPiece(bare, description) ? bare : null;
}

/** Something in quotation marks. An apostrophe inside a word is not a quotation mark. */
const IN_MARKS = /["“”„«»]([^"“”„«»]*)["“”„«»]|(?<![\p{L}\p{N}])['‘‚]((?:[^'‘’‚]|(?<=\p{L})['’](?=\p{L}))*)['’‘](?![\p{L}\p{N}])/gu;
/** The only words a model may put between two quoted pieces: they join the pieces and claim nothing. */
const JOINING = /(?<![\p{L}\p{N}])(?:and|or|und|oder)(?![\p{L}\p{N}])/giu;

/** `quote`: what is shown to the user. `pieces`: the words of the description it holds, each on its own. */
type Found = { quote: string; pieces: string[] };

/** Several quoted pieces, each an exact piece of the description, with nothing but punctuation and joining words around them. */
function asPieces(evidence: string, description: string): Found | null {
  const quoted = [...evidence.matchAll(IN_MARKS)].map((m) => m[1] ?? m[2]);
  if (quoted.length < 2 || /[\p{L}\p{N}]/u.test(evidence.replace(IN_MARKS, " ").replace(JOINING, " "))) return null;
  const pieces = quoted.map((text) => asPiece(text, description));
  return pieces.every((piece) => piece !== null) ? { quote: evidence, pieces } : null;
}

/**
 * The model's quote, when its words are in the description, whatever the capitals and the white space: one piece, or several pieces
 * each in quotation marks. Null when its words are not there.
 */
function asQuote(evidence: string, description: string): Found | null {
  const one = asPiece(evidence, description);
  return one !== null ? { quote: one, pieces: [one] } : asPieces(evidence, description);
}

/**
 * PF-83: a quote that is not the description's but stands on one of the pages of the user's own website, by the rules of company
 * research (lib/research/quote.ts): exact words, no menu label, not too short or too long. One quote, one page.
 */
function asPageQuote(evidence: string, pages: readonly Page[]): { quote: string; url: string } | null {
  const bare = evidence.replace(BEFORE_QUOTE, "").replace(AFTER_QUOTE, "");
  for (const piece of [evidence, bare]) {
    for (const { url } of pages) if (findQuote(piece, url, pages).page) return { quote: piece, url };
  }
  return null;
}

const record = (value: unknown): Record<string, unknown> => (typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Only values on our list, each once. */
const allowed = <T extends string>(values: unknown, vocabulary: readonly T[]): T[] =>
  [...new Set(list(values))].filter((v): v is T => (vocabulary as readonly unknown[]).includes(v));

const shortened = (text: string) => {
  const flatText = text.replace(/\s+/g, " ").trim();
  return flatText.length > MAX_DROPPED_TEXT ? `${flatText.slice(0, MAX_DROPPED_TEXT)}…` : flatText;
};

/** Values written as text, each once, in our spelling. What cannot be placed is handed to `drop`. */
function placed<T extends string>(values: unknown, map: (written: string) => T | null, drop: (written: string) => void): T[] {
  const found = new Set<T>();
  for (const value of list(values)) {
    // An empty entry, or the words for an empty field, name nothing that could be missed.
    if (typeof value !== "string" || !value.trim() || flat(value) === NOT_ENOUGH) continue;
    const match = map(value);
    if (match) found.add(match);
    else drop(value);
  }
  return [...found];
}

/** Buyers with an allowed role, or with none and the level owner or cxo; the same role named twice becomes one buyer with the levels of both. */
function readBuyers(values: unknown, drop: (levels: string) => void): Buyer[] {
  const byRole = new Map<Buyer["role"], Buyer["levels"]>();
  for (const entry of list(values)) {
    const given = record(entry).role;
    // From here on "no role" is null, as everywhere in our own code.
    const role = given === NO_VALUE || given === null ? null : allowed([given], JOB_ROLES)[0];
    if (role !== undefined) byRole.set(role, [...new Set([...(byRole.get(role) ?? []), ...allowed(record(entry).levels, JOB_LEVELS)])]);
  }
  const open = byRole.get(null);
  if (open && !allowsNoRole(open)) {
    byRole.delete(null);
    drop(open.join(", ") || PROFILE_NOTES.none);
  }
  return [...byRole].map(([role, levels]) => ({ role, levels }));
}

/** PF-100b: a count of places (locations, stores, branches), which says how many sites a company has and nothing about its people. */
const PLACE = "(?:locations?|stores?|outlets?|branch(?:es)?|sites?|shops?|venues?|restaurants?|standorte?|filial(?:en|e))";
const COUNT_OF_PLACES = new RegExp(`\\d[\\d,.]*\\s*(?:(?:to|-|–|and|or|bis|und)\\s*\\d[\\d,.]*\\s*)?${PLACE}(?![\\p{L}\\p{N}])`, "iu");
const ENDS_IN_NUMBER = /\d[\d,.]*\s*$/;
const STARTS_WITH_PLACE = new RegExp(`^\\s*${PLACE}(?![\\p{L}\\p{N}])`, "iu");
/** Words that say a size is about people. A quote with one of these is a size, whatever else it counts. */
const PEOPLE = /\b(?:employees?|staff|people|headcount|workers|fte|mitarbeiter\w*|beschäftigte\w*)\b/iu;

/** The quote when the words a size rests on count places, not people: either they hold the count and the place, or they end in the count and the description goes on with the place. */
function countsPlaces(quote: string, description: string): string | null {
  if (PEOPLE.test(quote)) return null;
  if (COUNT_OF_PLACES.test(quote)) return quote;
  if (!ENDS_IN_NUMBER.test(quote)) return null;
  const at = flat(description).indexOf(flat(quote));
  const after = at < 0 ? "" : flat(description).slice(at + flat(quote).length);
  const place = after.match(STARTS_WITH_PLACE);
  return place ? `${quote}${place[0]}` : null;
}

export type CheckOptions = {
  /**
   * Read the buyers from the description's own words when the model's come out empty (lib/icp/ownBuyers.ts, PF-41). On for the profile
   * the page shows; off for the evals, which count what the model and the checks do alone.
   */
  ownBuyers?: boolean;
  /** PF-83: the pages read of the user's own website. A quote may stand on one of them as well as in the description. */
  pages?: readonly Page[];
};

export function checkProposal(answer: unknown, description: string, { ownBuyers = false, pages = [] }: CheckOptions = {}): Checked {
  const raw = record(answer);
  const unsupported: ProposalField[] = [];
  const refused: NonNullable<Checked["refused"]> = [];
  const dropped: string[] = [];
  /** Sentences of our own that stand on a line of their own under the notes. */
  const ownNotes: string[] = [];
  const industry = (kind: string) => (values: unknown) => placed(values, mapIndustry, (written) => dropped.push(`${kind} "${shortened(written)}"`));
  const countries = (values: unknown) => placed(values, mapCountry, (written) => dropped.push(`${PROFILE_NOTES.country} "${shortened(written)}"`));
  const buyers = (values: unknown) => readBuyers(values, (levels) => dropped.push(`${PROFILE_NOTES.openBuyer} ${levels})`));

  const saidAsQuote = (field: ProposalField) => {
    const { evidence } = record(raw[field]);
    return typeof evidence === "string" ? evidence.trim() : "";
  };

  function check<T>(field: ProposalField, read: (values: unknown) => T[], max: number, claimsMore = false): Quoted<T> {
    const given = record(raw[field]);
    const evidence = saidAsQuote(field);
    const values = read(given.values).slice(0, max);
    if (values.length === 0 && !claimsMore) return { values: [], evidence: NOT_ENOUGH };
    const found = asQuote(evidence, description);
    if (found) return { values, evidence: found.quote };
    const onPage = pages.length ? asPageQuote(evidence, pages) : null;
    if (onPage) return { values, evidence: onPage.quote, from: onPage.url };
    unsupported.push(field);
    const said = evidence.replace(/\s+/g, " ");
    refused.push({ field, quote: said.length > MAX_REFUSED ? `${said.slice(0, MAX_REFUSED)}…` : said || NOT_ENOUGH });
    return { values: [], evidence: NOT_ENOUGH };
  }

  // "Any industry" is a claim of its own and needs its quote too. Named industries are the narrower answer, so they win over it.
  // Anything else in the note, NO_VALUE included, means no note.
  const saysAny = raw.industries_note === ANY_INDUSTRY && !list(record(raw.industries).values).some((v) => typeof v === "string" && mapIndustry(v));
  const industries = check("industries", industry(PROFILE_NOTES.industry), MAX_PROPOSED_INDUSTRIES, saysAny);
  const sizeGiven = check("sizeBands", (v) => allowed(v, SIZE_BANDS), SIZE_BANDS.length);
  // PF-100b: "5 to 50 locations" is not a company size of 1-10 and 11-50 people. Locations are not guessed into a size: the field stays open, and the note says why.
  const places = sizeGiven.values.length ? countsPlaces(sizeGiven.evidence, description) : null;
  const sizeBands: Quoted<SizeBand> = places ? { values: [], evidence: NOT_ENOUGH } : sizeGiven;
  if (places) ownNotes.push(PROFILE_NOTES.sizeOpen.replace("{words}", shortened(places)));
  const hqCountries = check("hqCountries", countries, COUNTRIES.length);
  const modelsBuyers = check("buyers", buyers, MAX_BUYERS);
  // Buyers the model left empty (its quote was not in the description, or no value was on our lists) are read from the description's own
  // words by our code (lib/icp/ownBuyers.ts), with the words they rest on. The model's buyers, when it has any, are never changed.
  const own = ownBuyers && modelsBuyers.values.length === 0 ? namedBuyers(description) : null;
  // PF-100b: a buyer of a role the model's buyers do not have, which the description names as well ("the director of operations or the
  // head of food safety"), is added after them, with its words. Buyers the model gave are not touched, nor is a quote from a website page.
  const extra = ownBuyers && modelsBuyers.values.length > 0 && !modelsBuyers.from ? namedBuyers(description) : null;
  const added = extra ? extra.buyers.filter((b) => !modelsBuyers.values.some((m) => m.role === b.role)) : [];
  const modelPieces = asQuote(modelsBuyers.evidence, description)?.pieces ?? [];
  // A piece that lies inside another says nothing more.
  const every = added.length ? [...new Set([...modelPieces, ...extra!.pieces])] : [];
  const joined = every.filter((piece) => !every.some((other) => other !== piece && other.includes(piece)));
  const wantedBuyers: Quoted<Buyer> = own
    ? { values: own.buyers.slice(0, MAX_BUYERS), evidence: own.evidence }
    : added.length
      ? { values: [...modelsBuyers.values, ...added].slice(0, MAX_BUYERS), evidence: joined.length === 1 ? joined[0] : joined.map((piece) => `“${piece}”`).join(" and ") }
      : modelsBuyers;
  const exclusions = check("exclusions", industry(PROFILE_NOTES.exclusion), MAX_EXCLUSIONS);

  /** Industries named in the words of the industries quote join the model's own. Never one it says the seller never sells to. */
  function withOwnWords(given: Quoted<Industry>): Quoted<Industry> {
    const found = asQuote(saidAsQuote("industries"), description);
    if (saysAny || !found) return given;
    const named = namedIndustries(found.pieces).filter((i) => !given.values.includes(i) && !exclusions.values.includes(i));
    return named.length ? { values: [...given.values, ...named].slice(0, MAX_INDUSTRIES), evidence: found.quote } : given;
  }

  /** PF-100b: when the model left industries empty, the industries the description names in plain words, with those words. Never one the seller never sells to. */
  function fromDescription(given: Quoted<Industry>): Quoted<Industry> {
    if (!ownBuyers || saysAny || given.values.length > 0) return given;
    const named = namedIndustriesIn(description);
    const values = named?.industries.filter((i) => !exclusions.values.includes(i));
    if (!named || !values?.length) return given;
    const pieces = named.industries.flatMap((industry, at) => (values.includes(industry) ? [named.pieces[at]] : []));
    return { values: values.slice(0, MAX_INDUSTRIES), evidence: pieces.length === 1 ? pieces[0] : pieces.map((piece) => `“${piece}”`).join(" and ") };
  }

  const said = typeof raw.notes === "string" ? raw.notes.trim() : "";
  // The answer format wants a note; a model with nothing to say may write the word for "no value".
  const theirs = said.toLowerCase() === NO_VALUE ? "" : said.slice(0, MAX_NOTES);
  const more = dropped.length > MAX_DROPPED ? ` (+${dropped.length - MAX_DROPPED})` : "";
  const ours = dropped.length ? `${PROFILE_NOTES.leftOut}: ${dropped.slice(0, MAX_DROPPED).join(", ")}${more}.` : "";

  return {
    proposal: {
      industries: fromDescription(withOwnWords(industries)),
      ...(saysAny && industries.evidence !== NOT_ENOUGH ? { industriesNote: ANY_INDUSTRY } : {}),
      sizeBands,
      hqCountries,
      buyers: wantedBuyers,
      exclusions,
      notes: [theirs, ours, ...ownNotes].filter(Boolean).join("\n"),
    },
    unsupported,
    ...(refused.length ? { refused } : {}),
  };
}
