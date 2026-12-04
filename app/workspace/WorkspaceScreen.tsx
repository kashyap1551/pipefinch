"use client";

import Link from "next/link";
import { useState } from "react";
import type { Language } from "@/lib/email/draftTypes";
import type { SavedList, SavedProfile, SentFormat, Workspace } from "@/lib/workspace/store";
import { deleteProfile, profileIdOf, renameProfile } from "@/lib/workspace/store";
import { button, control, mainButton } from "../profile/ChipField";
import { ProfileSummary } from "../ProfileSummary";
import { DraftPanel } from "../results/DraftPanel";
import { Results } from "../results/Results";
import { useSession } from "../session";
import { UI } from "../wording";
import { changeWorkspace, eraseWorkspace, useWorkspace } from "./useWorkspace";

// Everything saved in this browser: profiles (open, rename, delete), the last list and the drafts of the opened one, and the log of
// downloads. "Delete everything" asks first. Nothing here is on a server.

const LANGUAGE: Record<Language, string> = { en: UI.langEn, de: UI.langDe };
const FORMAT: Record<SentFormat, string> = { hubspot: UI.hubspot, pipedrive: UI.pipedrive };

/** A saved moment, to the minute, in UTC. */
const moment = (at: string) => `${at.slice(0, 10)} ${at.slice(11, 16)}`;

const textLink = "inline-flex min-h-11 items-center font-semibold text-teal underline";

type RowProps = { profile: SavedProfile; list?: SavedList; open: boolean; onOpen: () => void; onDelete: () => void };

