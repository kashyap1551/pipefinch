import { countryName, sizeName } from "../leads/display";
import { COUNTRIES, INDUSTRIES } from "../leads/vocab";
import { COUNTRY_ALIASES } from "../leads/vocabMap";
import { DRAFT_REASONS } from "./draftMessages";
import { offerReasons } from "./draftOffer";
import { startedInRoleIn } from "./months";
import { DRAFT_FIELDS, factValue, type Draft, type DraftInput, type Language } from "./draftTypes";
import { AUDIENCE_CLAIMS, BANNED_PHRASES, CITIES, CLOSING_PHRASES, EMPLOYEE_WORDS, FILLER_PHRASES, TARGETING_PHRASES, CLAIM_WORDS, DEMONYMS, ENGLISH_CAPITALS, ENGLISH_IN_GERMAN, GERMAN_AFTER_BEI, GERMAN_INDUSTRY_WORDS, GREETING_WORDS, OPENINGS, SAYS_FOR_WHOM, TITLE_PATTERNS } from "./draftWords";

// The checks our code runs on a draft after the model. The model is never trusted: one reason is enough to reject. Pure.
//
// What a draft may name is what stands in the facts of the lead record or in the seller's own description. In ENGLISH every
// capitalised word inside a sentence must be found there, so an invented name is caught. GERMAN capitalises every noun, so there
// only what can be recognised is checked: greetings, forms of address, company legal forms, "… bei X", and the lists in
// draftWords.ts (cities, countries, industries, job titles). docs/DECISIONS.md says what gets through.

export const MAX_WORDS = 120;
/** PF-97: what the instruction text asks for ("under 90 words"). Not a ground for refusal: the paid check of PF-97 counts it (lib/eval/pf97.ts); MAX_WORDS stays the ceiling. */
export const ASKED_WORDS = 90;
export const MAX_SUBJECT = 100;
/** The longest call a draft may ask for without that number standing in the record or the description. */
const MAX_MINUTES = 60;

/** Lowercase words with one space around each, so that a phrase only matches whole words. */
const words = (text: string) => ` ${text.normalize("NFC").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(" ")} `;

/** Is the phrase there, as whole words (a plural "s" more or less allowed)? */
function holds(corpus: string, phrase: string): boolean {
  const wanted = words(phrase).trim();
  if (!wanted) return false;
  return corpus.includes(` ${wanted} `) || corpus.includes(` ${wanted}s `) || (wanted.endsWith("s") && corpus.includes(` ${wanted.slice(0, -1)} `));
}

// A number may group its thousands with a comma, a dot or a space of any width: "5,000", "5.000", "5 000" are one number.
const digits = (text: string) => [...text.matchAll(/(?<!\d)\d{1,3}(?:\p{Zs}\d{3})+(?!\d)|\d+(?:[.,]\d+)*/gu)];
const plainNumber = (text: string) => text.replace(/[.,\p{Zs}]/gu, "");

type Corpus = { text: string; numbers: Set<string> };

function corpusOf({ lead, sellerDescription, reason }: DraftInput): Corpus {
  const raw = [
    ...DRAFT_FIELDS.map((field) => factValue(lead, field) ?? ""),
    lead.company.hqCountry ? countryName(lead.company.hqCountry) : "",
    lead.company.sizeRange ? sizeName(lead.company.sizeRange) : "",
    // PF-36: the month of a start in role is a fact in the language of the draft too ("Oktober 2026").
    lead.person.startedInRole ? startedInRoleIn(lead.person.startedInRole, "de") : "",
    sellerDescription,
    // PF-97: the company's own words of the reason found on its website are a source too: a name or number in them is not invented.
    reason?.quote ?? "",
  ].join("\n");
  return { text: words(raw), numbers: new Set(digits(raw).map(([n]) => plainNumber(n))) };
}

/**
 * For the checks that read two words with a space or "-" between them: no-break spaces become plain ones, and the other hyphens
 * (U+2010 to U+2012) become "-". En and em dashes stay: they are punctuation, and the words on both sides are not one word.
 */
const plainJoins = (text: string) => text.replace(/\p{Zs}/gu, " ").replace(/[\u2010-\u2012]/g, "-");

const named = (reason: string, found: string) => `${reason}: “${found}”.`;

/** Every country with the other ways of writing it. Short ones ("us", "uk") are everyday words and are left out. */
const COUNTRY_NAMES: readonly (readonly string[])[] = COUNTRIES.map((country) => [
  country,
  ...Object.entries(COUNTRY_ALIASES).flatMap(([alias, value]) => (value === country && alias.length > 3 ? [alias] : [])),
]);

