import type { Page } from "./site";

// THE QUOTE CHECK (PF-73), never to be cut: a claim of the model is shown only when its quote stands, word for word, on the page
// it names. Capitals, the kind of quotation mark or dash, and white space may differ; no word may. Pure.

export const MIN_QUOTE = 12;
const MIN_WORDS = 3;
export const MAX_QUOTE = 300;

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
  const said = labels.map((label) => flat(label).replace(AROUND, "")).filter((label) => WORD.test(label));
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

/** The page a quote stands on, when it is the one named; null otherwise, and for a quote that is only a menu label. */
export function quoteOn(quote: string, url: string, pages: readonly Page[]): Page | null {
  if (quote.length > MAX_QUOTE * 2) return null;
  const words = flat(quote).replace(AROUND, "");
  if (words.length < MIN_QUOTE || words.length > MAX_QUOTE || words.split(" ").length < MIN_WORDS) return null;
  return pages.find((page) => sameAddress(page.url, url) && stands(words, flat(page.text)) && !onlyLabels(words, page.labels ?? [])) ?? null;
}
