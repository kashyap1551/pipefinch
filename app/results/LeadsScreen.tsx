"use client";

import Link from "next/link";
import type { PreparedDraft } from "@/lib/demo/prepared";
import { lastLiveSearch } from "@/lib/workspace/store";
import { OwnerAccess } from "../OwnerAccess";
import { useSession, type OpenList } from "../session";
import { TopBar } from "../TopBar";
import { focusNewHeading } from "../useFocusNext";
import { UI } from "../wording";
import { savedOpenList } from "../workspace/openSaved";
import { useWorkspace } from "../workspace/useWorkspace";
import { leadHeadline } from "./numbers";
import { ProfileFold } from "./ProfileFold";
import { Results } from "./Results";

// The leads screen: the list that was chosen on this page (by a search, a saved list or a file), or the example until then.

export function LeadsScreen({ example, prepared }: { example: OpenList; prepared: readonly PreparedDraft[] }) {
  const { list, setList, setConfirmed } = useSession();
  const saved = useWorkspace();
  const shown = list === undefined ? example : list;
  // After a reload nothing is chosen, but a real search may be kept in this browser: offer it (PF-41).
  const kept = list === undefined && saved ? lastLiveSearch(saved.workspace) : null;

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
    <Results
      key={shown.key}
      list={shown}
      title={UI.leadsHeading}
      prepared={prepared}
      intro={
        <>
          {/* The answer first, then the profile it is for, and how it was reached. */}
          <h2 className="headline mb-2 max-sm:mb-1 md:mb-1">{leadHeadline(shown.ranked)}</h2>
          <div className="grid gap-1 md:gap-3 lg:grid-cols-[minmax(0,1fr)_12rem_11rem] lg:items-start">
            <ProfileFold icp={shown.icp} heading={shown.profileHeading} />
            <details className="card card-fold py-0 md:py-1">
              <summary data-qa-small="on a phone the folded lines are 32px, so that what is under them starts high" className="min-h-8 cursor-pointer content-center font-semibold md:min-h-10">{UI.ruleHeading}</summary>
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
        </>
      }
      note={
        (kept || shown.notes.length > 0 || shown.live) && (
          <>
            {/* A line of its own in the list's card, with a link rather than a button: above the page it cost the fifth lead (PF-54). */}
            {kept && (
              <p data-kept className="list-note">
                <span className="mr-2 font-medium text-ink">{UI.lastSearchKept}</span>
                <button
                  type="button"
                  className="link cursor-pointer font-medium"
                  onClick={() => {
                    focusNewHeading();
                    setConfirmed({ icp: kept.profile.icp, description: kept.profile.description });
                    setList(savedOpenList(kept.profile, kept.list));
                  }}
                >
                  {UI.lastSearchOpen}
                </button>
              </p>
            )}
            {(shown.notes.length > 0 || shown.live) && (
              // The sentences run on, with an upright line between them: a line each would push the fifth lead off the screen.
              <div data-note className="list-note note-run">
                {shown.notes.map((note) => (
                  <p key={note}>{note}</p>
                ))}
                {shown.live && (
                  <p>
                    {UI.freeVersionBefore}
                    <Link href="/plans" className="link">
                      {UI.freeVersionLink}
                    </Link>
                    {UI.freeVersionAfter}
                  </p>
                )}
              </div>
            )}
          </>
        )
      }
    />
  );
}
