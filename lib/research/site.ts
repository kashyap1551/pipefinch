import { companyHost, onSite } from "./address";
import { headingOf, labelsOf, linksOf, pageLanguage, pageText, type Labels, type Link } from "./html";
import { MOST_LABEL_WORDS } from "./quote";
import { allows, parseRobots, type Rules } from "./robots";

// Reading up to five public pages of a company's OWN website: the home page, and from its links one page each about the company,
// its product, its jobs and its news. robots.txt comes first (RFC 9309). No network of its own: the reader is handed in
// (lib/research/net.ts on the server, saved pages for the demo and the tests). Pure; safe to load in the browser.

/** The name a site's robots.txt can speak to, and what we call ourselves: the owner's choice, with where to read about it and whom to write to. */
export const ROBOT_NAME = "PipefinchResearchBot";
export const USER_AGENT = `${ROBOT_NAME}/1.0 (+https://pipefinch.vercel.app; contact@chinmaykashyap.com)`;

export const MAX_PAGES = 5;
/** 1.5 MB: many home pages are over half a megabyte, with the links to "About" and "Careers" at the bottom. What the AI reads is capped by MAX_PAGE_CHARACTERS. */
export const MAX_PAGE_BYTES = 1_500_000;
/** RFC 9309: at least 500 KiB of a robots.txt is read. */
const MAX_ROBOTS_BYTES = 512_000;
export const MAX_PAGE_CHARACTERS = 12_000;
const TIMEOUT_MS = 6000;
/** Everything together. */
const DEADLINE_MS = 20_000;
/** Under this much text in all, there is nothing worth asking the AI about. */
export const MIN_TEXT = 200;
const MIN_PAGE_TEXT = 40;
const MAX_REDIRECTS = 3;
const MAX_ROBOTS_REDIRECTS = 5;

export type Fetched = { status: number; contentType: string; body: string; location?: string };
export type Get = (url: URL, limits: { timeoutMs: number; maxBytes: number }) => Promise<Fetched>;

export const PAGE_KINDS = ["home", "about", "product", "careers", "news"] as const;
export type PageKind = (typeof PAGE_KINDS)[number];
/** `lang`: the page's language, "de" and so on; absent when neither the page nor its words say (PF-74). */
export type Page = { url: string; kind: PageKind; text: string; lang?: string; /** Words of menus and buttons: never a quote (PF-75). */ labels?: string[] };

export type SiteFailure = "unreachable" | "forbidden" | "empty";
export type SiteRead = { ok: true; pages: Page[] } | { ok: false; why: SiteFailure };

/** Words that mark a page of each kind, in the address or on the link (English, German, Swedish). */
const KIND_WORDS: Record<Exclude<PageKind, "home">, readonly string[]> = {
  about: ["about", "about-us", "company", "who-we-are", "our-story", "ueber-uns", "uber-uns", "über-uns", "unternehmen", "om-oss"],
  product: ["product", "products", "services", "solutions", "platform", "what-we-do", "produkte", "leistungen", "loesungen", "lösungen", "produkter", "tjanster", "tjänster"],
  careers: ["careers", "career", "jobs", "join-us", "work-with-us", "karriere", "stellen", "stellenangebote", "jobb", "lediga-tjanster"],
  news: ["news", "newsroom", "press", "blog", "updates", "aktuelles", "neuigkeiten", "presse", "nyheter"],
};

const NOT_A_PAGE = /\.(pdf|jpe?g|png|gif|webp|svg|zip|docx?|xlsx?|pptx?|mp4|ics|xml|json)$/i;

/** A part of an address that names a list of things, not the product: PF-73 read Typeform's page of templates as its product page. */
const LISTING_PART = /template|vorlage|^(category|categories|kategorien?|tags?|gallery|marketplace|integrations|add-?ons)$/;
/** A title or main heading that says the same. */
const LISTING_HEADING = /\btemplates?\b|vorlage/i;
/** A product page that turns out to be a list is passed over for the next best; no more than this many are opened. */
const PRODUCT_TRIES = 3;

function segments(url: URL): string[] {
  try {
    return decodeURIComponent(url.pathname).toLowerCase().split("/").filter(Boolean).map((part) => part.replace(/\.(html?|php|aspx?)$/, ""));
  } catch {
    return [];
  }
}

/**
 * For each kind, the links that look most like it, best first: the shortest path, then the word that stands earlier in its list
 * ("news" before "blog"). No link is one kind's first choice twice. A list of templates and the like is no product page.
 */
function choose(links: readonly Link[], host: string, home: string): { urls: URL[]; kind: PageKind }[] {
  const candidates = links.flatMap(({ url, words }) => {
    const parsed = new URL(url);
    return onSite(parsed, host) && parsed.href !== home && parsed.pathname !== "/" && !NOT_A_PAGE.test(parsed.pathname) ? [{ url: parsed, said: words.toLowerCase().replace(/\s+/g, "-") }] : [];
  });
  const taken = new Set<string>();
  return (Object.keys(KIND_WORDS) as (keyof typeof KIND_WORDS)[]).flatMap((kind) => {
    /** Where the link's best word stands in the list of its kind; Infinity when it has none. */
    const rank = ({ url, said }: (typeof candidates)[number]) => Math.min(Infinity, ...[said, ...segments(url)].map((word) => KIND_WORDS[kind].indexOf(word)).filter((at) => at >= 0));
    const found = candidates
      .filter((c) => !taken.has(c.url.href) && rank(c) < Infinity && !(kind === "product" && segments(c.url).some((part) => LISTING_PART.test(part))))
      .sort((a, b) => segments(a.url).length - segments(b.url).length || rank(a) - rank(b) || a.url.href.localeCompare(b.url.href))
      .slice(0, kind === "product" ? PRODUCT_TRIES : 1);
    if (!found.length) return [];
    taken.add(found[0].url.href);
    return [{ urls: found.map((c) => c.url), kind }];
  });
}

