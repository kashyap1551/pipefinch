import type { Proposal, ProposalField } from "../icp/proposal";
import type { AnswerKey } from "./keys";

// The six rules of docs/quality/TEST-BUSINESSES.md, "How a proposed profile is scored against a key", taken as written
// (rules 4 and 5 as settled by the reviewer on 2026-12-03, before the first measured run).
// Scored on the checked profile (what the user would see); the quote rule on what the checks had to empty.

export const RULES = ["industries", "sizes", "countries", "roles", "levels", "quotes"] as const;
export type Rule = (typeof RULES)[number];

export type Score = { matches: boolean; rules: Record<Rule, boolean> };

const some = <T>(proposed: T[], wanted: T[]) => proposed.some((v) => wanted.includes(v));
const every = <T>(proposed: T[], wanted: T[]) => proposed.every((v) => wanted.includes(v));

export function scoreProposal(proposal: Proposal, unsupported: readonly ProposalField[], key: AnswerKey): Score {
  const industries = proposal.industries.values;
  const sizes = proposal.sizeBands.values;
  const countries = proposal.hqCountries.values;
  const buyers = proposal.buyers.values;
  const roles = buyers.flatMap((b) => (b.role ? [b.role] : []));
  const noRoleCounts = buyers.some((b) => b.role === null && some(b.levels, key.noRoleCountsAt ?? []));
  const rules: Record<Rule, boolean> = {
    industries: key.mustExclude ? every(key.mustExclude, proposal.exclusions.values) : some(industries, key.industries.core) && !some(industries, key.industries.mustNot),
    sizes: some(sizes, key.sizeBands.core) && !some(sizes, key.sizeBands.mustNot),
    countries: every(key.hqCountries.core, countries) && every(countries, [...key.hqCountries.core, ...key.hqCountries.acceptable]),
    roles: (some(roles, key.roles.core) || noRoleCounts) && !some(roles, key.roles.mustNot),
    // A buyer with no levels would mean "any level", beginners included: it fails.
    levels: buyers.every((b) => b.levels.length > 0 && every(b.levels, [...key.levels.core, ...key.levels.acceptable])),
    quotes: unsupported.length === 0,
  };
  return { rules, matches: RULES.every((rule) => rules[rule]) };
}
