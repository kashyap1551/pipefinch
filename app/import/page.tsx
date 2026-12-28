import type { Metadata } from "next";
import { TopBar } from "../TopBar";
import { UI } from "../wording";
import { ImportScreen } from "./ImportScreen";

export const metadata: Metadata = { title: UI.importTitle, description: UI.describeImport };

export default function ImportPage() {
  return (
    <>
      <TopBar title={UI.importHeading} />
      <main className="page">
        <ImportScreen />
      </main>
    </>
  );
}
