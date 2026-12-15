import { z } from "zod";
import { quoteLanguage } from "./language";
import { findQuote, flat, type JobLine, type Refusal } from "./quote";
import type { Page, PageKind } from "./site";

// The reasons to call ("why now"), as the model gives them and as our code keeps them. The model only reads: what is shown is our
// own name for the kind, the company's own words, and the page they are on. Pure.

export const SIGNAL_TYPES = ["hiring_sales", "hiring", "new_product", "expansion", "funding", "new_leader", "partnership", "other"] as const;
export type SignalType = (typeof SIGNAL_TYPES)[number];

export const signalsSchema = z.strictObject({
  signals: z.array(z.strictObject({ type: z.enum(SIGNAL_TYPES), quote: z.string(), url: z.string() })),
});
export type SignalsAnswer = z.infer<typeof signalsSchema>;

/** The kinds that are a reason to call now (PF-74). "other" is the model's place for the rest, and is never shown. */
export type ReasonType = Exclude<SignalType, "other">;
/** `lang`: set when the quote is not in English. */
export type Signal = { type: ReasonType; quote: string; url: string; kind: PageKind; lang?: string };

export const MAX_SIGNALS = 6;

const HIRING = /hiring|\bjoin\b|looking for|we are seeking|open (role|position)|vacanc|\bapply\b|express interest|bewerb|recruit|\bsuchen\b|\bstelle\b|verstärk|\bsöker\b|anställ/;
const SALES = /\bsales\b|account (executive|manager)|business development|\bsdrs?\b|\bbdrs?\b|vertrieb|verkauf|säljare|försälj/;

/**
 * A role's title (PF-74): "See open positions" or "Join our team" say nothing about who is wanted. English, German (also as the
 * end of a compound), Swedish, and the mark German job adverts carry, "(m/w/d)". Ours, and not complete.
 */
const ROLE_TITLE = new RegExp(
  [
    "(?<!\\p{L})(manager|director|representative|rep|executive|engineer|developer|designer|analyst|consultant|specialist|coordinator|dispatcher|driver|planner|technician|mechanic|accountant|recruiter|administrator|assistant|associate|officer|architect|scientist|supervisor|operator|intern|apprentice|controller|buyer|clerk|writer|marketer|strategist|sdr|bdr|team lead|tech lead)s?(?!\\p{L})",
    "(?<!\\p{L})head of (?!the(?!\\p{L}))\\p{L}+",
    "(manager|berater|entwickler|ingenieur|fahrer|disponent|mechaniker|techniker|kaufmann|kauffrau|kaufleute|leiter|referent|sachbearbeiter|verkäufer|werkstudent|praktikant|auszubildende|azubi|buchhalter|monteur|elektriker)(in|innen|n|en|s)?(?!\\p{L})",
    "\\p{L}mitarbeiter(in|innen|n)?(?!\\p{L})",
    "(?<!\\p{L})(säljare|utvecklare|ingenjör|chaufför|konsult|tekniker|projektledare)",
    "\\((?:[mwfdx]|gn)(?:\\s*[/|]\\s*[mwfdxi])+\\)|\\(all genders\\)",
  ].join("|"),
  "u",
);

/** What a job's line says to the reader who wants it (PF-85): "Apply", "Express interest", "Jetzt bewerben", "Ansök". */
const JOB_ACTION = /\bapply\b|express interest|bewerb|\bansök/;

/**
 * PF-85: an open job's line. A role's title, and either the careers page, or the line itself or the menu entry that holds it says
 * to apply. "See open positions" and "Join our team" hold no role's title, and a role's name that only sits in a menu says nothing
 * of being open: both stay refused.
 */
export const jobLine: JobLine = (words, page) => {
  if (!ROLE_TITLE.test(words)) return false;
  if (page.kind === "careers" || JOB_ACTION.test(words)) return true;
  return (page.labels ?? []).some((label) => {
    const line = flat(label);
    return line.includes(words) && JOB_ACTION.test(line);
  });
};

/** Words one of which a quote must hold to count as this kind (English, German, Swedish). Ours, and not complete. */
const KIND_WORDS: Record<Exclude<ReasonType, "hiring" | "hiring_sales">, RegExp> = {
  // PF-77: "… ist da" ("is here") and "jetzt verfügbar"; "Neu:" counts through "neu". "Wir sind da für Sie", "da, wenn …" and "da, um …" are no launch.
  new_product: /\bnew\b|launch|(?<![\p{L}\p{N}])v\d+(?:\.\d+)+(?![\p{L}\p{N}])|changelog|now (?:supports|lets|offers|includes|adds)|just (?:shipped|added|released|launched)|rolled out|rolling out|rolls out|introduc|announc|now available|releas|unveil|\bneu|vorgestellt|lanser|\bny[ta]?\b|jetzt verfügbar|(?<!\p{L})(?:ist|sind) da(?!\p{L}|,? (?:für|um|wenn)(?!\p{L}))/u,
  expansion: /expan|open(ed|ing|s)?\b|new (office|warehouse|site|location|facility|depot|market|plant|terminal|branch|hub)|eröffn|standort|öppna/,
  funding: /\brais(ed|es|ing)\b|funding|\binvest|series [a-e]\b|financing|finanzierung|finansier/,
  new_leader: /appoint|joins (us )?as|joined (us )?as|\bnamed\b|\bnew (ceo|cfo|coo|cto|chief|head|vp|vice president|director|president|managing)|welcom|ernannt|neue[rn]? (geschäftsführer|leiter)|ny (vd|chef)/,
  partnership: /partner|team(s|ed|ing)? up|collaborat|joint|kooper|samarbet/,
};

