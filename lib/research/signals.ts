import { z } from "zod";
import { flat, quoteOn } from "./quote";
import type { Page, PageKind } from "./site";

// The reasons to call ("why now"), as the model gives them and as our code keeps them. The model only reads: what is shown is our
// own name for the kind, the company's own words, and the page they are on. Pure.

export const SIGNAL_TYPES = ["hiring_sales", "hiring", "new_product", "expansion", "funding", "new_leader", "partnership", "other"] as const;
export type SignalType = (typeof SIGNAL_TYPES)[number];

export const signalsSchema = z.strictObject({
  signals: z.array(z.strictObject({ type: z.enum(SIGNAL_TYPES), quote: z.string(), url: z.string() })),
});
export type SignalsAnswer = z.infer<typeof signalsSchema>;

export type Signal = { type: SignalType; quote: string; url: string; kind: PageKind };

export const MAX_SIGNALS = 6;

const HIRING = /hiring|\bjoin\b|looking for|we are seeking|open (role|position)|vacanc|\bapply\b|recruit|\bsuchen\b|\bstelle\b|verstärk|\bsöker\b|anställ/;
const SALES = /\bsales\b|account (executive|manager)|business development|\bsdrs?\b|\bbdrs?\b|vertrieb|verkauf|säljare|försälj/;

/** Words one of which a quote must hold to count as this kind (English, German, Swedish). Ours, and not complete. */
const KIND_WORDS: Record<Exclude<SignalType, "other" | "hiring" | "hiring_sales">, RegExp> = {
  new_product: /\bnew\b|launch|introduc|announc|now available|releas|unveil|\bneu|vorgestellt|lanser|\bny[ta]?\b/,
  expansion: /expan|open(ed|ing|s)?\b|new (office|warehouse|site|location|facility|depot|market|plant|terminal|branch|hub)|eröffn|standort|öppna/,
  funding: /\brais(ed|es|ing)\b|funding|\binvest|series [a-e]\b|financing|finanzierung|finansier/,
  new_leader: /appoint|joins (us )?as|joined (us )?as|\bnamed\b|\bnew (ceo|cfo|coo|cto|chief|head|vp|vice president|director|president|managing)|welcom|ernannt|neue[rn]? (geschäftsführer|leiter)|ny (vd|chef)/,
  partnership: /partner|team(s|ed|ing)? up|collaborat|joint|kooper|samarbet/,
};

/** Whether the company's own words bear the model's kind out. A job advert on the careers page needs no word for hiring. */
function borneOut(type: SignalType, quote: string, kind: PageKind): boolean {
  const words = flat(quote);
  if (type === "other") return true;
  if (type === "hiring") return kind === "careers" || HIRING.test(words);
  if (type === "hiring_sales") return SALES.test(words) && (kind === "careers" || HIRING.test(words));
  return KIND_WORDS[type].test(words);
}

/** Only reasons whose quote stands on the page they name, each passage once. `dropped` counts those whose quote did not. */
export function checkSignals(answer: SignalsAnswer, pages: readonly Page[]): { signals: Signal[]; dropped: number } {
  const signals: Signal[] = [];
  const seen = new Set<string>();
  let dropped = 0;
  for (const { type, quote, url } of answer.signals) {
    const page = quoteOn(quote, url, pages);
    if (!page) {
      dropped++;
      continue;
    }
    const key = flat(quote);
    if (seen.has(key) || signals.length >= MAX_SIGNALS) continue;
    seen.add(key);
    signals.push({ type: borneOut(type, quote, page.kind) ? type : "other", quote: quote.trim(), url: page.url, kind: page.kind });
  }
  return { signals, dropped };
}
