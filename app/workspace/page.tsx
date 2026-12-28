import type { Metadata } from "next";
import Link from "next/link";
import { TopBar } from "../TopBar";
import { UI } from "../wording";
import { WorkspaceScreen } from "./WorkspaceScreen";

export const metadata: Metadata = { title: UI.workspaceTitle, description: UI.describeSaved };

export default function SavedListsPage() {
  return (
    <>
      <TopBar title={UI.workspaceHeading}>
        <Link href="/start" className="btn-primary">
          {UI.navFind}
        </Link>
      </TopBar>
      <main className="page">
        <WorkspaceScreen />
      </main>
    </>
  );
}