const isRedirect = (status: number) => [301, 302, 303, 307, 308].includes(status);

const nextHop = (from: URL, location: string): URL | null => {
  try {
    return new URL(location, from);
  } catch {
    return null;
  }
};

/**
 * Gives each page its labels: its menus', and the short links and buttons it shares with another page read, which are a menu's or
 * a footer's entries whatever they are built of. The quote check refuses only the short ones (lib/research/quote.ts).
 */
function labelPages(pages: readonly Page[], found: ReadonlyMap<Page, Labels>): void {
  const short = (words: string) => words.split(" ").length <= MOST_LABEL_WORDS;
  const onPages = new Map<string, number>();
  for (const page of pages) {
    for (const words of new Set(found.get(page)?.links.filter(short).map((w) => w.toLowerCase()))) onPages.set(words, (onPages.get(words) ?? 0) + 1);
  }
  for (const page of pages) {
    const { menu = [], links = [] } = found.get(page) ?? {};
    const labels = [...new Set([...menu, ...links.filter((words) => (onPages.get(words.toLowerCase()) ?? 0) > 1)])];
    if (labels.length) page.labels = labels;
  }
}

/** Thrown inside readSite only: the site's rules say no. */
const FORBIDDEN = Symbol("forbidden");

/** `limit`: how many pages in all, the home page included (PF-83: the user's own website is read for 3). */
export async function readSite(host: string, get: Get, now: () => number = Date.now, limit: number = MAX_PAGES): Promise<SiteRead> {
  const until = now() + DEADLINE_MS;
  const ask = (url: URL, maxBytes: number) => {
    const left = until - now();
    if (left <= 0) return Promise.reject(new Error("Out of time"));
    return get(url, { timeoutMs: Math.min(TIMEOUT_MS, left), maxBytes });
  };

  /** The rules of one host, asked once. "none": the host did not answer at all. */
  const known = new Map<string, Promise<Rules | "forbidden">>();
  const rulesOf = (hostname: string) => {
    const found = known.get(hostname);
    if (found) return found;
    const read = (async (): Promise<Rules | "forbidden"> => {
      let url = new URL(`https://${hostname}/robots.txt`);
      for (let hop = 0; hop <= MAX_ROBOTS_REDIRECTS; hop++) {
        const answer = await ask(url, MAX_ROBOTS_BYTES);
        if (answer.status >= 200 && answer.status < 300) return parseRobots(answer.body, ROBOT_NAME);
        if (isRedirect(answer.status) && answer.location) {
          const next = nextHop(url, answer.location);
          if (next && next.protocol === "https:" && companyHost(next.hostname)) {
            url = next;
            continue;
          }
          return [];
        }
        // RFC 9309: a server error means "assume all is forbidden"; any other refusal means there are no rules.
        return answer.status >= 500 ? "forbidden" : [];
      }
      return [];
    })();
    known.set(hostname, read);
    return read;
  };

  /** One page, following redirects on the company's own domain, each checked against that host's rules. Null: not a page we can use. */
  async function open(start: URL): Promise<{ url: URL; html: string } | null> {
    let url = start;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const rules = await rulesOf(url.hostname);
      if (rules === "forbidden" || !allows(rules, url.pathname + url.search)) throw FORBIDDEN;
      const answer = await ask(url, MAX_PAGE_BYTES);
      if (isRedirect(answer.status) && answer.location) {
        const next = nextHop(url, answer.location);
        if (!next || !onSite(next, host)) return null;
        url = next;
        continue;
      }
      if (answer.status !== 200 || !/^\s*(text\/html|application\/xhtml\+xml)/i.test(answer.contentType)) return null;
      return { url, html: answer.body };
    }
    return null;
  }

  let home: { url: URL; html: string } | null = null;
  // Some sites answer only at "www.".
  for (const hostname of [host, `www.${host}`]) {
    try {
      home = await open(new URL(`https://${hostname}/`));
      break;
    } catch (error) {
      if (error === FORBIDDEN) return { ok: false, why: "forbidden" };
    }
  }
  if (!home) return { ok: false, why: "unreachable" };

  const found = new Map<Page, Labels>();
  const read = (url: URL, kind: PageKind, html: string): Page => {
    const text = pageText(html).slice(0, MAX_PAGE_CHARACTERS);
    const lang = pageLanguage(html, text);
    const page: Page = { url: url.href, kind, text, ...(lang ? { lang } : {}) };
    found.set(page, labelsOf(html));
    return page;
  };
  const pages = [read(home.url, "home", home.html)];
  for (const { urls, kind } of choose(linksOf(home.html, home.url), host, home.url.href).slice(0, Math.min(limit, MAX_PAGES) - 1)) {
    for (const url of urls) {
      try {
        const page = await open(url);
        // Only a page that turns out to be a list sends us to the next candidate (where it was redirected to counts too).
        if (page && kind === "product" && (segments(page.url).some((part) => LISTING_PART.test(part)) || LISTING_HEADING.test(headingOf(page.html)))) continue;
        if (page && !pages.some((p) => p.url === page.url.href)) pages.push(read(page.url, kind, page.html));
      } catch {
        // A page that fails or is forbidden is left out; the others still count.
      }
      break;
    }
  }
  labelPages(pages, found);
  const useful = pages.filter((p) => p.text.length >= MIN_PAGE_TEXT);
  return useful.reduce((sum, p) => sum + p.text.length, 0) < MIN_TEXT ? { ok: false, why: "empty" } : { ok: true, pages: useful };
}
