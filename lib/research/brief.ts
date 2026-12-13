import { z } from "zod";
import { notInQuoteReasons, unsourcedReasons } from "../email/draftCheck";
import { countryName, industryName } from "../leads/display";
import type { Lead } from "../leads/types";
import { guessLanguage, quoteLanguage } from "./language";
import { flat, quoteOn } from "./quote";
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
export function checkBrief(answer: BriefAnswer, pages: readonly Page[], sources: BriefSources): { brief: Brief | null; dropped: string[] } {
  const known = sourceText(pages, sources);
  const dropped: string[] = [];

  /** A sentence that may be shown; null (and noted) otherwise. With `quote`, its numbers and names must stand in it. */
  const clean = (text: string, quote?: string): string | null => {
    const sentence = text.replace(/\s+/g, " ").trim();
    if (!sentence) return null;
    const language = guessLanguage(sentence);
    const reasons =
      sentence.length > MAX_SENTENCE
        ? ["It is too long."]
        : language && language !== "en"
          ? ["It is not in English."]
          : [...unsourcedReasons(sentence, known), ...(quote === undefined ? [] : notInQuoteReasons(sentence, quote, sources.lead.company.name).map((reason) => `Against its own quote: ${reason}`))];
    if (reasons.length) dropped.push(`${sentence} — ${reasons.join(" ")}`);
    return reasons.length ? null : sentence;
  };
  const unique = <T>(items: T[], key: (item: T) => string, most: number): T[] => [...new Map(items.map((item) => [key(item), item])).values()].slice(0, most);

  /**
   * `bySentence` (PF-75): each sentence stands or falls alone, so one bad number does not take a good fact with it. Only for what
   * the company does: in a pain or an opener a later sentence leans on the one before it.
   */
  const facts = (given: BriefAnswer["pains"], most: number, bySentence = false): Fact[] =>
    unique(
      unique(given, (f) => flat(f.text), given.length).flatMap(({ text, quote, url }) => {
        const page = quoteOn(quote, url, pages);
        if (!page) {
          dropped.push(`${text} — Its quote is not on the page it names, or is only a menu label.`);
          return [];
        }
        const sentence = bySentence ? text.split(SENTENCE_BREAK).flatMap((part) => clean(part, quote) ?? []).join(" ") : clean(text, quote);
        const lang = quoteLanguage(quote, page.lang);
        return sentence ? [{ text: sentence, quote: quote.trim(), url: page.url, kind: page.kind, ...(lang ? { lang } : {}) }] : [];
      }),
      (f) => flat(f.text),
      most,
    );

  const brief: Brief = {
    whatTheyDo: facts(answer.whatTheyDo, MOST.whatTheyDo, true),
    pains: facts(answer.pains, MOST.pains),
    questions: unique(
      unique(answer.questions, flat, answer.questions.length).flatMap((q) => clean(q) ?? []),
      flat,
      MOST.questions,
    ),
    openers: facts(answer.openers, MOST.openers),
  };
  const anything = Object.values(brief).some((part) => part.length > 0);
  return { brief: anything ? brief : null, dropped };
}
