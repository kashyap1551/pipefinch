import type { Metadata } from "next";
import { EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { EXAMPLES } from "@/lib/demo/examples";
import { PREPARED_DRAFTS } from "@/lib/demo/preparedSource";
import { formToIcp, proposalToForm } from "@/lib/icp/form";
import { rankLeads } from "@/lib/ranking/rank";
import type { OpenList } from "../session";
import { UI } from "../wording";
import { LeadsScreen } from "./LeadsScreen";

export const metadata: Metadata = { title: UI.leadsTitle };

/** What the page shows before anything is chosen: the first example's invented leads against its fixed profile. Never a search. */
function exampleList(): OpenList {
  const example = EXAMPLES[0];
  const read = formToIcp(proposalToForm(example.proposal));
  if (!read.ok) throw new Error(`the example ${example.id} has an incomplete profile`);
  return {
    ...rankLeads(EXAMPLE_LEADS[example.id], read.icp),
    key: `example-${example.id}`,
    from: "example",
    example: example.id,
    icp: read.icp,
    description: example.description,
    listName: UI.listName,
    excludedName: UI.excludedHeading,
    profileHeading: UI.profileHeading,
    notes: [UI.notice],
  };
}

export default function ResultsPage() {
  return <LeadsScreen example={exampleList()} prepared={PREPARED_DRAFTS} />;
}
