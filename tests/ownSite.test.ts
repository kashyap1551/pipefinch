import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { DEMO_SITES } from "@/lib/demo/researchSites";
import { SITE_NOTES } from "@/lib/icp/messages";
import { checkProposal, NO_VALUE, NOT_ENOUGH } from "@/lib/icp/proposal";
import { buildPrompt, MAX_SITE_PAGES, MAX_SITE_PAGE_CHARACTERS, proposeIcp, type ProposeDeps } from "@/lib/icp/propose";
import { readSite, type Get } from "@/lib/research/site";

// PF-83, step 4: a website given by the user is read (up to 3 pages, the same reader and rules as company research) and the AI may
// rest a field of the profile on a quote from it. Saved pages and saved answers only: no network, no AI.

const SELLER = "Sample Dispatch is a 40-person company in Chicago. We sell route-planning software to trucking companies in the United States. Our buyers are operations directors.";
const HOST = "samplefreight.example.com";
const ABOUT = `https://${HOST}/about`;

const nothing = { values: [], evidence: NOT_ENOUGH };
const raw = (change: object = {}) => ({ industries: nothing, industries_note: NO_VALUE, sizeBands: nothing, hqCountries: nothing, buyers: nothing, exclusions: nothing, notes: "", ...change });
const fromPage = raw({ sizeBands: { values: ["51-200"], evidence: "We are a family company with 180 trucks." } });

/** The invented site of Sample Freight, as the reader would get it, and a note of every address asked for. */
function savedSite(asked: string[] = []): Get {
  return async (url) => {
    asked.push(url.href);
    if (url.pathname === "/robots.txt") return { status: 404, contentType: "text/plain", body: "" };
    const body = url.hostname === HOST ? DEMO_SITES[HOST]?.[url.pathname] : undefined;
    return body ? { status: 200, contentType: "text/html", body } : { status: 404, contentType: "text/html", body: "" };
  };
}

const answer = (body: object) => ({ content: [{ type: "text", text: JSON.stringify(body) }], finishReason: { unified: "stop", raw: "stop" }, usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } }, warnings: [] }) as never;

function deps(body: object = fromPage, change: Partial<ProposeDeps> = {}) {
  const model = new MockLanguageModelV4({ doGenerate: async () => answer(body) });
  const base: ProposeDeps = {
    switches: { dataEnabled: true, aiEnabled: true, ownKeysEnabled: false },
    model: () => model,
    instructions: () => "INVENTED INSTRUCTIONS",
    siteInstructions: () => "INVENTED NOTE ABOUT THE WEBSITE",
    get: savedSite(),
    ownerAccess: true,
    takeCall: async () => true,
  };
  return { model, deps: { ...base, ...change } };
}
const sentTo = (model: MockLanguageModelV4) => JSON.stringify(model.doGenerateCalls[0].prompt);

describe("reading the user's own website", () => {
  it("reads no more than the pages asked for, the home page first", async () => {
    const all = await readSite(HOST, savedSite());
    const three = await readSite(HOST, savedSite(), Date.now, MAX_SITE_PAGES);
    expect(MAX_SITE_PAGES).toBe(3);
    expect(all.ok && all.pages.length).toBeGreaterThan(3);
    expect(three.ok && three.pages).toHaveLength(3);
    expect(three.ok && three.pages[0].kind).toBe("home");
  });

  it("answers to the site's robots.txt like company research does", async () => {
    const forbidding: Get = async (url) => (url.pathname === "/robots.txt" ? { status: 200, contentType: "text/plain", body: "User-agent: *\nDisallow: /" } : savedSite()(url, { timeoutMs: 1, maxBytes: 1 }));
    const read = await readSite(HOST, forbidding, Date.now, MAX_SITE_PAGES);
    expect(read).toEqual({ ok: false, why: "forbidden" });
  });
});

