"use client";

import Link from "next/link";
import { OwnerAccess } from "../OwnerAccess";
import { ProfileSummary } from "../ProfileSummary";
import { useSession, type OpenList } from "../session";
import { TopBar } from "../TopBar";
import { UI } from "../wording";
import { Results } from "./Results";

// The leads screen: the list that was chosen on this page (by a search, a saved list or a file), or the example until then.

export function LeadsScreen({ example }: { example: OpenList }) {
  const { list } = useSession();
  const shown = list === undefined ? example : list;

  if (!shown) {
    return (
      <>
        <TopBar title={UI.leadsHeading}>
          <Link href="/start" className="btn-primary">
            {UI.navFind}
          </Link>
        </TopBar>
        <main className="page">
          <section aria-labelledby="none-heading" className="card">
            <h2 id="none-heading" className="card-heading">
              {UI.noListHeading}
            </h2>
            <p className="mt-1">{UI.noListText}</p>
            <Link href="/start" className="text-link">
              {UI.navFind}
            </Link>
          </section>
        </main>
      </>
    );
  }

  return (
    <Results key={shown.key} list={shown} title={UI.leadsHeading}>
      {shown.notes.map((note) => (
        <p key={note} className="notice mb-2">
          {note}
        </p>
      ))}
      <div className="grid gap-2 md:grid-cols-2">
        <details className="card py-1">
          <summary className="min-h-9 cursor-pointer content-center font-semibold">{UI.ruleHeading}</summary>
          <div className="pb-2">
            {[UI.ruleHigh, UI.ruleMedium, UI.ruleLow, UI.ruleEvidence].map((rule) => (
              <p key={rule} className="py-0.5">
                {rule}
              </p>
            ))}
          </div>
        </details>
        <OwnerAccess />
      </div>
      <ProfileSummary icp={shown.icp} heading={shown.profileHeading} />
    </Results>
  );
}
