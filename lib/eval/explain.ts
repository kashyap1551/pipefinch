import { NOT_ENOUGH, PROPOSAL_FIELDS, type Checked, type ProposalField } from "../icp/proposal";
import type { AnswerKey } from "./keys";
import { RULES, scoreProposal, type Rule } from "./score";

// One line in plain words for each rule a business failed, for the eval's output. What failed is decided by score.ts alone;
// this only says why. The lines are read by whoever runs the eval, never by a user.

const list = (values: readonly string[]) => values.join(", ") || "none";
const proposedList = (values: readonly string[]) => (values.length ? `proposed ${values.join(", ")}` : "none proposed");

const FIELD_NAMES: Record<ProposalField, string> = { industries: "industries", sizeBands: "sizes", hqCountries: "countries", buyers: "buyers", exclusions: "exclusions" };

/** The values that must not appear; or else the core ones that were wanted. */
function coreOrForbidden(values: readonly string[], column: { core: string[]; mustNot: string[] }, said = proposedList(values)): string {
  const forbidden = values.filter((v) => column.mustNot.includes(v));
  return forbidden.length ? `${said}; must not ${list(forbidden)}` : `${said}; key core ${list(column.core)}`;
}

function why(rule: Rule, { proposal, unsupported, refused = [] }: Checked, key: AnswerKey): string {
  const countries: string[] = proposal.hqCountries.values;
  const buyers = proposal.buyers.values;
  switch (rule) {
    case "industries": {
      if (key.mustExclude) {
        const left: string[] = proposal.exclusions.values;
        return `${left.length ? `left out ${list(left)}` : "none left out"}; the key also wants left out ${list(key.mustExclude.filter((v) => !left.includes(v)))}`;
      }
      const said = proposal.industriesNote ? `"${proposal.industriesNote}" proposed` : undefined;
      return coreOrForbidden(proposal.industries.values, key.industries, said);
    }
    case "sizes":
      return coreOrForbidden(proposal.sizeBands.values, key.sizeBands);
    case "countries": {
      const missing = key.hqCountries.core.filter((v) => !countries.includes(v));
      const known: string[] = [...key.hqCountries.core, ...key.hqCountries.acceptable];
      const extra = countries.filter((v) => !known.includes(v));
      return [proposedList(countries), ...(missing.length ? [`missing ${list(missing)}`] : []), ...(extra.length ? [`not in the key: ${list(extra)}`] : [])].join("; ");
    }
    case "roles": {
      const named = buyers.map((b) => b.role ?? `no role (${list(b.levels)})`);
      const forbidden = buyers.flatMap((b) => (b.role && key.roles.mustNot.includes(b.role) ? [b.role] : []));
      const orNone = key.noRoleCountsAt ? `, or no role at level ${key.noRoleCountsAt.join(" or ")}` : "";
      return `${proposedList(named)}; ${forbidden.length ? `must not ${list(forbidden)}` : `key core ${list(key.roles.core)}${orNone}`}`;
    }
    case "levels": {
      const allowed: string[] = [...key.levels.core, ...key.levels.acceptable];
      const open = buyers.filter((b) => b.levels.length === 0).map((b) => `buyer ${b.role ?? "without a role"} has no level`);
      const wrong = [...new Set(buyers.flatMap((b) => b.levels).filter((v) => !allowed.includes(v)))];
      return [...open, ...(wrong.length ? [`proposed ${list(wrong)}; the key allows ${list(allowed)}`] : [])].join("; ");
    }
    case "quotes":
      return PROPOSAL_FIELDS.filter((field) => unsupported.includes(field))
        .map((field) => {
          const quote = refused.find((r) => r.field === field)?.quote;
          const reason = !quote || quote === NOT_ENOUGH ? "values came without a quote" : `its quote is not in the description: "${quote}"`;
          return `${FIELD_NAMES[field]} emptied, ${reason}`;
        })
        .join("; ");
  }
}

export function explainFailures(id: string, checked: Checked, key: AnswerKey): string[] {
  const { rules } = scoreProposal(checked.proposal, checked.unsupported, key);
  return RULES.filter((rule) => !rules[rule]).map((rule) => `${id} ${rule}: ${why(rule, checked, key)}`);
}