function places(text: string, corpus: Corpus, groups: readonly (readonly string[])[], reason: string): string[] {
  const said = words(text);
  return groups.flatMap((group) => {
    const found = group.find((name) => said.includes(words(name)));
    return found && !group.some((name) => holds(corpus.text, name)) ? [named(reason, found)] : [];
  });
}

function industries(text: string, corpus: Corpus, industry: string | null): string[] {
  const said = words(text);
  const english = INDUSTRIES.filter((name) => said.includes(words(name)) && !holds(corpus.text, name));
  const german = Object.entries(GERMAN_INDUSTRY_WORDS).filter(
    ([word, meant]) => said.includes(words(word)) && !holds(corpus.text, word) && !(meant as readonly (string | null)[]).includes(industry),
  );
  return [...english, ...german.map(([word]) => word)].map((found) => named(DRAFT_REASONS.industry, found));
}

function matches(text: string, pattern: RegExp, corpus: Corpus, reason: string, phrase: (m: RegExpMatchArray) => string = (m) => m[0]): string[] {
  return [...text.matchAll(pattern)].map(phrase).flatMap((found) => (found && !holds(corpus.text, found) ? [named(reason, found)] : []));
}

const COMPANY = /((?:\p{Lu}[\p{L}\p{N}&'’.-]*[ \t]+){1,4})(GmbH|mbH|AG|KG|SE|Ltd|Limited|Inc|LLC|PLC|BV|B\.V\.|SAS|S\.A\.|SpA|S\.r\.l\.|Oy|AB|ApS|UG)(?!\p{L})/gu;
const companies = (text: string, corpus: Corpus) => matches(text, COMPANY, corpus, DRAFT_REASONS.company, (m) => `${m[1].trim().split(/\s+/).at(-1)} ${m[2]}`);

const ADDRESS = /(?<!\p{L})(Mr|Mrs|Ms|Miss|Mister|Herr|Herrn|Frau|Dr|Prof)\.?\s+\p{Lu}[\p{L}'’-]*/gu;

const GREETING = /^(?:hi|hello|hey|dear|hallo|guten tag|guten morgen|liebe|lieber|sehr geehrte|sehr geehrter|moin|servus)(?!\p{L})([^\n,!:]*)/iu;

function greeting(body: string, corpus: Corpus): string[] {
  const rest = body.trimStart().match(GREETING)?.[1] ?? "";
  return [...rest.matchAll(/\p{Lu}[\p{L}'’-]*/gu)].flatMap(([name]) => (GREETING_WORDS.includes(name.toLowerCase()) || holds(corpus.text, name) ? [] : [named(DRAFT_REASONS.name, name)]));
}

const OPENING: Readonly<Record<Language, RegExp>> = {
  en: new RegExp(`^(?:${OPENINGS.en.join("|").replaceAll(" ", "\\s+")})(?!\\p{L})`, "iu"),
  de: new RegExp(`^(?:${OPENINGS.de.join("|").replaceAll(" ", "\\s+")})(?!\\p{L})`, "iu"),
};
const startsWithGreeting = (body: string, language: Language) => OPENING[language].test(body);

/** English only: a capitalised word inside a sentence is a name, and must come from the record or the description. */
function englishNames(text: string, corpus: Corpus): string[] {
  return [...text.matchAll(/\p{L}[\p{L}\p{M}'’-]*/gu)].flatMap((match) => {
    const before = text.slice(0, match.index).replace(/[ \t"“”'‘’([*•–-]+$/u, "");
    if (before === "" || /[.!?:\n]$/.test(before)) return []; // the first word of a sentence or a line
    return match[0].split("-").flatMap((part) => {
      if (!/^\p{Lu}/u.test(part)) return [];
      const plain = part.replaceAll("’", "'");
      const base = plain.replace(/'s$/, "");
      if (ENGLISH_CAPITALS.includes(plain.toLowerCase()) || holds(corpus.text, base)) return [];
      const country = DEMONYMS[base.toLowerCase()];
      if (country && COUNTRY_NAMES.find((group) => group[0] === country)?.some((name) => holds(corpus.text, name))) return [];
      return [named(DRAFT_REASONS.name, base)];
    });
  });
}

const EMPLOYER = /(?:(?<!\p{L})[Ss]ie|(?<!\p{L})[Aa]ls(?: [\p{L}-]+){1,3}|(?<!\p{L})Ihre[rmn]? \p{L}+) bei (\p{Lu}[\p{L}-]*)/gu;
const germanEmployer = (text: string, corpus: Corpus) => matches(text, EMPLOYER, corpus, DRAFT_REASONS.name, (m) => (GERMAN_AFTER_BEI.includes(m[1].toLowerCase()) ? "" : m[1]));

function numbers(text: string, corpus: Corpus): string[] {
  return digits(text).flatMap((match) => {
    const [found] = match;
    if (corpus.numbers.has(plainNumber(found))) return [];
    // Any dash (\p{Pd}) or space (\s, the no-break ones too) may join the number and the word.
    const aboutMinutes = /^[\s\p{Pd}]*(minutes?|mins?|minuten|minüt)/iu.test(text.slice(match.index + found.length));
    return aboutMinutes && Number(found) <= MAX_MINUTES ? [] : [named(DRAFT_REASONS.number, found)];
  });
}

const LINK = /https?:\/\/|\bwww\.|[\p{L}\p{N}-]+\.(com|org|net|de|io|co|ai|at|ch|eu|uk|fr|nl|se|dk|no|fi|it|es|pl|info|biz|app|dev)(?![\p{L}\p{N}])|\S@\S+\.\S/iu;
const INFORMAL = /(?<!\p{L})(du|dich|dir|dein|deine|deinem|deinen|deiner|deines|euch|euer|eure|eurem|euren|eurer)(?!\p{L})/iu;
const FORMAL = /(?<!\p{L})(Sie|Ihnen|Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihres)(?!\p{L})/u;

/** Letters, and not one of them a capital: a subject typed all in lower case. Only the subject: in the text, "ihre" can be right. */
const noCapital = (subject: string) => /\p{L}/u.test(subject) && !/[\p{Lu}\p{Lt}]/u.test(subject);

/** Each row of CLAIM_WORDS as patterns for whole words. Between the words of a phrase: spaces or dashes, never a full stop. */
const CLAIMS: readonly { first: string; patterns: readonly RegExp[] }[] = CLAIM_WORDS.map((spellings) => ({
  first: spellings[0],
  patterns: spellings.map((spelling) => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${spelling.split(/[ -]/).join("[\\s\\p{Pd}]+")}s?(?![\\p{L}\\p{M}\\p{N}])`, "giu")),
}));

/** The claim words (a row's first spelling) that are none here, because the description says whom the offer is for. */
function saidForWhom(described: string): readonly string[] {
  const sentences = described.split(/(?<=[.!?])\s+/);
  const some = (pattern: RegExp) => sentences.some((sentence) => pattern.test(sentence));
  const word = some(SAYS_FOR_WHOM.any);
  const german = word || some(SAYS_FOR_WHOM.germanSoldTo);
  return [...(german || some(SAYS_FOR_WHOM.englishSoldTo) ? AUDIENCE_CLAIMS.english : []), ...(german ? [AUDIENCE_CLAIMS.german] : [])];
}

const folded = (value: string) => plainJoins(value.normalize("NFC"));

/** The text without the lead's company name and job title, where it writes them as the record does. */
function withoutOwnNames(text: string, { lead }: DraftInput): string {
  const own = [lead.company.name, lead.person.jobTitle].flatMap((name) => (name ? [folded(name)] : []));
  return own.reduce((rest, name) => rest.replaceAll(name, "|"), folded(text));
}

/**
 * Claims about the offer. Only the seller's description allows one, not the lead record. The record's company name and job title,
 * written as the record writes them, are names and claim nothing: they are taken out first.
 */
function claims(text: string, input: DraftInput): string[] {
  const offer = withoutOwnNames(text, input);
  const described = folded(input.sellerDescription);
  const free = saidForWhom(described);
  return CLAIMS.flatMap(({ first, patterns }) => {
    if (free.includes(first) || patterns.some((pattern) => described.search(pattern) >= 0)) return [];
    return patterns.flatMap((pattern) => [...offer.matchAll(pattern)].map(([found]) => named(DRAFT_REASONS.claim, found)));
  });
}

/** A word with the parts a "-" joins to it. */
const COMPOUND = /[\p{L}\p{M}\p{N}]+(?:-[\p{L}\p{M}\p{N}]+)*/gu;

function isEnglish(word: string): boolean {
  const lower = word.toLowerCase();
  return ENGLISH_IN_GERMAN.inside.some((stem) => lower.includes(stem)) || lower.split("-").some((part) => ENGLISH_IN_GERMAN.whole.includes(part));
}

/**
 * English words in a German draft. The seller's description does not allow one: the point is the language of the draft, and the
 * description is often in English. The record's company name and job title are taken out first, as in `claims`.
 */
function englishInGerman(text: string, input: DraftInput): string[] {
  // PF-97: a word the company's own quote uses is the company's word, not ours ("Tracking" quoted from a German page).
  const quoted = new Set([...(input.reason?.quote ?? "").matchAll(COMPOUND)].map(([word]) => word.toLowerCase()));
  return [...withoutOwnNames(text, input).matchAll(COMPOUND)].flatMap(([word]) => (isEnglish(word) && !quoted.has(word.toLowerCase()) ? [named(DRAFT_REASONS.english, word)] : []));
}

/** Is any phrase of the list in the text, as whole words (a plural "s" allowed)? Gives each one found. */
const phrasesIn = (said: string, list: readonly string[]) => list.filter((phrase) => said.includes(words(phrase)) || said.includes(`${words(phrase).trimEnd()}s `));

/** PF-36: an opening that talks about the writer ("I'm reaching out", "my name is") instead of giving a reason. One reason for each phrase. */
export function fillerReasons(text: string): string[] {
  return phrasesIn(words(text), FILLER_PHRASES).map((phrase) => named(DRAFT_REASONS.banned, phrase));
}

/** The numbers that bound the profile's company sizes: each band's lowest and highest, and the round number just below its lowest ("200" for 201–500). */
function sizeBounds(input: DraftInput): Set<string> {
  const bounds = input.icp.sizeBands.flatMap((band) => {
    const [low, high] = band.match(/\d+/g)?.map(Number) ?? [];
    return [low, low - 1, ...(high === undefined ? [] : [high])];
  });
  return new Set(bounds.filter((n) => n > 1).map(String));
}

/**
 * PF-36: a draft may not tell the person whom the seller is looking for. Refused: a bound of the profile's company sizes in one
 * sentence with a word for the people of a company ("200 bis 5 000 Mitarbeitenden"), and the words of TARGETING_PHRASES. A number
 * that is no bound of the profile ("a team of 300 people") is left to the number check.
 */
export function targetingReasons(text: string, input: DraftInput): string[] {
  const bounds = sizeBounds(input);
  const sentences = plainJoins(text).split(/(?<=[.!?])\s+|\n+/);
  const sized = sentences.flatMap((sentence) => (EMPLOYEE_WORDS.test(sentence) ? digits(sentence).filter(([n]) => bounds.has(plainNumber(n))).map(([n]) => n) : []));
  return [...phrasesIn(words(text), TARGETING_PHRASES), ...sized].map((found) => named(DRAFT_REASONS.targeting, found));
}

/**
 * PF-37: a draft ends with a closing phrase. It is looked for at the start of the last line, or of the one before it (a name may
 * stand under the closing phrase: the template's "[Your name]", or the user's own, added after the answer). Trailing commas are fine.
 */
export function closingReasons(body: string): string[] {
  const lines = body.split("\n").map((line) => line.trim()).filter(Boolean).slice(-2);
  const closed = lines.some((line) => CLOSING_PHRASES.some((phrase) => words(line).startsWith(words(phrase))));
  return closed ? [] : [DRAFT_REASONS.noClosing];
}

/** PF-36: a draft that names the month the person started in their role must list it in `factsUsed`, as the instructions ask. */
function startNotListed(draft: Draft, { lead }: DraftInput): string[] {
  const fact = lead.person.startedInRole;
  if (!fact) return [];
  const said = words(`${draft.subject}\n${draft.body}`);
  const used = [fact, startedInRoleIn(fact, "de")].some((month) => said.includes(words(month)));
  return used && !draft.factsUsed.some(({ fieldPath }) => fieldPath === "person.startedInRole") ? [DRAFT_REASONS.startNotListed] : [];
}

/**
 * PF-77: how a page in German or Swedish says an English claim word of a call brief: the word there, and what its own quote must
 * hold for it. Ours, and not complete.
 */
const SAID_IN_OTHER_WORDS: readonly (readonly [claim: RegExp, quoted: RegExp])[] = [
  [/^automat/i, /automat/i],
  [/^integrat/i, /integr(?:at|ier|er)/i],
  [/^real.?time/i, /echtzeit|realtid/i],
  [/^seamless/i, /nahtlos|sömlös/i],
  [/^AI.powered/i, /(?<!\p{L})KI.(?:gestützt|basiert)|AI.driven/iu],
  [/^cloud.?based/i, /cloud/i],
  [/^instant/i, /sofort/i],
  [/^effortless/i, /mühelos/i],
  [/^tailor/i, /maßgeschneidert/i],
];

/**
 * PF-73: the checks above that look for what nobody gave, for any ENGLISH sentence against any sources: the sentences of a call
 * prep brief against the company's own pages, the seller's description and the lead record. A name, number, place, job title,
 * industry or claim word that is in none of them is a reason; none means the sentence may be shown.
 *
 * `quote` (PF-77): the passage of the company's page the sentence rests on. A sentence about the company claims nothing about the
 * seller's offer when its own quote says the word, in its own language ("automating" over "Automatisierung").
 */
export function unsourcedReasons(text: string, sources: string, quote = ""): string[] {
  const corpus = translatedCorpus(sources);
  const joined = plainJoins(text);
  const said = folded(text);
  const given = folded(sources);
  const own = folded(quote);
  const quoted = (claim: string) => SAID_IN_OTHER_WORDS.some(([said, there]) => said.test(claim) && there.test(own));
  return [
    ...new Set([
      ...(LINK.test(text) ? [DRAFT_REASONS.link] : []),
      ...matches(text, ADDRESS, corpus, DRAFT_REASONS.address),
      ...companies(joined, corpus),
      ...TITLE_PATTERNS.flatMap((pattern) => matches(joined, pattern, corpus, DRAFT_REASONS.title)),
      ...places(text, corpus, CITIES, DRAFT_REASONS.city),
      ...places(text, corpus, COUNTRY_NAMES, DRAFT_REASONS.country),
      ...industries(text, corpus, null),
      ...englishNames(text, corpus),
      ...numbers(text, corpus),
      ...CLAIMS.flatMap(({ patterns }) => (patterns.some((p) => given.search(p) >= 0) ? [] : patterns.flatMap((p) => [...said.matchAll(p)].flatMap(([found]) => (quoted(found) ? [] : [named(DRAFT_REASONS.claim, found)]))))),
    ]),
  ];
}

/**
 * PF-74: what an English sentence may be checked against when the sources are in another language: the sources' words and
 * numbers, every spelling of a place they name ("Munich" for "München"), and "AI" for a German page's "KI".
 */
function translatedCorpus(raw: string): Corpus {
  const there = words(raw);
  const spellings = [...CITIES, ...COUNTRY_NAMES].filter((group) => group.some((name) => holds(there, name))).flat();
  const acronyms = holds(there, "ki") ? ["AI"] : [];
  return { text: words([raw, ...spellings, ...acronyms].join("\n")), numbers: new Set(digits(raw).map(([n]) => plainNumber(n))) };
}

/** Trade words written in capitals that name nobody. */
const TRADE_WORDS = /(?<![\p{L}\p{N}])(ai|crm|api|saas|b2b|b2c|it|hr|faq)s?(?![\p{L}\p{N}])/giu;

/**
 * PF-74: the numbers and names of one English sentence of a call brief, against the ONE quote it rests on and the company's own
 * name. A number, a company, a place or a capitalised word inside a sentence that is in neither is a reason. Its limit: the
 * first word of a sentence is not taken for a name.
 */
export function notInQuoteReasons(text: string, quote: string, companyName: string): string[] {
  const corpus = translatedCorpus(`${quote}\n${companyName}`);
  const said = plainJoins(text).replace(TRADE_WORDS, "x");
  return [
    ...new Set([
      ...companies(said, corpus),
      ...places(said, corpus, CITIES, DRAFT_REASONS.city),
      ...places(said, corpus, COUNTRY_NAMES, DRAFT_REASONS.country),
      ...englishNames(said, corpus),
      ...digits(said).flatMap(([n]) => (corpus.numbers.has(plainNumber(n)) ? [] : [named(DRAFT_REASONS.number, n)])),
    ]),
  ];
}

/**
 * PF-97: does an English greeting use the first name ("Hi Taylor,"), where the record has one and a last name besides? German keeps
 * the full name: the formal "Sie" goes with the surname, and the gender is never guessed (no "Herr", no "Frau"). Asked for in the
 * instruction text and counted by the paid check; it is not a ground for refusing a draft.
 */
export function greetsByFirstName(body: string, { lead, language }: DraftInput): boolean {
  const { firstName, lastName } = lead.person;
  if (language !== "en" || !firstName || !lastName) return true;
  const first = body.trimStart().split("\n")[0] ?? "";
  return !words(first).includes(words(lastName));
}

/** Words that tell nothing about what a quote is about. Short words (under 4 letters) are never counted. */
const LITTLE_WORDS = new Set(["that", "this", "with", "your", "from", "have", "were", "been", "they", "their", "them", "will", "would", "about", "which", "also", "into", "more", "than", "then", "when", "what", "where", "here", "there", "just", "only", "over", "such", "some", "each", "other", "für", "und", "der", "die", "das", "mit", "von", "wir", "sie", "ihre", "ihr", "ist", "sind", "nicht", "auch", "eine", "einen", "einem", "einer", "oder", "aber", "wird", "werden", "bei", "auf", "dem", "den", "des", "ein", "zum", "zur", "jetzt"]);
const stem = (word: string) => word.slice(0, 5);
const contentWords = (text: string) => new Set(words(text).split(" ").filter((word) => word.length >= 4 && !LITTLE_WORDS.has(word)).map(stem));

/**
 * PF-97: a draft that was given a reason found on the company's website must use it: at least two content words of the quote
 * (or all of them, where it has fewer) stand in the reason part of the text. It is a floor, not proof: the words are the company's own, and
 * a name or number that is in neither the record, the description nor the quote is refused by the checks above.
 */
export function reasonUsedReasons(draft: Draft, { reason }: DraftInput): string[] {
  if (!reason) return [];
  const wanted = contentWords(reason.quote);
  if (wanted.size === 0) return [];
  // The reason is the second paragraph of a draft of five parts (lib/email/draftParts.ts); of another shape, the whole text is looked at.
  const paragraphs = draft.body.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  const said = contentWords(paragraphs.length >= 5 ? paragraphs[1] : draft.body);
  const shared = [...wanted].filter((word) => said.has(word)).length;
  return shared >= Math.min(2, wanted.size) ? [] : [DRAFT_REASONS.reasonUnused];
}

/** Every reason against a draft, in plain words; none means it may be shown. */
export function checkDraft(draft: Draft, input: DraftInput): string[] {
  const subject = draft.subject.trim();
  const body = draft.body.trim();
  if (!subject || !body) return [DRAFT_REASONS.empty];

  const corpus = corpusOf(input);
  const text = `${subject}\n${body}`;
  const said = words(text);
  const german = input.language === "de";
  const joined = plainJoins(text);

  const reasons = [
    ...(body.split(/\s+/).length > MAX_WORDS ? [DRAFT_REASONS.long] : []),
    ...(subject.length > MAX_SUBJECT ? [DRAFT_REASONS.subject] : []),
    ...(noCapital(subject) ? [DRAFT_REASONS.subjectCase] : []),
    ...(startsWithGreeting(body, input.language) ? [] : [DRAFT_REASONS.noGreeting]),
    ...closingReasons(body),
    ...reasonUsedReasons(draft, input),
    ...draft.factsUsed.flatMap(({ fieldPath, value }) => (factValue(input.lead, fieldPath) === value ? [] : [`${DRAFT_REASONS.fact}: ${fieldPath}.`])),
    ...(LINK.test(text) ? [DRAFT_REASONS.link] : []),
    ...BANNED_PHRASES.filter((phrase) => said.includes(words(phrase)) || said.includes(`${words(phrase).trimEnd()}s `)).map((phrase) => named(DRAFT_REASONS.banned, phrase)),
    ...targetingReasons(text, input),
    ...offerReasons(draft, input),
    ...startNotListed(draft, input),
    ...claims(text, input),
    ...(german ? englishInGerman(text, input) : []),
    ...matches(text, ADDRESS, corpus, DRAFT_REASONS.address),
    ...companies(joined, corpus),
    ...TITLE_PATTERNS.flatMap((pattern) => matches(joined, pattern, corpus, DRAFT_REASONS.title)),
    ...places(text, corpus, CITIES, DRAFT_REASONS.city),
    ...places(text, corpus, COUNTRY_NAMES, DRAFT_REASONS.country),
    ...industries(text, corpus, input.lead.company.industry),
    ...greeting(plainJoins(body), corpus),
    ...(german ? germanEmployer(joined, corpus) : [...englishNames(subject, corpus), ...englishNames(body, corpus)]),
    ...numbers(text, corpus),
    ...(german && INFORMAL.test(text) ? [DRAFT_REASONS.informal] : []),
    ...(german && !FORMAL.test(body) ? [DRAFT_REASONS.noSie] : []),
  ];
  return [...new Set(reasons)];
}