describe("a profile proposed with a website", () => {
  it("sends the pages after the description, with its own instruction text, and says which pages it read", async () => {
    const { model, deps: d } = deps();
    const result = await proposeIcp(SELLER, d, `https://www.${HOST}/`);
    if (!result.ok) throw new Error(result.error.message);
    const sent = sentTo(model);
    expect(sent).toContain("<description>");
    expect(sent).toContain("<website>");
    expect(sent).toContain(`<page url=\\"${ABOUT}\\"`);
    expect(sent).toContain("INVENTED INSTRUCTIONS");
    expect(sent).toContain("INVENTED NOTE ABOUT THE WEBSITE");
    expect(result.site?.state).toBe("read");
    expect(result.site?.state === "read" && result.site.pages.length).toBeLessThanOrEqual(3);
    expect(result.site?.state === "read" && result.site.pages.map((p) => p.url)).toContain(ABOUT);
  });

  it("keeps a field whose quote is on a page, and says where the quote is from", async () => {
    const { deps: d } = deps();
    const result = await proposeIcp(SELLER, d, HOST);
    if (!result.ok) throw new Error(result.error.message);
    expect(result.proposal.sizeBands).toEqual({ values: ["51-200"], evidence: "We are a family company with 180 trucks.", from: ABOUT });
    expect(result.unsupported).toEqual([]);
  });

  it("keeps a field whose quote is the description's, without a page", async () => {
    const own = raw({ hqCountries: { values: ["United States"], evidence: "trucking companies in the United States" } });
    const result = await proposeIcp(SELLER, deps(own).deps, HOST);
    if (!result.ok) throw new Error(result.error.message);
    expect(result.proposal.hqCountries.values).toEqual(["united states"]);
    expect(result.proposal.hqCountries).not.toHaveProperty("from");
  });

  it("empties a field whose quote is on no page and not in the description", async () => {
    const made = raw({ sizeBands: { values: ["501-1000"], evidence: "We employ nine hundred people across Europe." } });
    const result = await proposeIcp(SELLER, deps(made).deps, HOST);
    if (!result.ok) throw new Error(result.error.message);
    expect(result.proposal.sizeBands).toEqual(nothing);
    expect(result.unsupported).toEqual(["sizeBands"]);
  });

  it("refuses a quote that is only a menu label, as research does", async () => {
    const menu = raw({ industries: { values: ["logistics and supply chain"], evidence: "About us" } });
    const result = await proposeIcp(SELLER, deps(menu).deps, HOST);
    if (!result.ok) throw new Error(result.error.message);
    expect(result.proposal.industries.values).toEqual([]);
    expect(result.unsupported).toContain("industries");
  });

  it("does not take a quote from the page for a field the page cannot know: only pages that were read count", async () => {
    // The quote below is on a page of the site, but a page the reader did not open: it was cut by the 3-page limit.
    const unread = Object.values(DEMO_SITES[HOST]).length;
    expect(unread).toBeGreaterThan(MAX_SITE_PAGES);
    const news = raw({ sizeBands: { values: ["51-200"], evidence: "In October we opened a second terminal in Toledo." } });
    const result = await proposeIcp(SELLER, deps(news).deps, HOST);
    if (!result.ok) throw new Error(result.error.message);
    expect(result.proposal.sizeBands.values).toEqual([]);
  });

  it("cuts each page to the number of characters the profile reads", async () => {
    const long = `<html><body><nav><a href="/about">About</a></nav><p>${"Sample words about trucks and routes. ".repeat(500)}</p></body></html>`;
    const get: Get = async (url) => (url.pathname === "/robots.txt" ? { status: 404, contentType: "text/plain", body: "" } : { status: 200, contentType: "text/html", body: long });
    const { model, deps: d } = deps(fromPage, { get });
    await proposeIcp(SELLER, d, HOST);
    const pageText = (JSON.stringify(model.doGenerateCalls[0].prompt).match(/Sample words about trucks and routes\./g) ?? []).length;
    expect(MAX_SITE_PAGE_CHARACTERS).toBeLessThan(12_000);
    expect(pageText).toBeLessThanOrEqual(Math.ceil((MAX_SITE_PAGE_CHARACTERS * 3) / 37));
    expect(pageText).toBeGreaterThan(0);
  });
});

