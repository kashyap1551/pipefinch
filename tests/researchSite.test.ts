import { describe, expect, it, vi } from "vitest";
import { companyHost, onSite } from "@/lib/research/address";
import { linksOf, pageText } from "@/lib/research/html";
import { getPublic, isPublicAddress, publicLookup } from "@/lib/research/net";
import { allows, parseRobots } from "@/lib/research/robots";
import { MAX_PAGE_CHARACTERS, MAX_PAGES, readSite, ROBOT_NAME, USER_AGENT, type Fetched, type Get } from "@/lib/research/site";

// PF-73: reading a company's own website. Nothing here reaches the network: pages are handed in, and the one test of the real
// fetcher gives it a name that resolves to a private address, which it must refuse before connecting.

describe("the address of a company's website", () => {
  it.each([
    ["samplefreight.example.com", "samplefreight.example.com"],
    ["  WWW.SampleFreight.Example.com ", "samplefreight.example.com"],
    ["https://www.samplefreight.example.com/about?x=1", "samplefreight.example.com"],
    ["münchen.example.org", "xn--mnchen-3ya.example.org"],
  ])("reads %j", (given, host) => expect(companyHost(given)).toBe(host));

  it.each(["", "localhost", "intranet", "127.0.0.1", "10.0.0.8", "[::1]", "printer.local", "db.internal", "host.localhost", "example.com:8080", "user@example.com", "https://169.254.169.254/latest", "2130706433", "a b.example.com"])(
    "refuses %j",
    (given) => expect(companyHost(given)).toBeNull(),
  );

  it("refuses nothing-at-all", () => expect(companyHost(null)).toBeNull());

  it("keeps to https on the company's own domain", () => {
    const on = (url: string) => onSite(new URL(url), "samplefreight.example.com");
    expect(on("https://samplefreight.example.com/about")).toBe(true);
    expect(on("https://www.samplefreight.example.com/about")).toBe(true);
    expect(on("https://careers.samplefreight.example.com/")).toBe(true);
    expect(on("http://samplefreight.example.com/about")).toBe(false);
    expect(on("https://samplefreight.example.com:8443/")).toBe(false);
    expect(on("https://notsamplefreight.example.com/")).toBe(false);
    expect(on("https://samplefreight.example.com.example.net/")).toBe(false);
    expect(on("https://jane@samplefreight.example.com/")).toBe(false);
  });

  it.each(["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255", "::1", "::", "fe80::1", "fc00::1", "fd12::1", "::ffff:127.0.0.1", "::ffff:8.8.8.8", "64:ff9b::7f00:1", "2001:db8::1", "2002:7f00:1::", "ff02::1", "not an address"])(
    "calls %s private",
    (address) => expect(isPublicAddress(address)).toBe(false),
  );

  it.each(["8.8.8.8", "93.184.215.14", "2606:4700:4700::1111"])("calls %s public", (address) => expect(isPublicAddress(address)).toBe(true));

  it("refuses a name that resolves to a private address, even beside a public one", async () => {
    const resolve = (addresses: string[]) => publicLookup((_host, _options, done) => done(null, addresses.map((address) => ({ address, family: 4 }))));
    const ask = (lookup: ReturnType<typeof publicLookup>) =>
      new Promise((done) => lookup("invented.example.com", { all: true }, (error, found) => done(error ? "refused" : found)));
    expect(await ask(resolve(["127.0.0.1"]))).toBe("refused");
    expect(await ask(resolve(["8.8.8.8", "10.0.0.1"]))).toBe("refused");
    expect(await ask(resolve([]))).toBe("refused");
    expect(await ask(resolve(["8.8.8.8"]))).toEqual([{ address: "8.8.8.8", family: 4 }]);
  });

  it("the real fetcher connects to nothing that is private", async () => {
    const lookup = vi.fn((_host: string, _options: unknown, done: (e: null, a: { address: string; family: number }[]) => void) => done(null, [{ address: "127.0.0.1", family: 4 }]));
    const get = getPublic(lookup);
    const limits = { timeoutMs: 1000, maxBytes: 1000 };
    await expect(get(new URL("https://invented.example.com/"), limits)).rejects.toThrow(/private/);
    expect(lookup).toHaveBeenCalled();
    await expect(get(new URL("https://127.0.0.1/"), limits)).rejects.toThrow(/refused/);
    await expect(get(new URL("http://invented.example.com/"), limits)).rejects.toThrow(/refused/);
  });
});

