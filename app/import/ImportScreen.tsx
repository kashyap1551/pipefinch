"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { decodeCsv, fileKind } from "@/lib/csv/decode";
import { importCsv, readColumns, type ChoosableField, type ImportResult } from "@/lib/csv/import";
import { SAMPLE_FILE_NAME, sampleCsv } from "@/lib/csv/sample";
import { countryName, industryName } from "@/lib/leads/display";
import { rankLeads } from "@/lib/ranking/rank";
import { importSlot, MAX_SAVED_LEADS, profileIdOf, realProfiles } from "@/lib/workspace/store";
import { downloadCsv } from "../download";
import { fill } from "../fill";
import { OwnerAccess } from "../OwnerAccess";
import { ProfileSummary } from "../ProfileSummary";
import { Results } from "../results/Results";
import { nextSerial, useSession, type OpenList } from "../session";
import { UI } from "../wording";
import { useWorkspace } from "../workspace/useWorkspace";
import { ColumnChoice } from "./Columns";

// A CSV file read in the browser: what each column was read as, what could not be used and why, and the rest ranked against the
// confirmed profile. Nothing is uploaded: the file's text stays in the page's memory.

const MAX_BYTES = 2_000_000;
/** More skipped rows than this are folded away, so that the ranked list stays near. */
const SKIPPED_IN_SIGHT = 10;
/** How many words are named in a line before the rest is only counted by leaving it out. */
const WORDS_SHOWN = 8;

type Read = Extract<ImportResult, { ok: true }>;

const SKIPPED_FILE_NAME = "pipefinch-skipped-rows.csv";
/** The row numbers and reasons, as a file to work from. Both are our own words and numbers. */
const skippedCsv = (skipped: Read["skipped"]) =>
  `\uFEFF${[[UI.importRow, UI.importReason], ...skipped.map((r) => [String(r.row), r.message])].map((line) => line.map((c) => `"${c.replaceAll('"', '""')}"`).join(",")).join("\r\n")}\r\n`;

const NOT_READ_FIELD = { industry: UI.fieldIndustry, size: UI.fieldSize, hqCountry: UI.fieldCountry } as const;

