import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { OWNER_RUN } from "../ai/allowance";
import { createBudget } from "../ai/budget";
import { evalAiReport, isSpendStop } from "../ai/failure";
import { DEFAULT_OPENROUTER_MODEL, getDraftModel } from "../ai/draftProvider";
import { demoDraftInput, type PreparedDraft } from "../demo/prepared";
import { EXAMPLE_LEADS } from "../demo/exampleLeads";
import { EXAMPLES } from "../demo/examples";
import { demoResearch } from "../demo/research";
import { draftEmail, serverDraftDeps, type DraftDeps } from "../email/draft";
import { ASKED_WORDS, checkDraft, greetsByFirstName, reasonUsedReasons } from "../email/draftCheck";
import { pickReason } from "../email/draftReason";
import type { Draft, DraftInput } from "../email/draftTypes";
import { PRICE_PER_MILLION, PRICES_READ, estimateRun, usd } from "./cost";
import { leadKey } from "../workspace/store";

// PF-97: the draft that uses what the research found, tried on the 8 invented leads of the US example, new draft against old, for blind
// rating by the owner. `npm run pf97` is the free dry run (no call, no key); PF97_GO=yes npm run pf97 is the paid run (the owner's; cap
// US$0.20). Everything a real run writes goes to private/pf97/ (git ignores it). It never touches lib/demo/preparedDrafts.json: what
// the owner likes is moved there by a later round, after the rating.

export const LIMIT_USD = 0.2;
export const FOLDER = "private/pf97";
export const PRICE_SOURCE = `https://openrouter.ai/anthropic/claude-haiku-5.5 (list price, read ${PRICES_READ}; lib/eval/cost.ts)`;

export type Pf97Job = { leadId: string; name: string; jobTitle: string; company: string; input: DraftInput; old: PreparedDraft | null };

/** The 8 invented leads of the US example, each with the first reason its saved research finds (the draft step's own choice), and the old prepared draft. */
export async function pf97Jobs(prepared: readonly PreparedDraft[]): Promise<Pf97Job[]> {
  const example = EXAMPLES.find((e) => e.id === "US")!;
  const jobs: Pf97Job[] = [];
  for (const lead of EXAMPLE_LEADS.US) {
    const reason = pickReason((await demoResearch(lead, example.description))?.signals);
    const input: DraftInput = { ...demoDraftInput(example, lead, "en"), ...(reason ? { reason } : {}) };
    const leadId = leadKey(lead);
    jobs.push({ leadId, name: lead.person.fullName, jobTitle: lead.person.jobTitle ?? "", company: lead.company.name, input, old: prepared.find((p) => p.leadId === leadId && p.language === "en") ?? null });
  }
  return jobs;
}

// ---- what is counted for each new draft --------------------------------------------------------------------------------------

export type Compliance = {
  words: number;
  /** Under the 90 words the instructions ask for. */
  underWords: boolean;
  /** An English greeting by first name (true where there is nothing to ask). */
  firstName: boolean;
  /** Uses the reason it was given (null where it was given none). */
  usesReason: boolean | null;
  /** Today's code checks, as reasons; none means the draft would be shown. */
  checks: string[];
};

export const wordCount = (body: string): number => body.split(/\s+/).filter(Boolean).length;

export function complianceOf(draft: Draft, input: DraftInput): Compliance {
  return {
    words: wordCount(draft.body),
    underWords: wordCount(draft.body) < ASKED_WORDS,
    firstName: greetsByFirstName(draft.body, input),
    usesReason: input.reason ? reasonUsedReasons(draft, input).length === 0 : null,
    checks: checkDraft(draft, input),
  };
}

/** The bars of the real run, written before it: counted over the leads that were answered at all. */
export const BARS = { checksPass: 7, firstNameAndShort: 7, usesReason: 7, preferred: 6, of: 8 } as const;

export type RunScore = {
  asked: number;
  answered: number;
  passChecks: number;
  firstNameAndShort: number;
  usesReason: number;
  withReason: number;
  pass: { answered: boolean; checks: boolean; firstNameAndShort: boolean; usesReason: boolean; all: boolean };
};

export function scoreRun(rows: readonly { compliance: Compliance | null }[]): RunScore {
  const answered = rows.flatMap((r) => (r.compliance ? [r.compliance] : []));
  const passChecks = answered.filter((c) => c.checks.length === 0).length;
  const firstNameAndShort = answered.filter((c) => c.firstName && c.underWords).length;
  const withReason = answered.filter((c) => c.usesReason !== null).length;
  const usesReason = answered.filter((c) => c.usesReason === true).length;
  const pass = {
    answered: answered.length === rows.length,
    checks: passChecks >= BARS.checksPass,
    firstNameAndShort: firstNameAndShort >= BARS.firstNameAndShort,
    // every lead of the US example has a reason; with fewer in the run the bar is the number that had one
    usesReason: usesReason >= Math.min(BARS.usesReason, withReason),
  };
  return { asked: rows.length, answered: answered.length, passChecks, firstNameAndShort, usesReason, withReason, pass: { ...pass, all: pass.answered && pass.checks && pass.firstNameAndShort && pass.usesReason } };
}

