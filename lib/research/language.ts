// Which language a passage is in, told from its everyday little words (PF-74). CODE ONLY, and deliberately unsure: with fewer than
// two such words, or two languages level, the answer is "not known". Used to mark a quote that is not in English and to keep a
// brief's own sentences English. Pure; safe to load in the browser.

/** Words frequent in one language and rare in the others here; a word two of them share ("in", "den", "om") is left out. */
const MARKERS: Readonly<Record<string, string>> = {
  en: "the and of to for with our your are is we you they their this that from how what when who which can have has will more",
  de: "der das und mit für ist sie wir auf von zu zum zur im am ein eine nicht bei unsere unser ihre ihr als auch wie wer oder sind werden über dich sich dem des einer einem",
  sv: "och att för är vi ett med på till av det som inte vårt vår våra ditt kan har från eller",
  fr: "le la les des une est nous vous pour avec dans sur notre nos votre qui que pas plus aux du",
  es: "el los las una es para con por nuestro nuestra su sus que del al como más pero",
  nl: "het een van wij onze niet voor met zijn ook bij aan uit naar worden deze",
  it: "il gli della delle che per con sono nostro nostra una nel nella anche più",
};

const SETS = Object.entries(MARKERS).map(([language, words]) => [language, new Set(words.split(" "))] as const);

export function guessLanguage(text: string): string | null {
  const said = text.normalize("NFC").toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
  const [first, second] = SETS.map(([language, markers]) => ({ language, hits: said.filter((word) => markers.has(word)).length })).sort((a, b) => b.hits - a.hits);
  return first.hits >= 2 && first.hits > second.hits ? first.language : null;
}

/** The language to mark a quote with: its own when the words say, else its page's. Undefined for English and for "not known". */
export function quoteLanguage(quote: string, pageLang: string | undefined): string | undefined {
  const language = guessLanguage(quote) ?? pageLang;
  return language && language !== "en" ? language : undefined;
}
