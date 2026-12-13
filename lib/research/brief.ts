import { z } from "zod";
import { notInQuoteReasons, unsourcedReasons } from "../email/draftCheck";
import { countryName, industryName } from "../leads/display";
import type { Lead } from "../leads/types";
import { guessLanguage, quoteLanguage } from "./language";
import { findQuote, flat, type Refusal } from "./quote";
import type { Page, PageKind } from "./site";

// The call prep brief: what the company does, what may hurt them, five questions and two openers. Every fact carries a quote from
// their pages, which the quote check looks up; every sentence, the questions too, then goes through the claim checker of the email
// drafts (lib/email/draftCheck.ts), against their pages, the seller's description and the lead record. A fact's numbers and names
// must besides stand in its own quote, and every sentence is in English (PF-74). What fails is not shown. Pure.

const fact = z.strictObject({ text: z.string(), quote: z.string(), url: z.string() });

export const briefSchema = z.strictObject({
  whatTheyDo: z.array(fact),
  pains: z.array(fact),
  questions: z.array(z.string()),
  openers: z.array(fact),
});
export type BriefAnswer = z.infer<typeof briefSchema>;

/** `lang`: set when the quote is not in English. */
export type Fact = { text: string; quote: string; url: string; kind: PageKind; lang?: string };
export type Brief = { whatTheyDo: Fact[]; pains: Fact[]; questions: string[]; openers: Fact[] };

