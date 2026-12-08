import { EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { EXAMPLES } from "@/lib/demo/examples";
import { formToIcp, proposalToForm } from "@/lib/icp/form";
import { rankLeads } from "@/lib/ranking/rank";

// The first example's invented leads, ranked against its fixed profile. The Leads page shows them before anything is chosen, and the
// home page's two floating cards take their words and numbers from them. Never a search.

export function exampleRanking() {
  const example = EXAMPLES[0];
  const read = formToIcp(proposalToForm(example.proposal));
  if (!read.ok) throw new Error(`the example ${example.id} has an incomplete profile`);
  return { example, icp: read.icp, ...rankLeads(EXAMPLE_LEADS[example.id], read.icp) };
}
