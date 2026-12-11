import { z } from "zod";
import { unsourcedReasons } from "../email/draftCheck";
import { countryName, industryName } from "../leads/display";
import type { Lead } from "../leads/types";
import { flat, quoteOn } from "./quote";
import type { Page, PageKind } from "./site";

// The call prep brief: what the company does, what may hurt them, five questions and two openers. Every fact carries a quote from
// their pages, which the quote check looks up; every sentence, the questions too, then goes through the claim checker of the email
// drafts (lib/email/draftCheck.ts), against their pages, the seller's description and the lead record. What fails is not shown. Pure.

const fact = z.strictObject({ text: z.string(), quote: z.string(), url: z.string() });

export const briefSchema = z.strictObject({
  whatTheyDo: z.array(fact),
  pains: z.array(fact),
  questions: z.array(z.string()),
  openers: z.array(fact),
});
export type BriefAnswer = z.infer<typeof briefSchema>;

export type Fact = { text: string; quote: string; url: string; kind: PageKind };
export type Brief = { whatTheyDo: Fact[]; pains: Fact[]; questions: string[]; openers: Fact[] };

export const MOST = { whatTheyDo: 3, pains: 3, questions: 5, openers: 2 } as const;
const MAX_SENTENCE = 300;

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

  /** A sentence that may be shown; null (and noted) otherwise. */
  const clean = (text: string): string | null => {
    const sentence = text.replace(/\s+/g, " ").trim();
    if (!sentence) return null;
    const reasons = sentence.length > MAX_SENTENCE ? ["It is too long."] : unsourcedReasons(sentence, known);
    if (reasons.length) dropped.push(`${sentence} — ${reasons.join(" ")}`);
    return reasons.length ? null : sentence;
  };
  const unique = <T>(items: T[], key: (item: T) => string, most: number): T[] => [...new Map(items.map((item) => [key(item), item])).values()].slice(0, most);

  const facts = (given: BriefAnswer["pains"], most: number): Fact[] =>
    unique(
      unique(given, (f) => flat(f.text), given.length).flatMap(({ text, quote, url }) => {
        const page = quoteOn(quote, url, pages);
        if (!page) {
          dropped.push(`${text} — Its quote is not on the page it names.`);
          return [];
        }
        const sentence = clean(text);
        return sentence ? [{ text: sentence, quote: quote.trim(), url: page.url, kind: page.kind }] : [];
      }),
      (f) => flat(f.text),
      most,
    );

  const brief: Brief = {
    whatTheyDo: facts(answer.whatTheyDo, MOST.whatTheyDo),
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
