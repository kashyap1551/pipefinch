import { readFileSync } from "node:fs";
import { DRAFT_REASONS } from "@/lib/email/draftMessages";
import { buildDraft } from "@/lib/email/draftParts";
import type { Draft } from "@/lib/email/draftTypes";
import { FILLER_PHRASES } from "@/lib/email/draftWords";
import type { Icp } from "@/lib/icp/types";
import type { Lead } from "@/lib/leads/types";

export function fixture(path: string): unknown {
  return JSON.parse(readFileSync(`fixtures/${path}`, "utf8"));
}

/** PF-39: a saved model answer of fixtures/groq/email-*.json, in parts, as the app builds the draft from it (the five parts, one on each line). */
export function savedDraft(name: string): Draft {
  return buildDraft(JSON.parse((fixture(`groq/${name}.json`) as { content: { text: string }[] }).content[0].text));
}

export function exampleIcp(change: Partial<Icp> = {}): Icp {
  return {
    industries: ["industrial automation", "logistics and supply chain"],
    sizeBands: ["51-200", "201-500"],
    hqCountries: ["germany"],
    buyers: [{ role: "sales", levels: ["director", "vp"] }],
    exclusions: { companyDomains: [], industries: [], titleKeywords: [] },
    ...change,
  };
}

export function exampleLead(change: Partial<Lead> = {}): Lead {
  return {
    person: { fullName: "Jane Sample", firstName: "Jane", lastName: "Sample", jobTitle: "Head of Sales", role: "sales", levels: ["director"] },
    company: { name: "Kestrel Sample Robotics", domain: "kestrel.example.com", sizeRange: "201-500", industry: "industrial automation", hqCountry: "germany" },
    source: "demo",
    ...change,
  };
}

/**
 * The reasons of a draft check as they stood before PF-36 and PF-37: without the checks those rounds added (a filler opening, a
 * sentence that says whom the seller sells to, a missing closing phrase). For the tests about the drafts of the run of 2026-12-05,
 * whose reading by the reviewer was done under the earlier checks; what the new checks say about those drafts is pinned on its own
 * (tests/demoDraftsReview.test.ts, part E).
 */
export const beforePf36 = (reasons: readonly string[]): string[] =>
  reasons.filter(
    (reason) =>
      reason !== DRAFT_REASONS.noClosing && !reason.startsWith(DRAFT_REASONS.targeting) && !(reason.startsWith(DRAFT_REASONS.banned) && FILLER_PHRASES.some((phrase) => reason.includes(`“${phrase}”`))),
  );
