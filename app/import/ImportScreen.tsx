"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { decodeCsv } from "@/lib/csv/decode";
import { importCsv } from "@/lib/csv/import";
import { SAMPLE_FILE_NAME, sampleCsv } from "@/lib/csv/sample";
import { rankLeads } from "@/lib/ranking/rank";
import { importSlot, profileIdOf, realProfiles } from "@/lib/workspace/store";
import { downloadCsv } from "../download";
import { OwnerAccess } from "../OwnerAccess";
import { ProfileSummary } from "../ProfileSummary";
import { Results } from "../results/Results";
import { nextSerial, useSession, type OpenList } from "../session";
import { UI } from "../wording";
import { useWorkspace } from "../workspace/useWorkspace";

// A CSV file read in the browser: what was skipped and why, and the rest ranked against the confirmed profile. Nothing is uploaded.

const MAX_BYTES = 2_000_000;

export function ImportScreen() {
  const { confirmed, setConfirmed, imported, setImported, setList } = useSession();
  const workspace = useWorkspace();
  const saved = workspace ? realProfiles(workspace.workspace) : [];
  const [problem, setProblem] = useState("");
  const run = useRef(0);

  async function read(file: File | undefined) {
    const ticket = nextSerial();
    run.current = ticket;
    setImported(null);
    setProblem("");
    if (!file) return;
    if (file.size > MAX_BYTES) return setProblem(UI.importTooBig);
    let result;
    try {
      result = importCsv(decodeCsv(new Uint8Array(await file.arrayBuffer())));
    } catch {
      if (ticket === run.current) setProblem(UI.importFailed);
      return;
    }
    if (ticket !== run.current) return; // another file was chosen meanwhile
    if (!result.ok) return setProblem(result.error.message);
    setImported({ leads: result.leads, skipped: result.skipped, ignored: result.columns.ignored, run: ticket, fileName: file.name });
  }

  const ranked = useMemo<OpenList | null>(() => {
    if (!imported || !confirmed || imported.leads.length === 0) return null;
    return {
      ...rankLeads(imported.leads, confirmed.icp),
      key: `import-${imported.run}-${profileIdOf(confirmed.icp, confirmed.description)}`,
      from: "import",
      icp: confirmed.icp,
      description: confirmed.description,
      listName: UI.importListName,
      excludedName: UI.excludedByYours,
      profileHeading: UI.importProfile,
      notes: [],
      keepAs: "import",
      // Its own entry among the saved lists: an import never replaces the list a search of the same profile saved.
      slot: importSlot(confirmed.icp, confirmed.description, imported.fileName),
    };
  }, [imported, confirmed]);

  // The leads page shows the same list.
  useEffect(() => {
    if (ranked) setList(ranked);
  }, [ranked, setList]);

  return (
    <>
      <section aria-labelledby="import-heading" className="card">
        <h2 id="import-heading" className="card-heading">
          {UI.importLead}
        </h2>
        <p id="import-note" className="mt-1 text-muted">
          {UI.importNote}
        </p>
        <label htmlFor="csv" className="mt-3 block font-semibold">
          {UI.importFile}
        </label>
        <input id="csv" type="file" accept=".csv,text/csv" aria-describedby="import-note" className="input mt-1 w-full max-w-md py-2.5" onChange={(e) => void read(e.target.files?.[0])} />
        <p className="mt-2">
          <button type="button" className="btn" onClick={() => downloadCsv(sampleCsv(), SAMPLE_FILE_NAME)}>
            {UI.importSample}
          </button>
        </p>
        {!confirmed && saved.length > 0 && (
          <div className="mt-3">
            <label htmlFor="saved-profile" className="block font-semibold">
              {UI.importUseSaved}
            </label>
            <select
              id="saved-profile"
              className="input mt-1 w-full max-w-md"
              value=""
              onChange={(e) => {
                const profile = saved.find((p) => p.id === e.target.value);
                if (profile) setConfirmed({ icp: profile.icp, description: profile.description });
              }}
            >
              <option value="">{UI.importUseSavedChoose}</option>
              {saved.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <details className="mt-3">
          <summary className="min-h-10 cursor-pointer content-center font-semibold">{UI.importColumnsHeading}</summary>
          <ul className="mt-1 list-disc pl-5">
            {[UI.importColumnsNeeded, UI.importColumnsRead, UI.importColumnsCountry, UI.importColumnsOther].map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
        {problem && (
          <p role="alert" className="mt-2 font-medium">
            {problem}
          </p>
        )}
      </section>
      <div className="mt-2">
        <OwnerAccess />
      </div>
      <p role="status" className="sr-only">
        {imported ? UI.importReady : ""}
      </p>

      {imported && (
        <div className="card mt-2">
          <p>
            {UI.importRead}: {imported.leads.length}. {UI.importSkipped}: {imported.skipped.length}.
          </p>
          {imported.ignored.length > 0 && (
            <p className="mt-1 break-words">
              {UI.importIgnored}: {imported.ignored.join(", ")}
            </p>
          )}
          {imported.skipped.length > 0 && <p className="mt-2">{UI.importSkippedNext}</p>}
          {imported.skipped.length > 0 && (
            <table className="mt-2 w-full text-left">
              <caption className="text-left font-semibold">{UI.importSkippedHeading}</caption>
              <thead>
                <tr>
                  <th scope="col" className="py-1 pr-4">
                    {UI.importRow}
                  </th>
                  <th scope="col" className="py-1">
                    {UI.importReason}
                  </th>
                </tr>
              </thead>
              <tbody>
                {imported.skipped.map((row) => (
                  <tr key={row.row} className="border-t border-line align-top">
                    <td className="py-1 pr-4">{row.row}</td>
                    <td className="py-1">{row.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {imported && imported.leads.length === 0 && <p className="mt-3 font-medium">{UI.importNoLeads}</p>}

      {imported && imported.leads.length > 0 && !confirmed && (
        <div className="notice mt-3">
          <p className="font-medium">{UI.importNeedsProfile}</p>
          <Link href="/start" className="text-link">
            {UI.profileLink}
          </Link>
        </div>
      )}

      {ranked && (
        <>
          <ProfileSummary icp={ranked.icp} heading={ranked.profileHeading} />
          <Results key={ranked.key} list={ranked} />
        </>
      )}
    </>
  );
}
