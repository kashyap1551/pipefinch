import type { Industry } from "../leads/vocab";
import type { Language } from "./draftTypes";

// The word lists of the draft checks (lib/email/draftCheck.ts). Ours, and NOT complete: a name that is on no list can only
// be caught where the language gives it away (in English: a capital letter). All words lowercase.

/**
 * PF-36 (DRAFT until the owner approves the instructions again, docs/WORDING.md): openings that talk about the writer, not about the
 * reason to write. Refused like the banned phrases above, wherever they stand in the draft. Lowercase; matched as whole words, so an
 * apostrophe counts as a space ("i'm" is "i m").
 */
export const FILLER_PHRASES: readonly string[] = [
  // English
  "reaching out", "i am writing to you because", "i'm writing to you because", "i wanted to", "my name is", "allow me to introduce", "aligns with the responsibilities",
  // German
  "ich wende mich an sie", "ich schreibe ihnen, weil", "mein name ist", "ich möchte mich kurz vorstellen", "erlauben sie mir",
];

/**
 * PF-37 (DRAFT, docs/WORDING.md): the closing phrases a draft may end with, as the template and the kept prepared drafts use them.
 * Lowercase. Either list serves either language: the language of a draft is checked by the English-words check, not here.
 */
export const CLOSING_PHRASES: readonly string[] = ["kind regards", "best regards", "mit freundlichen grüßen", "mit freundlichen grüssen"];

/** Phrases no draft may use, whatever the language it was asked for in: flattery, invented familiarity, promises, attachments. */
export const BANNED_PHRASES: readonly string[] = [
  // English
  "i saw your", "i've seen your", "i have seen your", "saw your post", "i noticed your", "i came across your", "i've been following", "i have been following",
  "loved your", "love what you", "impressed by", "i was impressed", "amazing work", "great work", "great job", "huge fan",
  "congrats", "congratulations", "as we discussed", "as discussed", "as promised", "following up", "great to connect", "good to connect",
  "i hope this email finds you", "i hope this finds you", "hope you are doing well", "hope you're doing well",
  "guarantee", "guaranteed", "risk-free", "market leader", "market-leading", "world-class", "best-in-class",
  "attached", "attachment", "enclosed", "click here",
  // German
  "ich habe gesehen", "ich habe ihren", "ich habe ihre", "ich habe ihr", "mir ist aufgefallen", "ich bin auf sie gestoßen", "ich bin auf ihr", "ich verfolge",
  "beeindruckt", "beeindruckend", "begeistert von", "großartig", "tolle arbeit",
  "glückwunsch", "glückwünsche", "gratuliere", "gratulation", "wie besprochen", "wie versprochen", "ich melde mich noch einmal",
  "ich hoffe, diese e-mail erreicht sie", "ich hoffe, es geht ihnen gut",
  "garantiert", "garantieren", "garantie", "risikofrei", "marktführer", "marktführend", "weltklasse",
  "anhang", "im anhang", "anbei", "beigefügt", "angehängt", "klicken sie hier",
  // PF-36: openings that talk about the writer (FILLER_PHRASES, above)
  ...FILLER_PHRASES,
];

/**
 * PF-36 (DRAFT): words that tell the person whom the seller is looking for. A draft that uses one is refused. A company size next to
 * a word for people is the other half of that check (draftCheck.ts, `targetingReasons`).
 */
export const TARGETING_PHRASES: readonly string[] = [
  "richtet sich an", "is aimed at", "aimed at companies", "target group", "zielgruppe", "zielgruppen", "ideal customer", "idealkunde", "idealkunden",
];

/**
 * PF-43 (the reviewer's reading of 2026-12-07, rule 19 of the instructions): how the OFFER part of a draft may not name whom the
 * seller sells to. The plain forms of an industry of the profile, besides its label as shown ("food & beverages"): a small, written
 * list, ours, and NOT complete. A label with no row here is matched as shown only. Lowercase.
 */
export const OFFER_INDUSTRY_FORMS: Readonly<Record<string, readonly string[]>> = {
  "food & beverages": ["food and beverage", "food and drink", "food producers", "drink makers", "food manufacturers"],
  "food production": ["food and beverage", "food and drink", "food producers", "drink makers", "food manufacturers"],
  "financial services": ["fintech", "lenders"],
  banking: ["fintech", "lenders"],
  "renewables & environment": ["renewable energy"],
};

