import type { Metadata } from "next";
import { TopBar } from "../TopBar";
import { UI } from "../wording";
import { SettingsScreen } from "./SettingsScreen";

export const metadata: Metadata = { title: UI.settingsTitle };

export default function SettingsPage() {
  return (
    <>
      <TopBar title={UI.settingsHeading} />
      <main className="page page-narrow">
        <SettingsScreen />
      </main>
    </>
  );
}
