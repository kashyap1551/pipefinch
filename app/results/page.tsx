import type { Metadata } from "next";
import { PREPARED_DRAFTS } from "@/lib/demo/preparedSource";
import { exampleRanking } from "../exampleRanking";
import type { OpenList } from "../session";
import { UI } from "../wording";
import { LeadsScreen } from "./LeadsScreen";

export const metadata: Metadata = { title: UI.leadsTitle, description: UI.describeLeads };

/** What the page shows before anything is chosen (app/exampleRanking.ts). */
function exampleList(): OpenList {
  const { example, icp, ranked, excluded } = exampleRanking();
  return {
    ranked,
    excluded,
    key: `example-${example.id}`,
    from: "example",
    example: example.id,
    icp,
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
