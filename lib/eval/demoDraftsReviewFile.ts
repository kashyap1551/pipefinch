import { DEMO_DRAFT_JOBS, type DemoDraftJob, type PreparedDraft } from "../demo/prepared";
import { checkDraft } from "../email/draftCheck";
import { DRAFT_MESSAGES } from "../email/draftMessages";
import { DRAFT_FIELDS, factValue, type Draft } from "../email/draftTypes";
import type { RedoRecord } from "./demoDraftsRedo";

// PF-42: the reading file for the reviewer, `npm run demo:drafts -- --review-file` → local-data/demo-drafts-review.md (git-ignored).
// For each job of the prepared file: the invented lead's facts, the old draft, the new draft, and what today's checks say of both.
// The reviewer marks each new draft "send as written", "small flaw" or "no". Pure; the script reads and writes the files.

const keyOf = (draft: { leadId: string; language: string }) => `${draft.leadId}\n${draft.language}`;
const draftOf = ({ subject, body, factsUsed }: PreparedDraft): Draft => ({ subject, body, factsUsed });

function verdict(draft: Draft, job: DemoDraftJob): string {
  const reasons = checkDraft(draft, job.input);
  return reasons.length ? `refused. ${reasons.join(" ").replace(DRAFT_MESSAGES.rejected, "").trim()}` : "pass";
}

const shown = ({ subject, body }: Draft) => `Subject: ${subject}\n\n${body}`;

function section(index: number, job: DemoDraftJob, entry: PreparedDraft, record: RedoRecord | undefined): string {
  const facts = DRAFT_FIELDS.flatMap((path) => {
    const value = factValue(job.input.lead, path);
    return value ? [`- ${path}: ${value}`] : [];
  });
  // Which draft is the new one: a replaced entry (marked unread) is new, the old draft is on the side; a refused new draft is on the side, the old one is the entry.
  const replaced = entry.reviewed === false && entry.redone !== undefined;
  const old = replaced ? record?.before : draftOf(entry);
  const fresh = replaced ? { draft: draftOf(entry), note: `by ${entry.provider ?? "unknown"}, ${entry.model}, ${entry.date}` } : record?.refused ? { draft: record.refused.draft, note: "(refused; the old draft stays)" } : null;

  const lines = [`### ${index}. ${job.leadId.replace("|", ", ")} (${job.language})`, "", "The invented lead:", ...facts, "", `The seller says: ${job.input.sellerDescription.trim()}`, ""];
  lines.push("Old draft", "", old ? `${shown(old)}\n\nOur checks on the old draft: ${verdict(old, job)}` : "The old draft was not kept (the file local-data/demo-drafts-redo.json does not hold it).", "");
  if (fresh) lines.push(`New draft ${fresh.note}`, "", `${shown(fresh.draft)}\n\nOur checks on the new draft: ${verdict(fresh.draft, job)}`);
  else lines.push("No new draft: this job was not redone.");
  lines.push("", "Mark: [ ] send as written [ ] small flaw [ ] no", "");
  return lines.join("\n");
}

/** The whole reading file. A job with no entry in the prepared file has no section. */
export function reviewFileText(entries: readonly PreparedDraft[], records: readonly RedoRecord[]): string {
  const byKey = new Map(entries.map((entry) => [keyOf(entry), entry]));
  const sideOf = new Map(records.map((record) => [keyOf(record), record]));
  const jobs = DEMO_DRAFT_JOBS.filter((job) => byKey.has(keyOf(job)));
  const sections = jobs.map((job, index) => section(index + 1, job, byKey.get(keyOf(job))!, sideOf.get(keyOf(job))));
  const newPass = jobs.filter((job) => byKey.get(keyOf(job))!.reviewed === false).length;
  const refused = jobs.filter((job) => sideOf.get(keyOf(job))?.refused && byKey.get(keyOf(job))!.reviewed !== false).length;
  return [
    "# Prepared drafts: the reviewer's reading file (PF-42)",
    "",
    "Local working file, not committed. The leads are invented. Our checks only say that a draft breaks no rule our code knows; they do not say it is good. Read each new draft and mark it.",
    "",
    `${jobs.length} jobs. New drafts that pass our checks: ${newPass}. New drafts our checks refused (the old draft stays): ${refused}. Not redone: ${jobs.length - newPass - refused}.`,
    "",
    ...sections,
  ].join("\n");
}
