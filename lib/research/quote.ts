import type { Page } from "./site";

// THE QUOTE CHECK (PF-73), never to be cut: a claim of the model is shown only when its quote stands, word for word, on the page
// it names. Capitals, the kind of quotation mark or dash, and white space may differ; no word may. Pure.

export const MIN_QUOTE = 12;
const MIN_WORDS = 3;
export const MAX_QUOTE = 300;
/** PF-76: menu text of more words than this is a headline or a sentence, and may be quoted. */
export const MOST_LABEL_WORDS = 8;

/** A quote a run refused, and the rule that refused it (PF-76): kept for the owner's own runs, so that a loss can be explained. */
export type Refusal = { part: "reason to call" | "what they do" | "pain" | "opener"; quote: string; url: string; rule: string; /** The brief's sentence that rested on the quote. */ sentence?: string };

export const flat = (text: string): string =>
  text
    .normalize("NFKC")
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/[“”„‟«»″]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** What a model may put around a quote: quotation marks and punctuation. Neither is a word. */
const AROUND = /^[\s"'.,;:!?…-]+|[\s"'.,;:!?…-]+$/g;

const WORD = /[\p{L}\p{N}]/u;

export const TOO_LONG = "The quote is longer than a passage.";

/** PF-77: where a long quote may be cut: the end of a sentence (not after a short form) or of a clause. */
const BREAK = /(?<=[.!?])(?<!(?<!\p{L})(?:z\.B|d\.h|u\.a|e\.g|i\.e|Nr|ca|Dr|St|Inc|Ltd|Co)\.)\s+(?=[\p{Lu}\p{N}“„"])|(?<=[,;:])\s+|\s+[-–—]\s+/gu;

/** PF-77: every run of neighbouring sentences and clauses of a quote, as it is written there, shortest first. */
export function partsOf(quote: string): string[] {
  const starts = [0];
  const ends: number[] = [];
  for (const at of quote.matchAll(BREAK)) {
    ends.push(at.index);
    starts.push(at.index + at[0].length);
  }
  ends.push(quote.length);
  return starts
    .flatMap((start, from) => ends.slice(from).map((end) => quote.slice(start, end).replace(/[\s,;:–—-]+$/, "").trim()))
    .sort((a, b) => a.length - b.length);
}

/** Whether the words stand in the text as whole words: not starting or ending inside one. */
function stands(words: string, text: string): boolean {
  for (let at = text.indexOf(words); at >= 0; at = text.indexOf(words, at + 1)) {
    const before = text[at - 1] ?? "";
    const after = text[at + words.length] ?? "";
    if (!WORD.test(before) && !WORD.test(after)) return true;
  }
  return false;
}

const sameAddress = (a: string, b: string) => a.replace(/\/$/, "") === b.replace(/\/$/, "");

/**
 * PF-75: whether the words are only what a page's menus and buttons say: a part of one label, or several labels read one after
 * another. A sentence that merely holds a menu's words is not.
 */
function onlyLabels(words: string, labels: readonly string[]): boolean {
  const short = (text: string) => text.split(" ").length <= MOST_LABEL_WORDS;
  if (!short(words)) return false;
  const said = labels.map((label) => flat(label).replace(AROUND, "")).filter((label) => WORD.test(label) && short(label));
  if (said.some((label) => stands(words, label))) return true;
  let rest = ` ${words} `;
  for (const label of said.sort((a, b) => b.length - a.length)) {
    while (stands(label, rest)) rest = without(rest, label);
  }
  return !WORD.test(rest);
}

/** The text with the first place the words stand as whole words blanked. */
function without(text: string, words: string): string {
  for (let at = text.indexOf(words); at >= 0; at = text.indexOf(words, at + 1)) {
    if (!WORD.test(text[at - 1] ?? "") && !WORD.test(text[at + words.length] ?? "")) return `${text.slice(0, at)} ${text.slice(at + words.length)}`;
  }
  return text;
}

export type Found = { page: Page; why?: undefined } | { page: null; why: string };

/**
 * PF-85: whether the words are an open job's line on the page (a job's title is its quote, and the line is a list entry, so
 * it is also a "label"). Given only for a hiring reason; any other quote keeps the menu rule. The words are flattened, as `flat` does.
 */
export type JobLine = (words: string, page: Page) => boolean;

/** The page a quote stands on, when it is the one named; else why it is refused. `jobLine`: PF-85, see above; a job's title may be two words. */
export function findQuote(quote: string, url: string, pages: readonly Page[], jobLine?: JobLine): Found {
  const no = (why: string): Found => ({ page: null, why });
  const words = flat(quote).replace(AROUND, "");
  if (quote.length > MAX_QUOTE * 2 || words.length > MAX_QUOTE) return no(TOO_LONG);
  const tooShort = "The quote is too short to show anything.";
  const fewWords = words.split(" ").length < MIN_WORDS;
  if (words.length < MIN_QUOTE || (fewWords && !jobLine)) return no(tooShort);
  const named = pages.filter((page) => sameAddress(page.url, url));
  if (!named.length) return no("The page it names was not read.");
  const holds = named.filter((page) => stands(words, flat(page.text)));
  if (!holds.length) return no("The quote is not on the page it names.");
  const page = holds.find((held) => (jobLine?.(words, held) ?? false) || (!fewWords && !onlyLabels(words, held.labels ?? [])));
  if (page) return { page };
  return no(fewWords ? tooShort : `The quote is only a menu label (${MOST_LABEL_WORDS} words or fewer).`);
}

/** PF-77: whether the words, however many, stand on the page they name. For a long quote, before a part of it is taken. */
export function onNamedPage(quote: string, url: string, pages: readonly Page[]): boolean {
  const words = flat(quote).replace(AROUND, "");
  return pages.some((page) => sameAddress(page.url, url) && stands(words, flat(page.text)));
}

/** The page a quote stands on, when it is the one named; null otherwise, and for a quote that is only a menu label. */
export const quoteOn = (quote: string, url: string, pages: readonly Page[]): Page | null => findQuote(quote, url, pages).page;