// ---- the blind sheet --------------------------------------------------------------------------------------------------------

/** Which of the two comes first, for this lead: fixed by the lead, so that the same run always gives the same sheet. Not by the draft's quality. */
export function newComesFirst(leadId: string): boolean {
  let hash = 0;
  for (const char of leadId) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return hash % 2 === 0;
}

export type Pair = { job: Pf97Job; fresh: { subject: string; body: string } | null };

type Mail = { subject: string; body: string } | null;
const text = (mail: Mail) => (mail ? `Subject: ${mail.subject}\n\n${mail.body}` : "(no draft)");

/** What the owner reads: each lead, what the research found, and two emails in a mixed order. No word says which is which. */
export function blindSheet(pairs: readonly Pair[]): string {
  const parts = pairs.map(({ job, fresh }, index) => {
    const [one, two]: Mail[] = newComesFirst(job.leadId) ? [fresh, job.old] : [job.old, fresh];
    const reason = job.input.reason ? `The company's own words found by the research: “${job.input.reason.quote}”` : "The research found nothing to use.";
    return [
      `## ${index + 1}. ${job.name}, ${job.jobTitle}, ${job.company}`,
      "",
      reason,
      "",
      "**Email 1**",
      "",
      "```",
      text(one),
      "```",
      "",
      "**Email 2**",
      "",
      "```",
      text(two),
      "```",
      "",
      "Which would you rather send?  1 / 2 / neither:",
      "Does it use what the research found?  Email 1: yes / no     Email 2: yes / no",
      "Anything in it that is not true or not in the record?  Email 1: ______  Email 2: ______",
      "",
    ].join("\n");
  });
  return ["# PF-97: which email would you send? (blind)", "", "Eight invented leads. For each, two emails in a mixed order. Do not open KEY.md until you have marked all eight.", "", ...parts].join("\n");
}

/** Which was which, and what the code counted. Opened after the rating. */
export function keySheet(pairs: readonly Pair[], score: RunScore, rows: readonly { leadId: string; compliance: Compliance | null }[]): string {
  const lines = pairs.map(({ job }, index) => {
    const row = rows.find((r) => r.leadId === job.leadId);
    const c = row?.compliance;
    const counted = c ? `${c.words} words; first name ${c.firstName ? "yes" : "NO"}; uses the reason ${c.usesReason === null ? "n/a" : c.usesReason ? "yes" : "NO"}; code checks ${c.checks.length ? `REFUSED: ${c.checks.join(" ")}` : "pass"}` : "no draft";
    return `${index + 1}. ${job.name}: Email 1 is the ${newComesFirst(job.leadId) ? "NEW" : "OLD"} one, Email 2 the ${newComesFirst(job.leadId) ? "OLD" : "NEW"} one. New draft: ${counted}.`;
  });
  return [
    "# PF-97: the key (open it after you have marked the sheet)",
    "",
    ...lines,
    "",
    `Counted by code over ${score.answered} new drafts: ${score.passChecks} pass today's checks (bar ${BARS.checksPass}), ${score.firstNameAndShort} greet by first name and are under ${ASKED_WORDS} words (bar ${BARS.firstNameAndShort}), ${score.usesReason} of ${score.withReason} use the reason (bar ${Math.min(BARS.usesReason, score.withReason)}).`,
    `Your bar: the new email preferred in at least ${BARS.preferred} of ${BARS.of}, and none that says something untrue.`,
    "",
  ].join("\n");
}

// ---- the dry run -------------------------------------------------------------------------------------------------------------

export function describeDry(jobs: readonly Pf97Job[]): string[] {
  const { inputTokens, likelyUsd, worstUsd } = estimateRun(jobs.map((j) => j.input));
  return [
    "DRY RUN: no call was made, no key was read.",
    `Leads: ${jobs.length}, the invented leads of the US example; one English draft each, with the new instructions (docs/wording/EMAIL-INSTRUCTIONS.md, DRAFT).`,
    ...jobs.map((j) => `  - ${j.name} (${j.jobTitle}, ${j.company}): ${j.input.reason ? `reason (${j.input.reason.type}): “${j.input.reason.quote}”` : "no reason found"}; old prepared draft: ${j.old ? "yes" : "none"}`),
    `Model: Claude Haiku 5.5 (${DEFAULT_OPENROUTER_MODEL} on OpenRouter), the draft step's own settings.`,
    `Tokens (estimated, counted high): about ${inputTokens} in.`,
    `Price per million tokens: $${PRICE_PER_MILLION.input.toFixed(2)} in, $${PRICE_PER_MILLION.output.toFixed(2)} out. Source: ${PRICE_SOURCE}.`,
    `Estimated cost: ${usd(likelyUsd)}. Worst case (every answer uses all the tokens it may): ${usd(worstUsd)}.`,
    `Cap of the real run: $${LIMIT_USD.toFixed(2)}. The run stops before a call that could pass it.`,
    "It writes only to private/pf97/ (the sheet to rate, the key, the answers). It does not change lib/demo/preparedDrafts.json.",
    "The real run is PF97_GO=yes npm run pf97 (the owner's).",
  ];
}

