"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { Language } from "@/lib/email/draftTypes";
import { addToBoard, boardRows, leadsOfLists } from "@/lib/workspace/board";
import { deleteProfile, leadKey, profileIdOf, renameProfile, type SavedList, type SavedProfile, type SentFormat } from "@/lib/workspace/store";
import { fill } from "../fill";
import { AddToOutreach } from "../results/AddToOutreach";
import { DraftPanel } from "../results/DraftPanel";
import { listWords, whereInList } from "../results/wrongMail";
import { useSession } from "../session";
import { focusNewHeading, useFocusNext } from "../useFocusNext";
import { UI } from "../wording";
import { savedOpenList } from "./openSaved";
import { changeWorkspace, useWorkspace } from "./useWorkspace";

// "Saved lists": what is saved in this browser. Each profile with its latest list (open, rename, delete), the saved drafts, and the
// log of downloads and sends. Opening one shows it on the leads page. Nothing here is on a server.

const LANGUAGE: Record<Language, string> = { en: UI.langEn, de: UI.langDe };
const FORMAT: Record<SentFormat, string> = { hubspot: UI.hubspot, pipedrive: UI.pipedrive, webhook: UI.webhook };

/** A saved moment, to the minute, in UTC. */
const moment = (at: string) => `${at.slice(0, 10)} ${at.slice(11, 16)}`;

type RowProps = { profile: SavedProfile; list?: SavedList; picked: boolean; onPick: (on: boolean) => void; onOpen: () => void; onDelete: () => void };

function ProfileRow({ profile, list, picked, onPick, onOpen, onDelete }: RowProps) {
  const [step, setStep] = useState<"rest" | "rename" | "delete">("rest");
  const [name, setName] = useState(profile.name);
  // A step takes its own buttons away: the keyboard goes back to the one that started it.
  const rename = useRef<HTMLButtonElement>(null);
  const remove = useRef<HTMLButtonElement>(null);
  const focusNext = useFocusNext();
  const rest = (back: typeof rename) => {
    focusNext(() => back.current);
    setStep("rest");
  };

  const actions =
    step === "delete" ? (
      <div className="flex flex-wrap items-center gap-2">
        <p className="w-full font-medium">{UI.deleteProfileAsk}</p>
        <button type="button" className="btn-primary" onClick={onDelete}>
          {UI.deleteProfileYes}
        </button>
        <button type="button" className="btn" autoFocus onClick={() => rest(remove)}>
          {UI.cancel}
        </button>
      </div>
    ) : (
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn" aria-label={`${UI.openProfile}: ${profile.name}`} onClick={onOpen}>
          {UI.openProfile}
        </button>
        <button
          ref={rename}
          type="button"
          className="btn"
          aria-label={`${UI.renameProfile}: ${profile.name}`}
          onClick={() => {
            setName(profile.name);
            setStep("rename");
          }}
        >
          {UI.renameProfile}
        </button>
        <button ref={remove} type="button" className="btn" aria-label={`${UI.deleteProfile}: ${profile.name}`} onClick={() => setStep("delete")}>
          {UI.deleteProfile}
        </button>
      </div>
    );

  return (
    <tr>
      <td className="border-t border-subtle align-middle">
        <input type="checkbox" className="size-4 accent-accent" aria-label={`${UI.pick}: ${profile.name}`} checked={picked} onChange={(e) => onPick(e.target.checked)} />
      </td>
      <th scope="row" className="border-t border-subtle py-2 align-middle text-sm font-medium whitespace-normal text-ink [overflow-wrap:anywhere]">
        {step !== "rename" ? (
          profile.name
        ) : (
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              changeWorkspace((workspace) => renameProfile(workspace, profile.id, name));
              rest(rename);
            }}
          >
            <label className="font-semibold">
              {UI.newName}
              <input className="input mt-1 block w-full" value={name} maxLength={80} autoFocus onChange={(e) => setName(e.target.value)} />
            </label>
            <button type="submit" className="btn-primary">
              {UI.saveName}
            </button>
            <button type="button" className="btn" onClick={() => rest(rename)}>
              {UI.cancel}
            </button>
          </form>
        )}
      </th>
      <td data-label={UI.savedColLeads}>
        {list ? list.total : 0}
        {/* PF-107: of a long list only the best are kept (lib/workspace/store.ts). */}
        {list && list.total > list.ranked.length && <span className="block text-xs text-muted">{fill(UI.savedOnly, { count: list.ranked.length })}</span>}
      </td>
      <td>{moment(profile.savedAt)}</td>
      <td>{actions}</td>
    </tr>
  );
}

