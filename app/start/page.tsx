import type { Metadata } from "next";
import { EXAMPLE_IDS } from "@/lib/demo/examples";
import { ProfileBuilder } from "../profile/ProfileBuilder";
import { TopBar } from "../TopBar";
import { UI } from "../wording";

export const metadata: Metadata = { title: UI.findTitle, description: UI.describeFind };

/** `?example=US` opens the screen with that example already chosen ("Try the demo" on the first page); `?for=list` says the person came from their own file (PF-106). */
export default async function FindLeads({ searchParams }: PageProps<"/start">) {
  const { example, for: purpose } = await searchParams;
  const startWith = EXAMPLE_IDS.find((id) => id === example);
  return (
    <>
      <TopBar title={UI.findHeading} />
      <ProfileBuilder key={startWith ?? ""} startWith={startWith} forList={purpose === "list"} />
    </>
  );
}