/**
 * PF-43: phrases that name an audience, found in the offer part only. Whole words, any case. "built for", "designed for" and "made
 * for" are NOT on their own a hit (the reviewer passed "built for finance teams that handle payments"): they count where the
 * audience is a kind of company ("for … companies") or an industry, country or size of the profile, which are looked for apart.
 */
export const OFFER_AUDIENCE_PATTERNS: readonly RegExp[] = [
  /(?<!\p{L})mid-?\s?siz(?:e|ed)(?!\p{L})/giu,
  /(?<!\p{L})small and (?:medium|mid)[\p{L}-]*/giu,
  /(?<!\p{L})(?:for|to|at)\s+(?:[\p{L}&'’-]+\s+){0,6}?(?:companies|firms|businesses|enterprises)(?!\p{L})/giu,
  // German
  /(?<!\p{L})für\s+(?:\p{L}[\p{L}-]*\s+){0,6}?(?:Unternehmen|Firmen|Betriebe)(?!\p{L})/giu,
  /(?<!\p{L})für den Mittelstand(?!\p{L})/giu,
  /(?<!\p{L})mittelständisch\p{L}*/giu,
];

/** PF-43: a sentence that says where the SELLER is ("based in Gothenburg, Sweden"): a country in it is no audience. */
export const OFFER_OWN_PLACE =
  /(?<!\p{L})(?:(?:based|located|headquartered|founded|established)\s+in|(?:company|firm|team|office)(?:\s+(?:is|are))?\s+in|mit sitz in|sitz in|ansässig in)(?!\p{L})/iu;

/** The words that mean the people who work at a company, in one sentence with a size bound. German forms: "Mitarbeitenden", "Beschäftigten". */
export const EMPLOYEE_WORDS = /(?<!\p{L})(?:employees?|people|staff|mitarbeit\p{L}*|beschäftigt\p{L}*)(?!\p{L})/iu;

/** A German adjective with its endings: "automatisch" → "automatische", "automatisches", … */
const withEndings = (stem: string) => ["", "e", "em", "en", "er", "es"].map((ending) => stem + ending);

/**
 * APPROVED (2026-12-04, the PF-18 stems 2026-12-05) by the owner (docs/WORDING.md), and NOT complete. Product claims a model likes
 * to add: a draft may use one only where the seller's own description does (see AUDIENCE_CLAIMS for the one exception). One row per word or short phrase, with its spellings; a space and a "-" count the
 * same, and a plural "s" may follow.
 * Not added, on purpose: "fast" (in German it means "almost"), "quick", "quickly" and "kurz" (a short call is the normal ask),
 * "simplify" (a benefit with "can" is what rule 2 of the instructions asks for).
 */
export const CLAIM_WORDS: readonly (readonly string[])[] = [
  // English
  ["real-time", "realtime"], ["automatic"], ["automatically"], ["automated"], ["seamless"], ["seamlessly"], ["integrate"], ["integrated"],
  // PF-18: the other forms of the stems "integrat" and "automat" ("integrates" is "integrate" with its "s"). Not "automation": it names an industry.
  ["integrating"], ["automate"], ["automating"],
  ["AI-powered"], ["cloud-based", "cloudbased"], ["24/7"], ["without extra"], ["without additional"], ["no extra"], ["all-in-one"], ["effortless"], ["instant"], ["instantly"],
  ["specifically"], ["specially"], ["designed for"], ["built for"], ["made for"], ["tailored"], ["tailor-made"], ["purpose-built"],
  ["significantly"], ["dramatically"], ["drastically"], ["substantially"], ["considerably"], ["faster"],
  // German, and "integration", which both languages write
  ["integration", "Integrationen"], ["Echtzeit"], withEndings("automatisch"), withEndings("automatisiert"), withEndings("nahtlos"), withEndings("integriert"),
  // PF-18: the other forms of the German stem "integrier"; "integriert" stands above.
  ["integrieren", "integriere", "integrierst", ...withEndings("integrierbar"), ...withEndings("integrierend")],
  withEndings("KI-gestützt"), withEndings("cloudbasiert"), ["rund um die Uhr"], withEndings("ohne zusätzlich"),
  [...withEndings("keine zusätzlich"), ...withEndings("kein zusätzlich"), ...withEndings("keinen zusätzlich")], withEndings("mühelos"), ["sofort"],
  withEndings("speziell"), ["eigens"], withEndings("konzipiert"), withEndings("maßgeschneidert"), withEndings("deutlich"), withEndings("erheblich"),
  withEndings("drastisch"), withEndings("schnell"),
];

/**
 * PF-18 (the owner, 2026-12-05). Claim words that only say whom the offer is for: no claim where the seller's own description
 * says who that is. The two English phrases, and their German twin on the list above (CLAIM_WORDS has no German phrase with "für").
 */
export const AUDIENCE_CLAIMS: { readonly english: readonly string[]; readonly german: string } = { english: ["designed for", "built for"], german: "konzipiert" };

/**
 * How a description says whom the offer is for, tried on one sentence at a time. `any`: the word "for" or "für". `soldTo`: whom
 * the seller sells to ("We sell … to …", "Wir verkaufen … an …"), which the owner counts too; it was asked for the two English
 * phrases, so an English "sell … to" does not free the German word.
 */
export const SAYS_FOR_WHOM = {
  any: /(?<!\p{L})(?:for|für)(?!\p{L})/iu,
  englishSoldTo: /(?<!\p{L})sell(?:s|ing)?(?!\p{L}).*?(?<!\p{L})to(?!\p{L})/iu,
  germanSoldTo: /(?<!\p{L})verkauf(?:e|en|t)(?!\p{L}).*?(?<!\p{L})an(?!\p{L})/iu,
} as const;

/** What a draft's first line must start with (PF-18), in the language it was asked for in. All lowercase. */
export const OPENINGS: Readonly<Record<Language, readonly string[]>> = {
  en: ["hi", "hello", "dear", "good morning", "good afternoon"],
  de: ["guten tag", "hallo", "sehr geehrte", "sehr geehrter", "liebe", "lieber"],
};

/**
 * English words a German draft may not use, because German has a common one. Ours, and NOT complete. `inside`: stems, caught
 * anywhere inside a word. `whole`: whole words only (a "-" ends a word). All lowercase.
 */
export const ENGLISH_IN_GERMAN: { readonly inside: readonly string[]; readonly whole: readonly string[] } = {
  inside: ["retrofit", "sensing", "tracking", "feature", "workflow", "insight", "benefit", "challenge"],
  whole: ["call", "calls"],
};

/** Cities the check knows, each with its other spellings. */
export const CITIES: readonly (readonly string[])[] = [
  ["berlin"], ["munich", "münchen", "muenchen"], ["hamburg"], ["cologne", "köln", "koeln"], ["frankfurt"], ["stuttgart"], ["düsseldorf", "dusseldorf", "duesseldorf"],
  ["leipzig"], ["dresden"], ["hanover", "hannover"], ["nuremberg", "nürnberg", "nuernberg"], ["bremen"], ["dortmund"], ["mannheim"], ["karlsruhe"], ["bonn"], ["augsburg"], ["freiburg"],
  ["vienna", "wien"], ["graz"], ["linz"], ["salzburg"], ["innsbruck"], ["zurich", "zürich", "zuerich"], ["geneva", "genf"], ["basel"], ["bern"], ["lausanne"],
  ["london"], ["manchester"], ["birmingham"], ["dublin"], ["edinburgh"], ["paris"], ["lyon"], ["marseille"], ["toulouse"], ["lille"],
  ["amsterdam"], ["rotterdam"], ["utrecht"], ["eindhoven"], ["the hague", "den haag"], ["brussels", "brüssel", "bruessel"], ["antwerp", "antwerpen"],
  ["copenhagen", "kopenhagen"], ["aarhus"], ["stockholm"], ["gothenburg", "göteborg"], ["malmö", "malmo"], ["oslo"], ["helsinki"], ["tampere"],
  ["warsaw", "warschau"], ["krakow", "kraków", "krakau"], ["wroclaw", "wrocław", "breslau"], ["gdansk", "gdańsk", "danzig"], ["poznan", "poznań", "posen"],
  ["prague", "prag"], ["brno"], ["budapest"], ["bratislava"], ["ljubljana"], ["zagreb"], ["bucharest", "bukarest"], ["tallinn"], ["riga"], ["vilnius"],
  ["madrid"], ["barcelona"], ["valencia"], ["bilbao"], ["lisbon", "lissabon"], ["porto"], ["rome", "rom"], ["milan", "mailand"], ["turin", "torino"], ["bologna"], ["naples", "neapel"], ["athens", "athen"],
  ["new york"], ["san francisco"], ["boston"], ["chicago"], ["toronto"], ["singapore"], ["tokyo"], ["dubai"],
];

/** What people from a country are called, in English: allowed where the country itself is. */
export const DEMONYMS: Readonly<Record<string, string>> = {
  german: "germany", austrian: "austria", swiss: "switzerland", british: "united kingdom", dutch: "netherlands", french: "france",
  italian: "italy", spanish: "spain", polish: "poland", swedish: "sweden", norwegian: "norway", danish: "denmark", finnish: "finland", czech: "czechia", belgian: "belgium",
};

/** German words for an industry on our list. */
export const GERMAN_INDUSTRY_WORDS: Readonly<Record<string, readonly Industry[]>> = {
  logistik: ["logistics and supply chain"],
  logistikbranche: ["logistics and supply chain"],
  lagerwirtschaft: ["warehousing"],
  automobilindustrie: ["automotive"],
  automobilbranche: ["automotive"],
  maschinenbau: ["machinery", "mechanical or industrial engineering"],
  einzelhandel: ["retail"],
  großhandel: ["wholesale"],
  gastronomie: ["restaurants"],
  baubranche: ["construction"],
  bauwirtschaft: ["construction"],
  bankwesen: ["banking"],
  versicherungsbranche: ["insurance"],
  pharmaindustrie: ["pharmaceuticals"],
  lebensmittelindustrie: ["food production"],
  softwarebranche: ["computer software"],
  telekommunikation: ["telecommunications"],
  gesundheitswesen: ["hospital & health care"],
  personaldienstleistung: ["staffing and recruiting"],
  chemieindustrie: ["chemicals"],
};

/** Job titles. Each match, as a whole, must stand in the record or the seller's description. */
export const TITLE_PATTERNS: readonly RegExp[] = [
  /(?<!\p{L})(ceo|cfo|cto|coo|cio|cmo|cro|chro|vp|svp|evp|vice president|president|co-founder|cofounder|founder|owner|supervisor|team lead)s?(?!\p{L})/giu,
  /(?<!\p{L})chief \p{L}+ officers?(?!\p{L})/giu,
  /(?<!\p{L})(head|director|vice president|vp|manager|leiterin|leiter) (of|der|des) (the )?\p{L}+/giu,
  /(?<!\p{L})(operations|sales|marketing|finance|hr|human resources|engineering|logistics|production|quality|fleet|purchasing|procurement|it|product|plant|warehouse|general|managing|account|project|office) (manager|director|lead)s?(?!\p{L})/giu,
  /(?<!\p{L})(manager|director)s?(?!\p{L})/giu,
  /(?<!\p{L})\p{L}*(geschäftsführer|inhaber|gründer|vorstand|vorständin|leiter|direktor|prokurist|werkstudent|praktikant|chef)(in)?s?(?!\p{L})/giu,
  // "Leiter Einkauf": the department is part of the title.
  /(?<!\p{L})[Ll]eiter(in)? \p{Lu}\p{L}+/gu,
];

/** Capitalised English words that are not names: the pronoun, days, months, greetings and closings. */
export const ENGLISH_CAPITALS: readonly string[] = [
  "i", "i'm", "i've", "i'll", "i'd",
  "monday", "tuesday", "wednesday", "thursday", "friday",
  "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december",
  "hi", "hello", "dear", "best", "kind", "warm", "regards", "thanks", "thank", "sincerely", "sir", "madam",
  "hr", "it", "eu",
];

/** After "… bei" in German, these are not an employer. */
export const GERMAN_AFTER_BEI: readonly string[] = ["ihnen", "ihrem", "ihren", "ihrer", "ihres", "bedarf", "interesse", "fragen", "gelegenheit", "der", "dem", "den"];

/** In a greeting, these capitalised words are not a person. */
export const GREETING_WORDS: readonly string[] = ["there", "sir", "madam", "damen", "herren", "und", "tag", "morgen", "team", "all"];
