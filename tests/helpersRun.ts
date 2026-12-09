import { readFileSync } from "node:fs";
import { DEMO_DRAFT_JOBS, type DemoDraftJob } from "@/lib/demo/prepared";
import { LANGUAGES, type Draft, type FactUsed, type Language } from "@/lib/email/draftTypes";

// The owner's run of `npm run demo:drafts` on 2026-12-05 (PF-18): its Terminal output, about invented leads only. It prints all 48
// drafts in full: each rejected one as it came, and each accepted one after the table.

export const RUN_FILE = "docs/quality/demo-drafts-run-2026-12-05.txt";

export type RunDraft = { leadId: string; language: Language; accepted: boolean; reason: string; draft: Draft };

const BLOCK = /^--- (.+?) \((en|de)\): (accepted|rejected) ---\n(?:Reason: (.*)\n)?Subject: (.*)\n\n([\s\S]*?)\n\nFacts used: (.*)$/gm;

const factsOf = (line: string): FactUsed[] =>
  line.split("; ").map((fact) => {
    const at = fact.indexOf(" = ");
    return { fieldPath: fact.slice(0, at) as FactUsed["fieldPath"], value: fact.slice(at + 3) };
  });

// PF-43: read and parsed once for the whole test file; it was read again on every call, 33 times in one test, and that test came near its limit.
let parsed: RunDraft[] | null = null;

export function runDrafts(): RunDraft[] {
  parsed ??= [...readFileSync(RUN_FILE, "utf8").matchAll(BLOCK)].map(([, leadId, language, result, reason = "", subject, body, facts]) => ({
    leadId,
    language: LANGUAGES.find((l) => l === language)!,
    accepted: result === "accepted",
    reason,
    draft: { subject, body, factsUsed: factsOf(facts) },
  }));
  return parsed;
}

/**
 * Three job titles the run saw and the demo no longer has (PF-68 took the country out of them: "Operations Director, United States").
 * The run's drafts are checked against its leads as they were that day; the facts a draft lists are what its record said then.
 */
const TITLES_OF_THE_RUN: Record<string, string> = {
  "Morgan Test|Demo Haulage Corp.": "Operations Director, United States",
  "Ellis Example|Demo Drinks SAS": "Operations Manager, Ireland",
  "Karin Sample|Demo Sol Oy": "Head of Operations, Sweden",
};

export function jobOf(leadId: string, language: Language): DemoDraftJob {
  const job = DEMO_DRAFT_JOBS.find((j) => j.leadId === leadId && j.language === language)!;
  const title = TITLES_OF_THE_RUN[leadId];
  if (!title) return job;
  return { ...job, input: { ...job.input, lead: { ...job.input.lead, person: { ...job.input.lead.person, jobTitle: title } } } };
}

/** The run's draft for a lead, by the person's name (each demo lead has its own). */
export function runDraft(name: string, language: Language): RunDraft {
  const found = runDrafts().filter((r) => r.leadId.startsWith(`${name}|`) && r.language === language);
  if (found.length !== 1) throw new Error(`${found.length} drafts for ${name} (${language}) in the run`);
  return found[0];
}
