import { z } from "zod";
import { checkDraft } from "../email/draftCheck";
import { leadForDraft } from "../email/draftRequest";
import { DRAFT_FIELDS, draftReasonSchema, LANGUAGES, type Draft, type DraftInput, type DraftReason, type Language } from "../email/draftTypes";
import { draftView, type DraftAnswer, type DraftView } from "../email/draftView";
import { formToIcp, proposalToForm } from "../icp/form";
import type { Lead } from "../leads/types";
import { leadKey } from "../workspace/store";
import { EXAMPLE_LEADS } from "./exampleLeads";
import { EXAMPLE_IDS, EXAMPLES, type Example, type ExampleId } from "./examples";

// Drafts the AI wrote ONCE, in advance, for the invented demo leads: the owner's run of `npm run demo:drafts` writes them to
// preparedDrafts.json, and the demo shows them without any request. Nothing here is for a real lead. Pure; safe to load in the browser.

/** The file's shape: one entry for each lead and language, sorted by both. */
export const preparedSchema = z.array(
  z.strictObject({
    /** The demo lead: "full name|company" (leadKey). */
    leadId: z.string().min(1),
    language: z.enum(LANGUAGES),
    subject: z.string().min(1),
    body: z.string().min(1),
    factsUsed: z.array(z.strictObject({ fieldPath: z.enum(DRAFT_FIELDS), value: z.string() })),
    /** The fingerprint of the request that was answered, the model asked, and the day. */
    requestHash: z.string().regex(/^[0-9a-f]{10}$/),
    model: z.string().min(1),
    date: z.iso.date(),
    /** PF-42: set by `--redo-all` on a replaced draft: the provider that wrote it. */
    provider: z.enum(["groq", "openrouter"]).optional(),
    /** PF-42: `false` until the reviewer has read the draft; the demo shows no draft marked `false`. No mark: read, as the 33 of 2026-12-05. */
    reviewed: z.boolean().optional(),
    /** PF-42: the request hash a `--redo-all` run has already asked for this job; the same run started again does not ask (or pay) twice. */
    redone: z.string().regex(/^[0-9a-f]{10}$/).optional(),
    /** PF-97: the reason found by the research that the draft was written from (the company's own words); absent where it was written from the record alone. */
    reason: draftReasonSchema.optional(),
    /** PF-97: "email-6" for a draft written with the instructions of PF-97 (first name, the reason first, under 90 words); absent for the older ones. */
    promptVersion: z.string().min(1).optional(),
    /** PF-43: the request hash a `--redo-refused` run has already asked for this job; set where the new draft was refused too, so that the same run started again does not pay twice. */
    redoneRefused: z.string().regex(/^[0-9a-f]{10}$/).optional(),
  }),
);

export type PreparedDraft = z.infer<typeof preparedSchema>[number];

/** A file's drafts; a file without the shape gives none, and the demo shows its template. */
export function readPrepared(file: unknown): PreparedDraft[] {
  const read = preparedSchema.safeParse(file);
  return read.success ? read.data : [];
}

/** What the demo's own request for a draft would hold: the lead as the page sends it, with its example's profile and description. */
export function demoDraftInput(example: Example, lead: Lead, language: Language): DraftInput {
  const read = formToIcp(proposalToForm(example.proposal));
  if (!read.ok) throw new Error(`the example ${example.id} has an incomplete profile`);
  return { lead: leadForDraft(lead), icp: read.icp, sellerDescription: example.description, language };
}

/** The languages prepared for each market's leads. */
const PREPARED_LANGUAGES: Record<ExampleId, readonly Language[]> = { US: ["en"], UK: ["en"], IN: ["en"], SE: ["en"], DE: ["en", "de"] };

const exampleOf = (id: ExampleId) => EXAMPLES.find((e) => e.id === id)!;

export type DemoDraftJob = { leadId: string; language: Language; input: DraftInput };

/** Every draft to prepare: English for all demo leads, and German too for those of the German example. */
export const DEMO_DRAFT_JOBS: readonly DemoDraftJob[] = EXAMPLE_IDS.flatMap((id) =>
  PREPARED_LANGUAGES[id].flatMap((language) => EXAMPLE_LEADS[id].map((lead) => ({ leadId: leadKey(lead), language, input: demoDraftInput(exampleOf(id), lead, language) }))),
);

/**
 * The prepared draft to show for this lead, or null. Only for a demo lead, only while the list's description is the one the draft
 * was written for (under another business's description it would sell the wrong thing), only if today's checks accept it, and (PF-42)
 * only if the reviewer has read it: an entry marked `reviewed: false` is not shown.
 */
export function preparedDraft(lead: Lead, language: Language, sellerDescription: string, prepared: readonly PreparedDraft[]): Draft | null {
  if (lead.source !== "demo") return null;
  const key = leadKey(lead);
  const id = EXAMPLE_IDS.find((market) => EXAMPLE_LEADS[market].some((known) => leadKey(known) === key));
  if (!id) return null;
  const example = exampleOf(id);
  if (sellerDescription.trim() !== example.description) return null;
  const entry = prepared.find((p) => p.leadId === key && p.language === language);
  if (!entry || entry.reviewed === false) return null; // PF-42: a new draft nobody has read is not shown
  const draft: Draft = { subject: entry.subject, body: entry.body, factsUsed: entry.factsUsed };
  // PF-97: the reason it was written from is part of what it is checked against.
  const input: DraftInput = { ...demoDraftInput(example, lead, language), ...(entry.reason ? { reason: entry.reason } : {}) };
  return checkDraft(draft, input).length ? null : draft;
}

export type DraftAsked = { lead: Lead; language: Language; sellerDescription: string; prepared: readonly PreparedDraft[]; /** PF-97: the reason the research found, for the template that stands in after an error. */ reason?: DraftReason | null };

/** What a press on "Draft first email" shows: the prepared draft with no request at all, or else the answer of `ask`. */
export async function draftOnPress({ lead, language, sellerDescription, prepared, reason }: DraftAsked, ask: () => Promise<DraftAnswer>): Promise<{ view: DraftView; afterError: boolean }> {
  const ready = preparedDraft(lead, language, sellerDescription, prepared);
  if (ready) return { view: { source: "prepared", draft: ready }, afterError: false };
  const answer = await ask();
  return { view: draftView(answer, lead, language, reason), afterError: !answer.ok };
}
