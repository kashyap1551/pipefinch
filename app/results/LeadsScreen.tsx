"use client";

import Link from "next/link";
import type { PreparedDraft } from "@/lib/demo/prepared";
import { OwnerAccess } from "../OwnerAccess";
import { useSession, type OpenList } from "../session";
import { TopBar } from "../TopBar";
import { UI } from "../wording";
import { ProfileFold } from "./ProfileFold";
import { Results } from "./Results";

// The leads screen: the list that was chosen on this page (by a search, a saved list or a file), or the example until then.

export function LeadsScreen({ example, prepared }: { example: OpenList; prepared: readonly PreparedDraft[] }) {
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
    <Results key={shown.key} list={shown} title={UI.leadsHeading} prepared={prepared}>
      {shown.notes.length > 0 && (
        <div className="notice mb-2 py-1.5 max-sm:mb-1 max-sm:px-2.5 max-sm:py-1 max-sm:text-xs">
          {shown.notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </div>
      )}
      <div className="grid gap-1 md:gap-2 lg:grid-cols-[minmax(0,1fr)_14rem_14rem] lg:items-start">
        <ProfileFold icp={shown.icp} heading={shown.profileHeading} />
        <details className="card py-0 md:py-1">
          <summary className="min-h-8 cursor-pointer content-center font-semibold md:min-h-9">{UI.ruleHeading}</summary>
          <div className="pb-2">
            {[UI.ruleHigh, UI.ruleMedium, UI.ruleLow, UI.ruleEvidence, UI.ruleLevelAbove].map((rule) => (
              <p key={rule} className="py-0.5">
                {rule}
              </p>
            ))}
          </div>
        </details>
        <OwnerAccess />
      </div>
    </Results>
  );
}
