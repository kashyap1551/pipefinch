import { guessLanguage } from "./language";

// The words and the links of a web page. No scripts are run. Written as one walk from the front to the end, with no pattern that
// could take longer than the page is long: the pages come from strangers. Pure; safe to load in the browser.

/** What stands inside these is not text a person reads. */
const UNREAD = new Set(["script", "style", "noscript", "template", "svg", "iframe", "head"]);
/** These start a new line. */
const BLOCKS = new Set(["p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "li", "ul", "ol", "br", "tr", "td", "th", "section", "article", "header", "footer", "nav", "main", "table", "blockquote", "dd", "dt", "body"]);

type Part = { text: string } | { tag: string; closing: boolean; attributes: string };

/** The page as text and tags, in order; comments and unread elements are left out. */
function* parts(html: string): Generator<Part> {
  const lower = html.toLowerCase();
  let at = 0;
  while (at < html.length) {
    const open = html.indexOf("<", at);
    if (open < 0) return void (yield { text: html.slice(at) });
    if (open > at) yield { text: html.slice(at, open) };
    if (html.startsWith("<!--", open)) {
      const end = html.indexOf("-->", open + 4);
      if (end < 0) return;
      at = end + 3;
      continue;
    }
    const close = html.indexOf(">", open + 1);
    if (close < 0) return;
    const inside = html.slice(open + 1, close);
    const found = /^(\/?)([a-zA-Z][a-zA-Z0-9-]*)/.exec(inside);
    at = close + 1;
    if (!found) continue;
    const tag = found[2].toLowerCase();
    const closing = found[1] === "/";
    if (!closing && UNREAD.has(tag) && !inside.endsWith("/")) {
      const end = lower.indexOf(`</${tag}`, at);
      if (end < 0) return;
      const after = html.indexOf(">", end);
      if (after < 0) return;
      at = after + 1;
      continue;
    }
    yield { tag, closing, attributes: inside.slice(found[0].length) };
  }
}

const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", bdquo: "„", ndash: "–", mdash: "—", hellip: "…",
  auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß", aring: "å", Aring: "Å", eacute: "é", egrave: "è", agrave: "à", copy: "©", reg: "®", euro: "€",
};

export function entities(text: string): string {
  return text.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (whole, name: string) => {
    if (name[0] !== "#") return NAMED[name] ?? whole;
    const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
    return code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff) ? String.fromCodePoint(code) : " ";
  });
}

const oneSpace = (text: string) => text.replace(/\s+/g, " ").trim();

/** The text a person would read, one block to a line. */
export function pageText(html: string): string {
  let text = "";
  for (const part of parts(html)) text += "text" in part ? part.text.replace(/\s+/g, " ") : BLOCKS.has(part.tag) ? "\n" : " ";
  return entities(text)
    .split("\n")
    .map(oneSpace)
    .filter(Boolean)
    .join("\n");
}

/** The language the page declares (<html lang="de-DE">: "de"), else the one its words show. Undefined when neither says. */
export function pageLanguage(html: string, text: string): string | undefined {
  for (const part of parts(html)) {
    if ("text" in part || part.tag !== "html") continue;
    const declared = /(?:^|\s)lang\s*=\s*["']?([a-zA-Z]{2,3})(?![a-zA-Z])/.exec(part.attributes.slice(0, 2000))?.[1];
    if (declared) return declared.toLowerCase();
    break;
  }
  return guessLanguage(text) ?? undefined;
}

/** The page's title and its first main heading: what the page says it is. */
export function headingOf(html: string): string {
  const title = /<title[^>]{0,500}>([^<]{0,300})/i.exec(html)?.[1] ?? "";
  let heading = "";
  let inside = false;
  for (const part of parts(html)) {
    if ("text" in part) {
      if (inside && heading.length < 300) heading += part.text;
    } else if (part.tag === "h1") {
      if (part.closing) break;
      inside = true;
    }
  }
  return oneSpace(entities(`${title}\n${heading}`));
}

export type Labels = { /** What stands in a menu or navigation: every piece of text, and every link and button. */ menu: string[]; /** The words of every link and button. */ links: string[] };

const MENU_TAGS = new Set(["nav", "menu"]);
const MENU_ROLE = /(?:^|\s)role\s*=\s*["']?(navigation|menu|menubar|menuitem)(?![a-z])/i;

/** PF-75: the words of a page that are labels to press, not something the company says. */
export function labelsOf(html: string): Labels {
  const menu: string[] = [];
  const links: string[] = [];
  /** The menu we are inside, and how many of its own tag are open in it. */
  let zone: { tag: string; depth: number } | null = null;
  let label: string | null = null;
  const keep = () => {
    const said = label === null ? "" : oneSpace(entities(label));
    label = null;
    if (!said) return;
    links.push(said);
    if (zone) menu.push(said);
  };
  for (const part of parts(html)) {
    if ("text" in part) {
      if (label !== null && label.length < 200) label += part.text;
      const said = zone ? oneSpace(entities(part.text)) : "";
      if (said) menu.push(said);
      continue;
    }
    const pressed = part.tag === "a" || part.tag === "button";
    if (pressed) {
      keep();
      if (!part.closing) label = "";
    } else if (label !== null) label += " ";
    if (zone && part.tag === zone.tag) {
      zone.depth += part.closing ? -1 : 1;
      if (zone.depth === 0) zone = null;
    } else if (!zone && !part.closing && !part.attributes.endsWith("/") && (MENU_TAGS.has(part.tag) || MENU_ROLE.test(part.attributes.slice(0, 2000)))) {
      zone = { tag: part.tag, depth: 1 };
    }
  }
  keep();
  return { menu, links };
}

export type Link = { url: string; words: string };

const HREF = /(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i;

/** Every link, as a full address without its "#" part, with the words on it; each address once. */
export function linksOf(html: string, base: URL): Link[] {
  const links = new Map<string, string>();
  let href: string | null = null;
  let words = "";
  const keep = () => {
    if (href === null) return;
    try {
      const url = new URL(entities(href).trim(), base);
      url.hash = "";
      if (!links.has(url.href)) links.set(url.href, oneSpace(entities(words)));
    } catch {
      // not an address
    }
    href = null;
  };
  for (const part of parts(html)) {
    if ("text" in part) {
      if (href !== null && words.length < 200) words += part.text;
    } else if (part.tag === "a") {
      keep();
      const found = part.closing ? null : HREF.exec(part.attributes.slice(0, 2000));
      if (found) {
        href = found[1] ?? found[2] ?? found[3];
        words = "";
      }
    } else if (href !== null) words += " ";
  }
  keep();
  return [...links].map(([url, said]) => ({ url, words: said }));
}