/** A connection with another tool (PF-75): "integrates with", "connect X to your account", "now works with". English, German, Swedish. */
const INTEGRATION = /(?<!\p{L})(integrat(es|ed|ion|ions)? (with|for|mit)|connects? .{1,80}? to (your|the|their|our)|now (works|connects|syncs) with|schnittstelle (zu|für)|anbindung an|integrerar? med)(?!\p{L})/u;
/** A list of everything they work with is not news. */
const CATALOGUE = /(\d[\d.,]*\+?|hundreds of|thousands of|dozens of|many) *(other |more )?(tools|apps|integrations|services|anwendungen)/;

/** PF-85: "Connect <product> to <a named tool>": the instruction text says it counts, so the code does too. The tool's name is capitalised. */
const CONNECT_NAMED = /(?<!\p{L})[Cc]onnects? .{0,80}? to \p{Lu}/u;
/** PF-85: "<name> is now in the <company> App Store" (or marketplace, directory): a listing. */
const LISTED = /^(.{1,60}?) (?:is|are) now (?:in|on|available (?:in|on)) the .{0,60}?(?:app store|marketplace|directory|integrations)/i;

/** A new connection: the words say so, and name something that is neither the company nor the sentence's first word. */
function newIntegration(quote: string, companyName: string): boolean {
  const words = flat(quote);
  if (CATALOGUE.test(words)) return false;
  const own = new Set(flat(companyName).split(" "));
  const subject = LISTED.exec(quote.trim())?.[1];
  // A listing of someone else's product in the company's own store; the company's own listing is no news.
  if (subject !== undefined && !flat(subject).split(" ").every((word) => own.has(word))) return true;
  if (!INTEGRATION.test(words) && !CONNECT_NAMED.test(quote)) return false;
  return quote
    .split(/[^\p{L}\p{N}-]+/u)
    .filter(Boolean)
    .slice(1)
    .some((word) => /^\p{Lu}/u.test(word) && !own.has(word.toLowerCase()));
}

/**
 * The kind the company's own words bear out; null when they are no reason to call now. A job needs a role's title, and the
 * careers page or a word for hiring. A job that is not in sales stays a reason under its own name.
 */
function borneOut(type: SignalType, quote: string, page: Page, companyName: string): ReasonType | null {
  const words = flat(quote);
  if (type === "other") return null;
  if (type === "hiring" || type === "hiring_sales") {
    if (!ROLE_TITLE.test(words) || !(page.kind === "careers" || HIRING.test(words) || jobLine(words, page))) return null;
    return type === "hiring_sales" && SALES.test(words) ? "hiring_sales" : "hiring";
  }
  if (KIND_WORDS[type].test(words)) return type;
  // A launch or a new integration is something new, under whichever of the two names the model gave it (PF-75).
  return (type === "new_product" || type === "partnership") && newIntegration(quote, companyName) ? "new_product" : null;
}

/** Why words that are on the page are no reason to call now, in the owner's run's words. */
function whyNoReason(type: SignalType, quote: string): string {
  if (type === "other") return "It is not a reason to call now (kind \"other\").";
  if (type === "hiring" || type === "hiring_sales") return ROLE_TITLE.test(flat(quote)) ? "Neither the careers page nor a word for hiring." : "A hiring reason needs a role's title.";
  return `No word in the quote for its kind (${type}), so it is not a reason to call now.`;
}

/**
 * Only reasons to call now whose quote stands on the page they name, each passage once. `dropped` counts those whose quote did
 * not; one that is no reason to call now is left out without being counted, since its source is not what is wrong with it.
 */
export function checkSignals(answer: SignalsAnswer, pages: readonly Page[], companyName = "", refused: (refusal: Refusal) => void = () => {}): { signals: Signal[]; dropped: number } {
  const signals: Signal[] = [];
  const seen = new Set<string>();
  let dropped = 0;
  for (const { type, quote, url } of answer.signals) {
    const refuse = (rule: string) => refused({ part: "reason to call", quote, url, rule });
    const { page, why } = findQuote(quote, url, pages, type === "hiring" || type === "hiring_sales" ? jobLine : undefined);
    if (!page) {
      dropped++;
      refuse(why);
      continue;
    }
    const reason = borneOut(type, quote, page, companyName);
    const key = flat(quote);
    if (!reason) refuse(whyNoReason(type, quote));
    else if (seen.has(key)) refuse("The same passage is listed already.");
    else if (signals.length >= MAX_SIGNALS) refuse(`More than ${MAX_SIGNALS} reasons.`);
    if (!reason || seen.has(key) || signals.length >= MAX_SIGNALS) continue;
    seen.add(key);
    const lang = quoteLanguage(quote, page.lang);
    signals.push({ type: reason, quote: quote.trim(), url: page.url, kind: page.kind, ...(lang ? { lang } : {}) });
  }
  return { signals, dropped };
}
