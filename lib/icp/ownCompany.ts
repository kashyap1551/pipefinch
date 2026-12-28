import { normalizeDomain } from "../leads/normalize";
import type { Lead, LeadFieldPath } from "../leads/types";
import { MAX_EXCLUSIONS, type Icp } from "./types";

// PF-83: the user's own company, and the companies they never want in a list (customers, competitors, partners). Matching is done by
// our code, on the lead record's company domain and company name only. No AI. Pure; safe to load in the browser.

export const MAX_LEAVE_OUT = MAX_EXCLUSIONS;
const LEAST = 2;
const MOST = 100;

/** Why a lead was left out for these reasons; shown to the user in words (app/wording.ts). */
export type OwnReason = "own" | "list";
export type OwnHit = { field: Extract<LeadFieldPath, "company.name" | "company.domain">; matched: string; why: OwnReason };

/** Closing words of a company name that say what kind of company it is, not which one. A name is compared without them. */
const LEGAL = new Set([
  "gmbh", "mbh", "ag", "se", "kg", "ug", "ohg", "gbr", "ev", "eg",
  "inc", "incorporated", "llc", "llp", "lp", "ltd", "limited", "corp", "corporation", "co", "plc",
  "sa", "sas", "sarl", "bv", "nv", "ab", "oy", "oyj", "asa", "srl", "spa", "pty", "pte",
  // What is left after "GmbH & Co. KG" loses its last word.
  "and",
]);

/** A company's name as it is compared: no capitals, accents or punctuation, and no closing legal word. Null when nothing is left. */
export function companyKey(name: string): string | null {
  const words = name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("en")
    .replace(/&/g, " and ")
    // "G.m.b.H." and "Inc." read as one word; a hyphen or a comma is a space.
    .replace(/\./g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
  while (words.length && LEGAL.has(words[words.length - 1])) words.pop();
  return words.length ? words.join(" ") : null;
}

/** The host of a typed web address, without "www."; null when it is not an address. */
export const domainOf = (text: string): string | null => normalizeDomain(text);

/** The same domain, or one of its subdomains. */
const within = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

/** Entries as the user typed them: one per line (or after a semicolon), each between two and 100 characters, each once. */
function readLeaveOut(text: string): { entries: string[]; wrongLength: number } {
  const seen = new Set<string>();
  const entries: string[] = [];
  let wrongLength = 0;
  for (const part of text.split(/\r?\n|;/)) {
    const entry = part.trim().replace(/\s+/g, " ");
    if (!entry) continue;
    const same = entry.toLocaleLowerCase("en");
    if (entry.length < LEAST || entry.length > MOST) wrongLength++;
    else if (!seen.has(same)) {
      seen.add(same);
      entries.push(entry);
    }
  }
  return { entries, wrongLength };
}

export const parseLeaveOut = (text: string): string[] => readLeaveOut(text).entries.slice(0, MAX_LEAVE_OUT);

/** PF-106: what of the list will NOT be used, so that the page can say it: entries beyond the limit, and entries too short or too long. */
export function leaveOutDropped(text: string): { over: number; wrongLength: number } {
  const { entries, wrongLength } = readLeaveOut(text);
  return { over: Math.max(0, entries.length - MAX_LEAVE_OUT), wrongLength };
}

/** What the user typed on the Find leads page for this. */
export type OwnInput = { name?: string; website?: string; leaveOut?: string };

/** The profile with the user's own company and leave-out list put in; unchanged when nothing was typed. */
export function withOwnCompany(icp: Icp, { name = "", website = "", leaveOut = "" }: OwnInput): Icp {
  const own = { ...(name.trim() ? { name: name.trim().replace(/\s+/g, " ").slice(0, MOST) } : {}), ...(website.trim() ? { website: website.trim().slice(0, MOST) } : {}) };
  const list = parseLeaveOut(leaveOut);
  return {
    ...icp,
    ...(Object.keys(own).length ? { own } : {}),
    ...(list.length ? { leaveOut: list } : {}),
  };
}

/** One party to leave out: its domain (an address, or a name that is also one, like "cal.com") and its name key. */
type Party = { domain: string | null; key: string | null };

const partyOf = ({ name, website }: { name?: string; website?: string }): Party => ({
  domain: website ? domainOf(website) : null,
  key: name ? companyKey(name) : null,
});

function matches(lead: Lead, party: Party): { field: OwnHit["field"]; matched: string } | null {
  const host = lead.company.domain ? normalizeDomain(lead.company.domain) : null;
  if (host && party.domain && within(host, party.domain)) return { field: "company.domain", matched: host };
  const key = companyKey(lead.company.name);
  if (key && party.key && key === party.key) return { field: "company.name", matched: lead.company.name };
  return null;
}

/** Why a lead is left out as your own company or for being on your list; null when neither. Your own company comes first. */
export function ownExclusionFor(lead: Lead, icp: Icp): OwnHit | null {
  if (icp.own) {
    const found = matches(lead, partyOf(icp.own));
    if (found) return { ...found, why: "own" };
  }
  for (const entry of icp.leaveOut ?? []) {
    // An entry is both: "cal.com" is an address, and also the name a lead may carry.
    const found = matches(lead, { domain: domainOf(entry), key: companyKey(entry) });
    if (found) return { ...found, why: "list" };
  }
  return null;
}
