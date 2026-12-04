"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { decodeCsv } from "@/lib/csv/decode";
import { importCsv } from "@/lib/csv/import";
import { rankLeads } from "@/lib/ranking/rank";
import { OwnerAccess } from "../OwnerAccess";
import { control } from "../profile/ChipField";
import { ProfileSummary } from "../ProfileSummary";
import { Results } from "../results/Results";
import { useSession } from "../session";
import { UI } from "../wording";

// A CSV file read in the browser: what was skipped and why, and the rest ranked against the confirmed profile. Nothing is uploaded.

const MAX_BYTES = 2_000_000;

export function ImportScreen() {
  const { confirmed, imported, setImported } = useSession();
  const [problem, setProblem] = useState("");
  const run = useRef(imported?.run ?? 0);

  async function read(file: File | undefined) {
    const ticket = ++run.current;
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
    setImported({ leads: result.leads, skipped: result.skipped, ignored: result.columns.ignored, run: ticket });
  }

  const ranking = imported && confirmed ? rankLeads(imported.leads, confirmed.icp) : null;

  return (
    <>
      <p id="import-note" className="mt-4 border-l-4 border-orange bg-white px-4 py-3 text-sm">
        {UI.importNote}
      </p>
      <OwnerAccess />
      <label htmlFor="csv" className="mt-4 block font-semibold">
        {UI.importFile}
      </label>
      <input id="csv" type="file" accept=".csv,text/csv" aria-describedby="import-note" className={`${control} mt-1 w-full py-2`} onChange={(e) => void read(e.target.files?.[0])} />
      {problem && (
        <p role="alert" className="mt-2 font-medium">
          {problem}
        </p>
      )}
      <p role="status" className="sr-only">
        {imported ? UI.importReady : ""}
      </p>

      {imported && (
        <div className="mt-4 bg-white px-4 py-3 text-sm">
          <p>
            {UI.importRead}: {imported.leads.length}. {UI.importSkipped}: {imported.skipped.length}.
          </p>
          {imported.ignored.length > 0 && (
            <p className="mt-1 break-words">
              {UI.importIgnored}: {imported.ignored.join(", ")}
            </p>
          )}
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
                  <tr key={row.row} className="border-t border-ink/15 align-top">
                    <td className="py-1 pr-4">{row.row}</td>
                    <td className="py-1">{row.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {imported && imported.leads.length === 0 && <p className="mt-4 font-medium">{UI.importNoLeads}</p>}

      {imported && imported.leads.length > 0 && !confirmed && (
        <div className="mt-4 border-l-4 border-orange bg-white px-4 py-3">
          <p className="font-medium">{UI.importNeedsProfile}</p>
          <Link href="/profile" className="inline-flex min-h-11 items-center font-semibold text-teal underline">
            {UI.profileLink}
          </Link>
        </div>
      )}

      {imported && imported.leads.length > 0 && confirmed && ranking && (
        <>
          <ProfileSummary icp={confirmed.icp} heading={UI.importProfile} />
          <Results key={imported.run} {...ranking} listName={UI.importListName} excludedName={UI.excludedByYours} icp={confirmed.icp} description={confirmed.description} keepAs="import" />
        </>
      )}
    </>
  );
}