function SkippedRows({ skipped }: { skipped: Read["skipped"] }) {
  return (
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
        {skipped.map((row) => (
          <tr key={row.row} className="border-t border-line align-top">
            <td className="py-1 pr-4">{row.row}</td>
            <td className="py-1">{row.message}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ImportScreen() {
  const { confirmed, setConfirmed, imported, setImported, setList } = useSession();
  const workspace = useWorkspace();
  const saved = workspace ? realProfiles(workspace.workspace) : [];
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState(false);
  const run = useRef(0);
  const listArea = useRef<HTMLDivElement>(null);
  // PF-106: after a reload the file is gone from the page, but what was ranked is kept: say where.
  const rankedBefore = Object.values(workspace?.workspace.lists ?? {}).some((list) => list.source === "import");

  const result = useMemo(() => (imported ? importCsv(imported.text, imported.choice) : null), [imported]);
  const columns = useMemo(() => (imported ? readColumns(imported.text, imported.choice) : null), [imported]);
  const read = result?.ok ? result : null;
  const said = problem || (result && !result.ok ? result.error.message : "");

  async function take(file: File | undefined) {
    if (!file) return;
    const ticket = nextSerial();
    run.current = ticket;
    setImported(null);
    setProblem("");
    if (file.size > MAX_BYTES) return setProblem(UI.importTooBig);
    let text;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const kind = fileKind(bytes);
      if (ticket !== run.current) return; // another file was chosen meanwhile
      if (kind !== "text") return setProblem(kind === "excel" ? UI.importExcel : UI.importNotCsv);
      text = decodeCsv(bytes);
      const first = importCsv(text);
      if (!first.ok && first.error.kind === "empty_file") return setProblem(first.error.message);
    } catch {
      if (ticket === run.current) setProblem(UI.importFailed);
      return;
    }
    setImported({ text, choice: {}, run: ticket, fileName: file.name });
  }

  function choose(field: ChoosableField, column: number | null) {
    if (imported) setImported({ ...imported, choice: { ...imported.choice, [field]: column }, run: nextSerial() });
  }

  function drop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    void take(e.dataTransfer.files[0]);
  }

  const ranked = useMemo<OpenList | null>(() => {
    if (!imported || !read || !confirmed || read.leads.length === 0) return null;
    return {
      ...rankLeads(read.leads, confirmed.icp),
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
  }, [imported, read, confirmed]);

  // The leads page shows the same list.
  useEffect(() => {
    if (ranked) setList(ranked);
  }, [ranked, setList]);

  const wordOf = (field: "industry" | "hqCountry", value: string) => (field === "industry" ? industryName(value) : countryName(value));

  return (
    <>
      <section
        aria-labelledby="import-heading"
        className={`card ${over ? "border-accent" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <h2 id="import-heading" className="card-heading">
          {UI.importLead}
        </h2>
        {/* PF-107: the whole way in one line. */}
        <ol aria-label={UI.importStepsName} className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 font-medium">
          {[UI.importStepFile, UI.importStepWho, UI.importStepList].map((step, index) => (
            <li key={step}>
              {index + 1}. {step}
            </li>
          ))}
        </ol>
        <p id="import-note" className="mt-1 text-muted">
          {UI.importNote}
        </p>
        <div className={`mt-3 rounded-xl border border-dashed p-3 ${over ? "border-accent bg-sunken" : "border-line"}`}>
          <p className="mb-2">{UI.importDrop}</p>
          <label htmlFor="csv" className="block font-semibold">
            {UI.importFile}
          </label>
          <input
            id="csv"
            type="file"
            accept=".csv,.tsv,.txt,text/csv"
            aria-describedby="import-note import-formats"
            className="input mt-1 w-full max-w-md py-2.5"
            onChange={(e) => {
              const file = e.target.files?.[0];
              // Emptied, so that the same file chosen again after it was fixed is read again.
              e.target.value = "";
              void take(file);
            }}
          />
          <p id="import-formats" className="mt-1 text-xs text-muted">
            {UI.importFormats}
          </p>
          {imported && <p className="mt-1 break-words">{fill(UI.importChosen, { name: imported.fileName })}</p>}
        </div>
        <p className="mt-2">
          <button type="button" className="btn" onClick={() => downloadCsv(sampleCsv(), SAMPLE_FILE_NAME)}>
            {UI.importSample}
          </button>
        </p>
        <details className="mt-2">
          <summary className="min-h-10 cursor-pointer content-center font-semibold">{UI.importColumnsHeading}</summary>
          <ul className="mt-1 list-disc pl-5">
            {[UI.importColumnsNeeded, UI.importColumnsRead, UI.importColumnsCountry, UI.importColumnsOther].map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
        {!imported && rankedBefore && (
          <p className="mt-2">
            {UI.importSavedEarlier}{" "}
            <Link href="/workspace" className="text-link">
              {UI.workspaceLink}
            </Link>
            .
          </p>
        )}
        {said && (
          <p role="alert" className="notice mt-2 border-accent font-medium">
            {said}
          </p>
        )}
      </section>
      <p role="status" className="sr-only">
        {read ? UI.importReady : ""}
      </p>

      {imported && columns && (
        <div className="card mt-2 flex flex-col gap-2">
          {read && (
            <p>
              {UI.importRead}: {read.leads.length}. {UI.importSkipped}: {read.skipped.length}.
            </p>
          )}
          {columns.ask.map(({ column, field }) => (
            <div key={column} className="notice">
              <p className="font-medium break-words">{fill(UI.importAsk, { column: columns.headers[column] })}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className="btn-primary" onClick={() => choose(field as ChoosableField, column)}>
                  {UI.importAskYes}
                </button>
                <button type="button" className="btn" onClick={() => choose(field as ChoosableField, null)}>
                  {UI.importAskNo}
                </button>
              </div>
            </div>
          ))}
          {/* Open when the file cannot be read without the person's word. */}
          <details key={read ? "read" : "refused"} open={!read}>
            <summary className="min-h-10 cursor-pointer content-center font-semibold">{UI.importColumnsYours}</summary>
            <ColumnChoice columns={columns} onChoose={choose} />
          </details>
          {read && read.columns.ignored.length > 0 && (
            <p className="break-words">
              {UI.importIgnored}: {read.columns.ignored.join(", ")}
            </p>
          )}
          {read && read.readAs.length > 0 && (
            <p className="break-words">
              {UI.importReadAs}: {read.readAs.slice(0, WORDS_SHOWN).map((w) => fill(UI.importReadAsOne, { from: w.from, to: wordOf(w.field, w.to), count: w.count })).join(", ")}
            </p>
          )}
          {read && read.notRead.length > 0 && (
            <p className="break-words">
              {UI.importNotRead}: {read.notRead.slice(0, WORDS_SHOWN).map((w) => fill(UI.importNotReadOne, { field: NOT_READ_FIELD[w.field], from: w.from, count: w.count })).join(", ")}
            </p>
          )}
          {read && read.repeats.length > 0 && <p>{fill(UI.importRepeats, { count: read.repeats.length, rows: read.repeats[0].join(", ") })}</p>}
          {read && read.skipped.length > 0 && (
            <div>
              <p>{UI.importSkippedNext}</p>
              <p className="mt-1">
                <button type="button" className="btn" onClick={() => downloadCsv(skippedCsv(read.skipped), SKIPPED_FILE_NAME)}>
                  {UI.importSkippedDownload}
                </button>
              </p>
              {read.skipped.length > SKIPPED_IN_SIGHT ? (
                <details>
                  <summary className="min-h-10 cursor-pointer content-center font-semibold">{UI.importSkippedShow}</summary>
                  <SkippedRows skipped={read.skipped} />
                </details>
              ) : (
                <SkippedRows skipped={read.skipped} />
              )}
            </div>
          )}
          {read && read.leads.length > 0 && <p className="text-muted">{UI.importConsent}</p>}
          {/* The list stands below the profile; this goes straight to it. */}
          {ranked && (
            <button
              type="button"
              className="btn-primary self-start"
              onClick={() => {
                listArea.current?.scrollIntoView({ block: "start" });
                listArea.current?.focus({ preventScroll: true });
              }}
            >
              {fill(UI.seeRanked, { count: ranked.ranked.length })}
            </button>
          )}
          {ranked && ranked.ranked.length > MAX_SAVED_LEADS && <p>{fill(UI.importSavedFirst, { max: MAX_SAVED_LEADS, count: ranked.ranked.length })}</p>}
        </div>
      )}

      {read && read.leads.length === 0 && <p className="mt-3 font-medium">{UI.importNoLeads}</p>}

      {/* With no file yet, or a file and no profile: say who is being looked for. */}
      {!confirmed && ((read && read.leads.length > 0) || saved.length > 0) && (
        <div className="notice mt-3">
          {read && read.leads.length > 0 && (
            <>
              <p className="font-medium">{UI.importNeedsProfile}</p>
              <Link href="/start?for=list" className="btn-primary mt-2">
                {UI.profileLink}
              </Link>
            </>
          )}
          {saved.length > 0 && (
            <div className="mt-1">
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
        </div>
      )}

      {ranked && (
        <>
          <ProfileSummary icp={ranked.icp} heading={ranked.profileHeading} />
          <div ref={listArea} tabIndex={-1} className="scroll-mt-16">
            <Results key={ranked.key} list={ranked} />
          </div>
        </>
      )}
      <div className="mt-2">
        <OwnerAccess />
      </div>
    </>
  );
}