function Headings({ names }: { names: string[] }) {
  return (
    <thead>
      <tr>
        {names.map((name) => (
          <th key={name} scope="col">
            {name}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export function WorkspaceScreen() {
  const router = useRouter();
  const snapshot = useWorkspace();
  const { confirmed, setConfirmed, setImported, setList, builder, setBuilder } = useSession();
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [added, setAdded] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusNext = useFocusNext();

  // PF-106: what needs no storage is drawn at once, also before the page's script has run: a slow phone then has the page's text early.
  if (!snapshot)
    return (
      <>
        <p className="notice">{UI.workspaceNote}</p>
        <p className="mt-4 text-muted">{UI.workspaceReading}</p>
      </>
    );
  const { workspace, available, failed } = snapshot;
  const nameOf = (id: string) => workspace.profiles.find((p) => p.id === id)?.name ?? "";

  function open(profile: SavedProfile) {
    const list = workspace.lists[profile.id];
    setConfirmed({ icp: profile.icp, description: profile.description });
    setList(savedOpenList(profile, list));
    focusNewHeading();
    router.push("/results");
  }

  // The ticked lists that still exist; a deleted list is no longer one of them.
  const pickedIds = workspace.profiles.map((p) => p.id).filter((id) => picked.has(id));
  const pickedLeads = leadsOfLists(workspace, pickedIds);
  const onBoard = new Set(boardRows(workspace).map((row) => row.key));

  function pick(id: string, on: boolean) {
    setAdded(null);
    setPicked((now) => {
      const next = new Set(now);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  /** The leads of the ticked lists go on the outreach board, as on the Leads page. */
  function addToOutreach() {
    const fresh = pickedLeads.filter((lead) => !onBoard.has(leadKey(lead))).length;
    const kept = changeWorkspace((w) => addToBoard(w, pickedLeads));
    setAdded(kept ? fresh : null);
    return kept;
  }

  function remove(profile: SavedProfile) {
    // Its row goes: the keyboard goes to the heading over the lists.
    focusNext(() => heading.current);
    changeWorkspace((w) => deleteProfile(w, profile.id));
    // The page's memory must not bring it back: forget it there too.
    if (confirmed && profileIdOf(confirmed.icp, confirmed.description) === profile.id) {
      setConfirmed(null);
      setImported(null);
    }
    setList((list) => (list && (list.slot?.id ?? profileIdOf(list.icp, list.description)) === profile.id ? null : list));
    if (builder && builder.description.trim() === profile.description) setBuilder(null);
  }

  return (
    <>
      <p className="notice">{UI.workspaceNote}</p>
      {(!available || failed) && <p className="mt-2 font-medium">{available ? UI.saveFailed : UI.workspaceBlocked}</p>}

      <section aria-labelledby="profiles-heading" className="mt-4">
        <h2 ref={heading} id="profiles-heading" tabIndex={-1} className="section-heading">
          {UI.savedProfiles}
        </h2>
        {workspace.profiles.length === 0 ? (
          <div className="card mt-2">
            <p>{UI.workspaceEmpty}</p>
            <Link href="/start" className="text-link">
              {UI.workspaceStart}
            </Link>
          </div>
        ) : (
          <div className="table-box mt-2">
            <table aria-labelledby="profiles-heading" className="data-table saved-rows">
              <Headings names={[UI.pick, UI.savedColName, UI.savedColLeads, UI.savedColOn, UI.savedColActions]} />
              <tbody>
                {workspace.profiles.map((profile) => (
                  <ProfileRow key={profile.id} profile={profile} list={workspace.lists[profile.id]} picked={picked.has(profile.id)} onPick={(on) => pick(profile.id, on)} onOpen={() => open(profile)} onDelete={() => remove(profile)} />
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pickedIds.length > 0 && (
          <div role="region" aria-label={UI.bulkName} className="card mt-2 flex flex-wrap items-center gap-2 border-accent">
            <strong>
              {pickedIds.length} {UI.pickedCount}
            </strong>
            {pickedLeads.length > 0 && <AddToOutreach onBoard={pickedLeads.every((lead) => onBoard.has(leadKey(lead)))} onAdd={addToOutreach} />}
          </div>
        )}
        <p role="status" className="mt-2">
          {added === null ? "" : fill(UI.addedToOutreach, { count: added })}
        </p>
      </section>

      <section aria-labelledby="drafts-heading" className="mt-6">
        <h2 id="drafts-heading" className="section-heading">
          {UI.savedDrafts}
        </h2>
        {workspace.drafts.length === 0 && <p className="mt-2 text-muted">{UI.noSavedDrafts}</p>}
        <div className="mt-2 grid gap-2 lg:grid-cols-2 lg:items-start">
          {workspace.drafts.map((d) => (
            <div key={`${d.profileId}|${d.leadKey}|${d.language}`} className="min-w-0">
              <p className="text-xs text-muted">{nameOf(d.profileId)}</p>
              <DraftPanel heading={UI.savedDraftFor} name={`${d.leadName} (${LANGUAGE[d.language]}), ${nameOf(d.profileId)}`} shown={{ source: d.source, draft: d.draft, language: d.language }} leadKey={d.leadKey} where={{ ...whereInList(workspace.lists[d.profileId]?.ranked, d.leadKey), list: listWords({ from: "saved" }) }} />
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="log-heading" className="mt-6">
        <h2 id="log-heading" className="section-heading">
          {UI.logHeading}
        </h2>
        {workspace.exports.length === 0 ? (
          <p className="mt-2 text-muted">{UI.logEmpty}</p>
        ) : (
          <div className="table-box mt-2">
            <table aria-labelledby="log-heading" className="data-table">
              <Headings names={[UI.logDate, UI.logFormat, UI.logCount]} />
              <tbody>
                {workspace.exports.map((entry, index) => (
                  <tr key={`${entry.at}|${index}`}>
                    <td>{moment(entry.at)}</td>
                    <td>{FORMAT[entry.format]}</td>
                    <td>{entry.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
