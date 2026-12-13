import type { Lead } from "../leads/types";
import { checkBrief } from "../research/brief";
import { checkSignals } from "../research/signals";
import { readSite, type Get } from "../research/site";
import type { Research } from "../research/types";
import { EXAMPLES } from "./examples";
import { DEMO_ANSWERS } from "./researchAnswers";
import { DEMO_SITES } from "./researchSites";

// The demo's company research, made in the browser: the saved pages of an invented company are read, and the answer written by
// hand is run through the same checks as a real one. Nothing is sent. Safe to load in the browser.

/** The offer the saved briefs were written for. */
const OFFER = EXAMPLES.find((e) => e.id === "US")!.description;

const hostOf = (lead: Lead): string | null => {
  const domain = lead.company.domain;
  return lead.source === "demo" && domain && Object.hasOwn(DEMO_SITES, domain) ? domain : null;
};

export const hasDemoResearch = (lead: Lead): boolean => hostOf(lead) !== null;

const savedPages = (pages: Record<string, string>): Get => async (url) =>
  Object.hasOwn(pages, url.pathname) ? { status: 200, contentType: "text/html", body: pages[url.pathname] } : { status: 404, contentType: "text/html", body: "" };

/** Null for a lead without saved pages. */
export async function demoResearch(lead: Lead, sellerDescription: string): Promise<Research | null> {
  const host = hostOf(lead);
  if (!host) return null;
  const read = await readSite(host, savedPages(DEMO_SITES[host]));
  if (!read.ok) return null;
  const { signals, dropped } = checkSignals(DEMO_ANSWERS[host].signals, read.pages, lead.company.name);
  const base = { pages: read.pages.map(({ url, kind }) => ({ url, kind })), signals, droppedSignals: dropped };
  // A brief about route planning would mislead someone who sells something else.
  if (sellerDescription.trim() !== OFFER) return { ...base, brief: null, droppedSentences: 0, noBrief: "other_offer" };
  const checked = checkBrief(DEMO_ANSWERS[host].brief, read.pages, { sellerDescription, lead });
  return { ...base, brief: checked.brief, droppedSentences: checked.dropped.length };
}