describe("robots.txt (RFC 9309)", () => {
  const rules = (text: string) => parseRobots(text, ROBOT_NAME);

  // The owner's choice (PF-73 Phase B). The contact address in the header is not repeated here: tests hold example addresses only.
  it("calls itself PipefinchResearchBot, and says where to read about it and whom to write to", () => {
    expect(ROBOT_NAME).toBe("PipefinchResearchBot");
    expect(ROBOT_NAME).toMatch(/^[A-Za-z_-]+$/); // RFC 9309's product token
    expect(USER_AGENT).toMatch(/^PipefinchResearchBot\/1\.0 \(\+https:\/\/pipefinch\.vercel\.app; [^;()\s]+@[^;()\s]+\)$/);
  });

  it("allows everything when it says nothing about us", () => {
    expect(allows(rules(""), "/about")).toBe(true);
    expect(allows(rules("User-agent: otherbot\nDisallow: /"), "/about")).toBe(true);
  });

  it("follows the group of everyone", () => {
    const all = rules("User-agent: *\nDisallow: /private\n# a comment\nDisallow: /tmp/ # another");
    expect(allows(all, "/private/page")).toBe(false);
    expect(allows(all, "/tmp/x")).toBe(false);
    expect(allows(all, "/about")).toBe(true);
  });

  it("follows our own group instead, whatever its capitals, when there is one", () => {
    const own = rules(`User-agent: *\nDisallow: /\n\nUser-agent: ${ROBOT_NAME.toUpperCase()}\nDisallow: /careers`);
    expect(allows(own, "/about")).toBe(true);
    expect(allows(own, "/careers")).toBe(false);
  });

  it("joins several groups that name us, and groups that share their rules", () => {
    const joined = rules(`User-agent: ${ROBOT_NAME}\nDisallow: /a\n\nUser-agent: otherbot\nUser-agent: ${ROBOT_NAME}\nDisallow: /b`);
    expect(allows(joined, "/a")).toBe(false);
    expect(allows(joined, "/b")).toBe(false);
    expect(allows(joined, "/c")).toBe(true);
  });

  it("takes the longest rule that matches, and allow when two are equal", () => {
    expect(allows(rules("User-agent: *\nDisallow: /a\nAllow: /a/public"), "/a/public/page")).toBe(true);
    expect(allows(rules("User-agent: *\nAllow: /a\nDisallow: /a/secret"), "/a/secret")).toBe(false);
    expect(allows(rules("User-agent: *\nDisallow: /same\nAllow: /same"), "/same")).toBe(true);
    expect(allows(rules("User-agent: *\nDisallow:"), "/anything")).toBe(true);
  });

  it("reads * as anything and $ as the end", () => {
    const wild = rules("User-agent: *\nDisallow: /*.pdf$\nDisallow: /shop/*/cart");
    expect(allows(wild, "/files/a.pdf")).toBe(false);
    expect(allows(wild, "/files/a.pdf?x=1")).toBe(true);
    expect(allows(wild, "/shop/de/cart")).toBe(false);
    expect(allows(wild, "/shop/de")).toBe(true);
  });

  it("is not slowed down by a rule full of stars", () => {
    const hostile = rules(`User-agent: *\nDisallow: /${"*a".repeat(200)}b`);
    const started = Date.now();
    expect(allows(hostile, `/${"a".repeat(2000)}`)).toBe(true);
    expect(Date.now() - started).toBeLessThan(500);
  });
});

const html = `<!doctype html><html><head><title>Sample</title><style>.a{}</style></head><body>
<!-- a comment nobody reads -->
<script>var hidden = "secret";</script>
<nav><a href="/about">About us</a> <a href="https://samplefreight.example.com/careers#open">Careers</a> <a href="/brochure.pdf">Our services</a></nav>
<h1>Freight &amp; haulage</h1><p>We move   goods across Ohio.<br>Since&nbsp;1998 &#8212; and &rsquo;round the clock.</p></body></html>`;