// ---- the paid run ------------------------------------------------------------------------------------------------------------

type Env = Record<string, string | undefined>;
type Budget = ReturnType<typeof createBudget>;

export type RunResult = {
  ran: boolean;
  why?: string;
  costUsd: number;
  rows: { leadId: string; draft: Draft | null; accepted: boolean; refusedBy: string | null; compliance: Compliance | null }[];
  score?: RunScore;
};

export type Run = {
  env: Env;
  budget: Budget;
  log: (line: string) => void;
  jobs: readonly Pf97Job[];
  folder: string;
  /** For the tests only: the real run leaves them as they are (OpenRouter's Haiku, behind the budget). */
  override?: Partial<DraftDeps>;
};

export async function runPf97({ env, budget, log, jobs, folder, override }: Run): Promise<RunResult> {
  const route: Env = { ...env, AI_ENABLED: "true", DRAFT_PROVIDER: "openrouter" };
  mkdirSync(folder, { recursive: true });
  const rows: RunResult["rows"] = [];
  let why: string | undefined;
  for (const job of jobs) {
    let written: Draft | null = null;
    let stopped = false;
    const deps: DraftDeps = {
      ...serverDraftDeps(route, OWNER_RUN, undefined),
      callRoute: undefined,
      model: () => budget.watch(getDraftModel(route)),
      maxRetries: 0,
      seen: (draft) => {
        written = draft;
      },
      report: (error, context) => {
        if (isSpendStop(error) || (error instanceof Error && error.name === "BudgetStopError") || (error instanceof Error && error.cause instanceof Error && error.cause.name === "BudgetStopError")) stopped = true;
        evalAiReport(log, route.OPENROUTER_API_KEY)(error, context);
      },
      ...override,
    };
    const result = await draftEmail(job.input, deps);
    const draft = written ?? (result.ok && result.source === "ai" ? result.draft : null);
    const accepted = result.ok && result.source === "ai";
    rows.push({ leadId: job.leadId, draft, accepted, refusedBy: result.ok ? null : result.error.message, compliance: draft ? complianceOf(draft, job.input) : null });
    log(`${job.name}: ${draft ? (accepted ? "a draft, accepted by the code checks" : "a draft, REFUSED by the code checks") : "no draft"}`);
    if (stopped) {
      why = "stopped before the budget";
      log("Stopped: one more call could pass the cap. The leads after this one were not asked.");
      for (const rest of jobs.slice(rows.length)) rows.push({ leadId: rest.leadId, draft: null, accepted: false, refusedBy: "not asked", compliance: null });
      break;
    }
  }
  const pairs: Pair[] = jobs.map((job) => ({ job, fresh: rows.find((r) => r.leadId === job.leadId)?.draft ?? null }));
  const answered = rows.some((r) => r.draft);
  const score = answered ? scoreRun(rows) : undefined;
  const run: RunResult = { ran: answered, ...(why ? { why } : {}), costUsd: budget.spentUsd(), rows, ...(score ? { score } : {}) };
  writeFileSync(join(folder, "SHEET-to-rate.md"), blindSheet(pairs));
  writeFileSync(join(folder, "KEY.md"), keySheet(pairs, score ?? scoreRun([]), rows));
  writeFileSync(join(folder, "result.json"), JSON.stringify(run, null, 2));
  return run;
}

export function describeRun(run: RunResult): string[] {
  const out = [`Model: Claude Haiku 5.5 (OpenRouter). Cost: ${usd(run.costUsd)} of $${LIMIT_USD.toFixed(2)}.`];
  if (!run.score) return [...out, `NOT RUN: ${run.why ?? "no answer"}.`];
  const { answered, asked, passChecks, firstNameAndShort, usesReason, withReason, pass } = run.score;
  out.push(`Answered: ${answered} of ${asked}.`);
  out.push(`Bar 1, at least ${BARS.checksPass} pass the code checks: ${passChecks} — ${pass.checks ? "PASS" : "FAIL"}.`);
  out.push(`Bar 2, at least ${BARS.firstNameAndShort} greet by first name and are under ${ASKED_WORDS} words: ${firstNameAndShort} — ${pass.firstNameAndShort ? "PASS" : "FAIL"}.`);
  out.push(`Bar 3, at least ${Math.min(BARS.usesReason, withReason)} of ${withReason} use the reason: ${usesReason} — ${pass.usesReason ? "PASS" : "FAIL"}.`);
  out.push(`Bar 4 is yours: open private/pf97/SHEET-to-rate.md, mark all eight, then open KEY.md (the new one preferred in at least ${BARS.preferred} of ${BARS.of}, nothing untrue).`);
  return out;
}