describe("when the website cannot be used, the description is", () => {
  const unread = async (website: string, change: Partial<ProposeDeps> = {}, body: object = raw()) => {
    const { model, deps: d } = deps(body, change);
    const result = await proposeIcp(SELLER, d, website);
    if (!result.ok) throw new Error(result.error.message);
    return { model, result };
  };

  it("says so when the site cannot be reached, and asks with the description alone", async () => {
    const gone: Get = async () => ({ status: 404, contentType: "text/html", body: "" });
    const { model, result } = await unread("nothere.example.com", { get: gone });
    expect(result.site).toEqual({ state: "unread", why: "unreadable" });
    expect(sentTo(model)).not.toContain("<website>");
    expect(sentTo(model)).not.toContain("INVENTED NOTE ABOUT THE WEBSITE");
    expect(model.doGenerateCalls).toHaveLength(1);
  });

  it("says so when the site's rules ask robots to stay away", async () => {
    const forbidding: Get = async () => ({ status: 200, contentType: "text/plain", body: "User-agent: *\nDisallow: /" });
    expect((await unread(HOST, { get: forbidding })).result.site).toEqual({ state: "unread", why: "forbids" });
  });

  it("says so when the page holds almost no words", async () => {
    const bare: Get = async (url) => (url.pathname === "/robots.txt" ? { status: 404, contentType: "text/plain", body: "" } : { status: 200, contentType: "text/html", body: "<html><body>Hi</body></html>" });
    expect((await unread(HOST, { get: bare })).result.site).toEqual({ state: "unread", why: "empty" });
  });

  it("reads nothing when reading websites is switched off", async () => {
    const asked: string[] = [];
    const { model, result } = await unread(HOST, { switches: { dataEnabled: false, aiEnabled: true, ownKeysEnabled: false }, get: savedSite(asked) });
    expect(result.site).toEqual({ state: "unread", why: "off" });
    expect(asked).toEqual([]);
    expect(sentTo(model)).not.toContain("<website>");
  });

  it("reads nothing from something that is not a web address", async () => {
    const asked: string[] = [];
    const { result } = await unread("my company", { get: savedSite(asked) });
    expect(result.site).toEqual({ state: "unread", why: "address" });
    expect(asked).toEqual([]);
  });

  it("has a plain sentence for each of these", () => {
    expect(Object.keys(SITE_NOTES).sort()).toEqual(["address", "empty", "forbids", "off", "read", "unreadable"]);
    for (const note of Object.values(SITE_NOTES)) expect(note.length).toBeGreaterThan(20);
  });
});

describe("without a website, nothing changes", () => {
  it("sends the description alone, with the approved instructions alone, and reports no website", async () => {
    const asked: string[] = [];
    const { model, deps: d } = deps(raw(), { get: savedSite(asked) });
    const result = await proposeIcp(SELLER, d);
    if (!result.ok) throw new Error(result.error.message);
    expect(result).not.toHaveProperty("site");
    expect(asked).toEqual([]);
    expect(sentTo(model)).toContain(JSON.stringify(buildPrompt(SELLER)).slice(1, -1));
    expect(sentTo(model)).not.toContain("<website>");
    expect(sentTo(model)).not.toContain("INVENTED NOTE ABOUT THE WEBSITE");
  });

  it("treats a website that is only spaces as none", async () => {
    const asked: string[] = [];
    const result = await proposeIcp(SELLER, deps(raw(), { get: savedSite(asked) }).deps, "   ");
    expect(result.ok && "site" in result).toBe(false);
    expect(asked).toEqual([]);
  });

  it("is checked exactly as before when no pages are given", () => {
    const checked = checkProposal(fromPage, SELLER);
    expect(checked.unsupported).toEqual(["sizeBands"]);
  });
});