export const MOST = { whatTheyDo: 3, pains: 3, questions: 5, openers: 2 } as const;
const MAX_SENTENCE = 300;
/** Where one sentence ends and the next begins; not after a short form such as "e.g." or "Inc.". */
const SENTENCE_BREAK = /(?<=[.!?])(?<!\b(?:[Ee]\.g|[Ii]\.e|[Vv]s|[Ee]tc|[Ii]nc|[Ll]td|[Cc]o|[Cc]orp|[Dd]r|[Mm]r|[Mm]s|[Ss]t|[Aa]pprox|U\.S|U\.K)\.)\s+(?=[\p{Lu}\p{N}“"])/u;

/** Where two facts may be joined in one sentence. */
const JOIN = /,\s*(?:and\s+)?|;\s*|\s+and\s+/g;
const ADVERBS = "(?:(?:also|now|today|then|later|mainly|currently) )*";
const VERB = "(?:is|are|was|were|has|had|can|may|will|began|built|made|sold|grew|became|\\p{Ll}+(?:s|ed))(?![\\p{L}])";

/**
 * Whether a part of a sentence has a subject and a verb of its own, so that it can stand alone: "it started…", "TeamViewer
 * makes…". Capitals matter: "IT support" is not "it". Ours, and careful rather than clever: in doubt, the sentence stays whole.
 */
function fullFact(clause: string, companyName: string): boolean {
  const name = companyName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (
    new RegExp(`^(?:[Ii]t|[Tt]hey|[Ww]e) ${ADVERBS}\\p{Ll}+`, "u").test(clause) ||
    new RegExp(`^(?:${name}|[Tt]he (?:company|firm)|(?:[Ii]ts|[Tt]heir) \\p{L}+) ${ADVERBS}${VERB}`, "u").test(clause)
  );
}

const asSentence = (clause: string) => {
  const said = clause.trim().replace(/[.,;]+$/, "");
  return `${said.charAt(0).toUpperCase()}${said.slice(1)}.`;
};

/** PF-76: the facts one sentence joins, each as a sentence of its own; none when it is not two full facts or more. */
function joinedFacts(sentence: string, companyName: string): string[] {
  const parts: string[] = [];
  let start = 0;
  for (const join of sentence.matchAll(JOIN)) {
    const after = join.index + join[0].length;
    if (!fullFact(sentence.slice(start, join.index), companyName) || !fullFact(sentence.slice(after), companyName)) continue;
    parts.push(sentence.slice(start, join.index));
    start = after;
  }
  return parts.length ? [...parts, sentence.slice(start)].map(asSentence) : [];
}

export type BriefSources = { sellerDescription: string; lead: Lead };

function sourceText(pages: readonly Page[], { sellerDescription, lead }: BriefSources): string {
  const { company, person } = lead;
  return [
    ...pages.map((p) => p.text),
    sellerDescription,
    company.name,
    person.jobTitle,
    company.hqCity,
    company.hqCountry ? countryName(company.hqCountry) : null,
    company.industry ? industryName(company.industry) : null,
  ]
    .filter(Boolean)
    .join("\n");
}

/** `dropped`: one line for each sentence left out, saying why. For the owner's runs; the screen only counts them. */
export function checkBrief(answer: BriefAnswer, pages: readonly Page[], sources: BriefSources, refused: (refusal: Refusal) => void = () => {}): { brief: Brief | null; dropped: string[] } {
  const known = sourceText(pages, sources);
  const dropped: string[] = [];

  const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

  /** What is wrong with a sentence; nothing when it may be shown. With `quote`, its numbers and names must stand in it. */
  const problems = (sentence: string, quote?: string): string[] => {
    if (sentence.length > MAX_SENTENCE) return ["It is too long."];
    const language = guessLanguage(sentence);
    if (language && language !== "en") return ["It is not in English."];
    return [...unsourcedReasons(sentence, known), ...(quote === undefined ? [] : notInQuoteReasons(sentence, quote, sources.lead.company.name).map((reason) => `Against its own quote: ${reason}`))];
  };

  /** A sentence that may be shown; null (and noted) otherwise. */
  const clean = (text: string, quote?: string, refuse?: (rule: string, sentence: string) => void): string | null => {
    const sentence = oneLine(text);
    if (!sentence) return null;
    const reasons = problems(sentence, quote);
    if (!reasons.length) return sentence;
    dropped.push(`${sentence} — ${reasons.join(" ")}`);
    refuse?.(reasons.join(" "), sentence);
    return null;
  };
  const unique = <T>(items: T[], key: (item: T) => string, most: number): T[] => [...new Map(items.map((item) => [key(item), item])).values()].slice(0, most);

  /**
   * `bySentence` (PF-75, PF-76): each sentence stands or falls alone, and a sentence that fails but joins two full facts is judged
   * fact by fact, so one bad number does not take a good fact with it. Only for what the company does: in a pain or an opener a
   * later part leans on the one before it.
   */
  const facts = (given: BriefAnswer["pains"], most: number, part: Refusal["part"], bySentence = false): Fact[] =>
    unique(
      unique(given, (f) => flat(f.text), given.length).flatMap(({ text, quote, url }) => {
        const refuse = (rule: string, sentence: string) => refused({ part, quote, url, rule, sentence });
        const { page, why } = findQuote(quote, url, pages);
        if (!page) {
          dropped.push(`${text} — ${why}`);
          refuse(why, text);
          return [];
        }
        const each = (piece: string) => {
          const sentence = oneLine(piece);
          const joined = problems(sentence, quote).length ? joinedFacts(sentence, sources.lead.company.name) : [];
          return (joined.length ? joined : [sentence]).flatMap((fact) => clean(fact, quote, refuse) ?? []);
        };
        const sentence = bySentence ? text.split(SENTENCE_BREAK).flatMap(each).join(" ") : clean(text, quote, refuse);
        const lang = quoteLanguage(quote, page.lang);
        return sentence ? [{ text: sentence, quote: quote.trim(), url: page.url, kind: page.kind, ...(lang ? { lang } : {}) }] : [];
      }),
      (f) => flat(f.text),
      most,
    );

  const brief: Brief = {
    whatTheyDo: facts(answer.whatTheyDo, MOST.whatTheyDo, "what they do", true),
    pains: facts(answer.pains, MOST.pains, "pain"),
    questions: unique(
      unique(answer.questions, flat, answer.questions.length).flatMap((q) => clean(q) ?? []),
      flat,
      MOST.questions,
    ),
    openers: facts(answer.openers, MOST.openers, "opener"),
  };
  const anything = Object.values(brief).some((part) => part.length > 0);
  return { brief: anything ? brief : null, dropped };
}