describe("the text of a page", () => {
  it("is what a person reads: no scripts, styles, comments or tags", () => {
    const text = pageText(html);
    expect(text).toContain("Freight & haulage");
    expect(text).toContain("We move goods across Ohio.");
    expect(text).toContain("Since 1998 — and ’round the clock.");
    for (const hidden of ["secret", "comment nobody reads", ".a{}", "<", "href"]) expect(text, hidden).not.toContain(hidden);
  });

  it("is not slowed down by a page of tags that never close", () => {
    const started = Date.now();
    pageText("<script".repeat(60_000));
    pageText("<".repeat(200_000));
    pageText("<!--".repeat(60_000));
    linksOf("<a href=x ".repeat(40_000), new URL("https://samplefreight.example.com/"));
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it("gives its links as full addresses with their words", () => {
    expect(linksOf(html, new URL("https://samplefreight.example.com/"))).toEqual([
      { url: "https://samplefreight.example.com/about", words: "About us" },
      { url: "https://samplefreight.example.com/careers", words: "Careers" },
      { url: "https://samplefreight.example.com/brochure.pdf", words: "Our services" },
    ]);
  });
});

const page = (body: string, links = "") => `<html><body>${links}<p>${body}</p></body></html>`;
const LONG = "We move goods across the middle of the country with our own trucks and our own drivers, every day of the week. ".repeat(3);
const LINKS = ["about", "services", "careers", "news", "contact", "blog"].map((p) => `<a href="/${p}">${p}</a>`).join("");
const HOST = "samplefreight.example.com";

/** A website made of the pages named; robots.txt is missing unless given. */
function website(pages: Record<string, string | Partial<Fetched>>) {
  const asked: string[] = [];
  const get: Get = async (url) => {
    asked.push(url.href);
    const found = pages[url.pathname] ?? pages[url.href];
    if (found === undefined) return { status: 404, contentType: "text/html", body: "" };
    return typeof found === "string" ? { status: 200, contentType: url.pathname === "/robots.txt" ? "text/plain" : "text/html; charset=utf-8", body: found } : { status: 200, contentType: "text/html", body: "", ...found };
  };
  return { get, asked };
}

const full = { "/": page(LONG, LINKS), "/about": page(`About. ${LONG}`), "/services": page(`Services. ${LONG}`), "/careers": page(`Careers. ${LONG}`), "/news": page(`News. ${LONG}`), "/blog": page(LONG), "/contact": page(LONG) };

describe("reading a website", () => {
  it("asks for robots.txt first, then the home page and one page of each kind: five pages at most", async () => {
    const site = website(full);
    const read = await readSite(HOST, site.get);
    expect(read.ok && read.pages.map((p) => [p.kind, new URL(p.url).pathname])).toEqual([
      ["home", "/"],
      ["about", "/about"],
      ["product", "/services"],
      ["careers", "/careers"],
      ["news", "/news"],
    ]);
    expect(site.asked[0]).toBe(`https://${HOST}/robots.txt`);
    expect(site.asked).toHaveLength(1 + MAX_PAGES);
    expect(MAX_PAGES).toBe(5);
  });

  it("does not open a page robots.txt forbids", async () => {
    const site = website({ ...full, "/robots.txt": "User-agent: *\nDisallow: /careers" });
    const read = await readSite(HOST, site.get);
    expect(read.ok && read.pages.map((p) => p.kind)).toEqual(["home", "about", "product", "news"]);
    expect(site.asked).not.toContain(`https://${HOST}/careers`);
  });

  it("opens nothing when robots.txt forbids the home page", async () => {
    const site = website({ ...full, "/robots.txt": "User-agent: *\nDisallow: /" });
    expect(await readSite(HOST, site.get)).toEqual({ ok: false, why: "forbidden" });
    expect(site.asked).toHaveLength(1);
  });

  it("opens nothing when robots.txt answers with a server error (RFC 9309: assume all forbidden)", async () => {
    const site = website({ ...full, "/robots.txt": { status: 503 } });
    expect(await readSite(HOST, site.get)).toEqual({ ok: false, why: "forbidden" });
    expect(site.asked).toHaveLength(1);
  });

  it("follows a redirect on the company's own domain, and asks that host's robots.txt too", async () => {
    const site = website({ [`https://${HOST}/`]: { status: 301, location: `https://www.${HOST}/` }, [`https://www.${HOST}/`]: page(LONG) });
    const read = await readSite(HOST, site.get);
    expect(read.ok && read.pages.map((p) => p.url)).toEqual([`https://www.${HOST}/`]);
    expect(site.asked).toContain(`https://www.${HOST}/robots.txt`);
  });

  it("does not follow a redirect that leaves the company's domain", async () => {
    const site = website({ "/": { status: 302, location: "https://elsewhere.example.net/" } });
    expect(await readSite(HOST, site.get)).toEqual({ ok: false, why: "unreachable" });
    expect(site.asked.filter((url) => url.includes("elsewhere"))).toEqual([]);
  });

  it("tries the www address when the plain one does not answer", async () => {
    const inner = website({ "/": page(LONG) });
    const get: Get = async (url, limits) => {
      if (url.hostname === HOST) throw new Error("invented: no such host");
      return inner.get(url, limits);
    };
    const read = await readSite(HOST, get);
    expect(read.ok && read.pages[0].url).toBe(`https://www.${HOST}/`);
  });

  it("says that a site cannot be reached", async () => {
    expect(await readSite(HOST, async () => Promise.reject(new Error("invented")))).toEqual({ ok: false, why: "unreachable" });
  });

  it("stops before any AI when there is hardly any text", async () => {
    expect(await readSite(HOST, website({ "/": page("Coming soon.") }).get)).toEqual({ ok: false, why: "empty" });
  });

  // Found on a real site (Phase B): a home page of more than half a megabyte, with its links to "About" and "Careers" at the bottom.
  it("finds the links at the bottom of a long home page", async () => {
    const site = website(full);
    const long: Get = async (url, limits) => {
      const answer = await site.get(url, limits);
      const body = url.pathname === "/" ? page(LONG, `<!--${"x".repeat(900_000)}-->${LINKS}`) : answer.body;
      return { ...answer, body: body.slice(0, limits.maxBytes) };
    };
    const read = await readSite(HOST, long);
    expect(read.ok && read.pages.map((p) => p.kind)).toEqual(["home", "about", "product", "careers", "news"]);
  });

  it("skips what is not a web page, and cuts a very long one", async () => {
    const site = website({ "/": page(LONG, LINKS), "/about": { contentType: "application/pdf", body: LONG }, "/services": page("word ".repeat(10_000)) });
    const read = await readSite(HOST, site.get);
    expect(read.ok && read.pages.map((p) => p.kind)).toEqual(["home", "product"]);
    expect(read.ok && read.pages[1].text.length).toBeLessThanOrEqual(MAX_PAGE_CHARACTERS);
  });
});