function ProfileRow({ profile, list, open, onOpen, onDelete }: RowProps) {
  const [step, setStep] = useState<"rest" | "rename" | "delete">("rest");
  const [name, setName] = useState(profile.name);

  return (
    <li className="bg-white px-4 py-3">
      <h3 className="font-semibold break-words">{profile.name}</h3>
      <p className="text-sm">
        {UI.savedOn} {moment(profile.savedAt)} UTC{list && ` · ${list.total} ${UI.leadsCount}`}
      </p>
      {step === "rest" && (
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={mainButton} aria-label={`${UI.openProfile}: ${profile.name}`} aria-pressed={open} onClick={onOpen}>
            {UI.openProfile}
          </button>
          <button
            type="button"
            className={button}
            aria-label={`${UI.renameProfile}: ${profile.name}`}
            onClick={() => {
              setName(profile.name);
              setStep("rename");
            }}
          >
            {UI.renameProfile}
          </button>
          <button type="button" className={button} aria-label={`${UI.deleteProfile}: ${profile.name}`} onClick={() => setStep("delete")}>
            {UI.deleteProfile}
          </button>
        </div>
      )}
      {step === "rename" && (
        <form
          className="mt-2 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            changeWorkspace((workspace) => renameProfile(workspace, profile.id, name));
            setStep("rest");
          }}
        >
          <label className="text-sm font-semibold">
            {UI.newName}
            <input className={`${control} mt-1 block`} value={name} maxLength={80} autoFocus onChange={(e) => setName(e.target.value)} />
          </label>
          <button type="submit" className={mainButton}>
            {UI.saveName}
          </button>
          <button type="button" className={button} onClick={() => setStep("rest")}>
            {UI.cancel}
          </button>
        </form>
      )}
      {step === "delete" && (
        <div className="mt-2">
          <p className="font-medium">{UI.deleteProfileAsk}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={mainButton} onClick={onDelete}>
              {UI.deleteProfileYes}
            </button>
            <button type="button" className={button} autoFocus onClick={() => setStep("rest")}>
              {UI.cancel}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function Opened({ profile, workspace }: { profile: SavedProfile; workspace: Workspace }) {
  const list = workspace.lists[profile.id];
  const drafts = workspace.drafts.filter((d) => d.profileId === profile.id);
  return (
    <>
      <p className="mt-6 border-l-4 border-teal bg-white px-4 py-3 text-sm">{UI.openedNote}</p>
      <ProfileSummary icp={profile.icp} heading={`${UI.openedHeading}: ${profile.name}`} />

      <section aria-labelledby="drafts-heading" className="mt-6 text-sm">
        <h2 id="drafts-heading" className="text-lg font-semibold text-teal">
          {UI.savedDrafts}
        </h2>
        {drafts.length === 0 && <p className="mt-2">{UI.noSavedDrafts}</p>}
        {drafts.map((d) => (
          <DraftPanel key={`${d.leadKey}|${d.language}`} level={3} heading={UI.savedDraftFor} name={`${d.leadName} (${LANGUAGE[d.language]})`} shown={{ source: d.source, draft: d.draft, language: d.language }} />
        ))}
      </section>

      {list && (
        <>
          {list.source === "demo" && <p className="mt-6 border-l-4 border-orange bg-white px-4 py-3 text-sm">{UI.savedDemo}</p>}
          {list.total > list.ranked.length && <p className="mt-2 text-sm">{UI.savedListCut}</p>}
          <Results key={`${profile.id}|${list.savedAt}`} ranked={list.ranked} excluded={list.excluded} listName={UI.savedListName} excludedName={UI.excludedByYours} icp={profile.icp} description={profile.description} />
        </>
      )}
    </>
  );
}

export function WorkspaceScreen() {
  const snapshot = useWorkspace();
  const { confirmed, setConfirmed, setImported } = useSession();
  const [openId, setOpenId] = useState<string | null>(null);
  const [erasing, setErasing] = useState(false);
  const [message, setMessage] = useState("");

  if (!snapshot) return <p className="mt-4">{UI.workspaceReading}</p>;
  const { workspace, available, failed } = snapshot;
  const opened = workspace.profiles.find((p) => p.id === openId);

  function open(profile: SavedProfile) {
    setMessage("");
    setOpenId(profile.id);
    setConfirmed({ icp: profile.icp, description: profile.description });
  }

  function remove(profile: SavedProfile) {
    changeWorkspace((w) => deleteProfile(w, profile.id));
    // The page's memory must not bring it back: forget it there too.
    if (confirmed && profileIdOf(confirmed.icp, confirmed.description) === profile.id) {
      setConfirmed(null);
      setImported(null);
    }
  }

  function erase() {
    const done = eraseWorkspace();
    setErasing(false);
    setOpenId(null);
    if (done) {
      setConfirmed(null);
      setImported(null);
    }
    setMessage(done ? UI.erased : UI.eraseFailed);
  }

  return (
    <>
      <p className="mt-4 border-l-4 border-orange bg-white px-4 py-3 text-sm">{UI.workspaceNote}</p>
      {(!available || failed) && <p className="mt-3 font-medium">{available ? UI.saveFailed : UI.workspaceBlocked}</p>}

      <section aria-labelledby="profiles-heading" className="mt-6">
        <h2 id="profiles-heading" className="text-lg font-semibold text-teal">
          {UI.savedProfiles}
        </h2>
        {workspace.profiles.length === 0 ? (
          <div className="mt-2 bg-white px-4 py-3">
            <p>{UI.workspaceEmpty}</p>
            <Link href="/profile" className={textLink}>
              {UI.workspaceStart}
            </Link>
          </div>
        ) : (
          <ul aria-labelledby="profiles-heading" className="mt-2 flex flex-col gap-3">
            {workspace.profiles.map((profile) => (
              <ProfileRow key={profile.id} profile={profile} list={workspace.lists[profile.id]} open={profile.id === openId} onOpen={() => open(profile)} onDelete={() => remove(profile)} />
            ))}
          </ul>
        )}
      </section>

      {opened && <Opened profile={opened} workspace={workspace} />}

      <section aria-labelledby="log-heading" className="mt-8">
        <h2 id="log-heading" className="text-lg font-semibold text-teal">
          {UI.logHeading}
        </h2>
        {workspace.exports.length === 0 ? (
          <p className="mt-2 text-sm">{UI.logEmpty}</p>
        ) : (
          <table aria-labelledby="log-heading" className="mt-2 w-full bg-white text-left text-sm">
            <thead>
              <tr>
                {[UI.logDate, UI.logFormat, UI.logCount].map((column) => (
                  <th key={column} scope="col" className="px-4 py-2">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {workspace.exports.map((entry, index) => (
                <tr key={`${entry.at}|${index}`} className="border-t border-ink/15">
                  <td className="px-4 py-2">{moment(entry.at)}</td>
                  <td className="px-4 py-2">{FORMAT[entry.format]}</td>
                  <td className="px-4 py-2">{entry.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="mt-8">
        {!erasing ? (
          <button
            type="button"
            className={button}
            onClick={() => {
              setMessage("");
              setErasing(true);
            }}
          >
            {UI.eraseEverything}
          </button>
        ) : (
          <div role="group" aria-label={UI.eraseEverything} className="border-l-4 border-orange bg-white px-4 py-3">
            <p className="font-medium">{UI.eraseAsk}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={mainButton} onClick={erase}>
                {UI.eraseYes}
              </button>
              <button type="button" className={button} autoFocus onClick={() => setErasing(false)}>
                {UI.cancel}
              </button>
            </div>
          </div>
        )}
        <p role="status" className="mt-2 font-medium">
          {message}
        </p>
      </div>
    </>
  );
}
