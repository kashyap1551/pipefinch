import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { OWNER_RUN } from "../ai/allowance";
import { createBudget } from "../ai/budget";
import { evalAiReport } from "../ai/failure";
import { getModel } from "../ai/model";
import { AI_STEPS } from "../ai/models";
import { stepModel } from "../ai/provider";
import { DEMO_ANSWERS } from "../demo/researchAnswers";
import { DEMO_SITES } from "../demo/researchSites";
import { EXAMPLES } from "../demo/examples";
import { draftEmail, serverDraftDeps } from "../email/draft";
import type { Draft } from "../email/draftTypes";
import { formToIcp, proposalToForm } from "../icp/form";
import { icpSchema, type Icp } from "../icp/types";
import { leadSchema, type Lead } from "../leads/types";
import { reasonsFor } from "../ranking/rank";
import { companyHost } from "../research/address";
import { readResearchInstructions } from "../research/instructions";
import { quoteOn, type Refusal } from "../research/quote";
import { fitScore } from "../research/score";
import { researchCompany, serverResearchDeps, type ResearchDeps } from "../research/service";
import type { Get, Page } from "../research/site";
import type { Research } from "../research/types";
import { REAL_CASES } from "./emailCases";
import { runEval } from "./run";

// PF-73 Phase B, run by scripts/pf73-b.ts: the real runs, with one budget over all of them.
//   profile   the eval of the profile builder, on today's model and on Claude Sonnet
//   drafts    the five draft cases on Claude Haiku, through the same checks as the app
//   research  research and brief for up to five companies the owner names; written to files for the owner to rate

export const BUDGET_USD = 2;
export const PARTS = ["profile", "drafts", "evals", "research"] as const;
export type Part = (typeof PARTS)[number];

export type Company = { name: string; domain: string; jobTitle?: string; industry?: string; sizeRange?: string; hqCountry?: string; role?: string; levels?: string[] };
export type ResearchList = { offer: string; icp?: unknown; companies: Company[] };

type Env = Record<string, string | undefined>;
type Budget = ReturnType<typeof createBudget>;
type Log = (line: string) => void;

const usd = (dollars: number) => `$${dollars.toFixed(4)}`;

/** `env` must hold ICP_EVAL_GO=yes, set by the owner for this run (runEval refuses without it). This code never sets it. */
export async function runProfilePart(env: Env, budget: Budget, log: Log): Promise<void> {
  const base = { ...env, AI_ENABLED: "true" };
  log(`\n=== Profile builder, today's model ===`);
  await runEval([], { ...base, AI_PROVIDER: "openrouter" }, { log, model: () => budget.watch(getModel(env)) });
  log(`\n=== Profile builder, ${AI_STEPS.profile.model} ===`);
  const anthropic = { ...base, AI_PROVIDER: "anthropic" };
  // The minute between two calls is for Groq's free plan; Anthropic needs none.
  await runEval([], anthropic, { log, model: () => budget.watch(stepModel("profile", anthropic)), pause: async () => {} });
}

/** `env` must hold EMAIL_EVAL_GO=yes, set by the owner for this run. This code never sets it. */
export async function runDraftsPart(env: Env, budget: Budget, log: Log): Promise<void> {
  if (env.EMAIL_EVAL_GO !== "yes") return log("No call was made. A real run of the drafts needs EMAIL_EVAL_GO=yes, set by the owner for that run.");
  const anthropic = { ...env, AI_ENABLED: "true", AI_PROVIDER: "anthropic" };
  log(`\n=== Drafts, ${AI_STEPS.draft.model} ===`);
  let accepted = 0;
  const shown: string[] = [];
  for (const input of REAL_CASES) {
    const result = await draftEmail(input, {
      ...serverDraftDeps(anthropic, OWNER_RUN, "pf73:b"),
      model: () => budget.watch(stepModel("draft", anthropic)),
      report: evalAiReport(log, env.ANTHROPIC_API_KEY),
      seen: (draft: Draft) => void shown.push(`\n--- ${input.id} ---\nSubject: ${draft.subject}\n\n${draft.body}`),
    });
    if (result.ok) accepted++;
    log(`${input.id}: ${result.ok ? "accepted" : `${result.error.kind}: ${result.error.message}`}`);
  }
  log(`${accepted} of ${REAL_CASES.length} accepted by the claim checks.`);
  shown.forEach(log);
}

const leadOf = (c: Company): Lead =>
  leadSchema.parse({
    // The brief needs no person: only the job title is sent to the AI.
    person: { fullName: "(no name)", firstName: null, lastName: null, jobTitle: c.jobTitle ?? null, role: c.role ?? null, levels: c.levels ?? [] },
    company: { name: c.name, domain: c.domain, sizeRange: c.sizeRange ?? null, industry: c.industry ?? null, hqCountry: c.hqCountry ?? null },
    source: "csv",
  });

const profileOf = (given: unknown): Icp => {
  if (given) return icpSchema.parse(given);
  const read = formToIcp(proposalToForm(EXAMPLES[0].proposal));
  if (!read.ok) throw new Error("the example profile is incomplete");
  return read.icp;
};

function report(company: Company, research: Research, score: ReturnType<typeof fitScore>, dropped: string[], refused: Refusal[]): string {
  const mark = (lang?: string) => (lang ? ` [${lang}]` : "");
  const facts = (heading: string, list: { text: string; quote: string; url: string; lang?: string }[]) => `### ${heading}\n${list.map((f) => `- ${f.text}\n  > ${f.quote}${mark(f.lang)}\n  ${f.url}`).join("\n") || "(nothing)"}`;
  return [
    `# ${company.name}`,
    `Pages read: ${research.pages.map((p) => p.url).join(" ")}`,
    `## Fit score ${score.score} of 10`,
    score.points.map((p) => (p.from === "profile" ? `- ${p.points}/${p.max} ${p.criterion}: ${p.outcome}` : `- +${p.points} ${p.type}: "${p.quote}"`)).join("\n"),
    `## Why now`,
    research.signals.map((s) => `- ${s.type}: "${s.quote}"${mark(s.lang)} ${s.url}`).join("\n") || "(nothing found)",
    `## Call prep brief`,
    research.brief
      ? [facts("What they do", research.brief.whatTheyDo), facts("What may be hurting them", research.brief.pains), `### Questions\n${research.brief.questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}`, facts("Openers", research.brief.openers)].join("\n\n")
      : `(no brief: ${research.noBrief})`,
    `## Left out by the checks`,
    [`Reasons without a quote on the page: ${research.droppedSignals}`, ...dropped.map((d) => `- ${d}`)].join("\n"),
    `## Refused quotes, and the rule that refused each`,
    refused.map((r) => `- ${r.part}: ${r.rule}\n  > ${r.quote}\n  ${r.url}${r.sentence ? `\n  Sentence: ${r.sentence}` : ""}`).join("\n") || "(none)",
    "",
  ].join("\n\n");
}

export type ResearchRun = { env: Env; budget: Budget; log: Log; list: ResearchList; folder: string; /** What the budget stops at, for the line that says how much is spent. */ limitUsd?: number; /** Saved pages and answers instead of the web and the AI. */ dry?: boolean };

const savedGet: Get = async (url) => {
  const page = DEMO_SITES[url.hostname]?.[url.pathname];
  return page ? { status: 200, contentType: "text/html", body: page } : { status: 404, contentType: "text/html", body: "" };
};

const savedModel = (host: string, step: "research" | "brief"): LanguageModel =>
  new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: "text", text: JSON.stringify(step === "research" ? DEMO_ANSWERS[host].signals : DEMO_ANSWERS[host].brief) }],
      finishReason: { unified: "stop", raw: "stop" },
      usage: { inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 0, text: 0, reasoning: 0 } },
      warnings: [],
    }),
  });

/** Returns how many reasons or facts shown have no verified source (the first pass bar: it must be 0). */
export async function runResearchPart({ env, budget, log, list, folder, limitUsd = BUDGET_USD, dry }: ResearchRun): Promise<number> {
  const anthropic = { ...env, AI_ENABLED: "true", DATA_ENABLED: "true", AI_PROVIDER: "anthropic" };
  const icp = profileOf(list.icp);
  mkdirSync(folder, { recursive: true });
  log(`\n=== Research and brief, ${dry ? "saved answers" : AI_STEPS.research.model} ===`);
  let unsourced = 0;
  const ratings = ["| # | Company | useful / not useful | Why |", "| - | - | - | - |"];
  for (const [index, company] of list.companies.slice(0, 5).entries()) {
    const host = companyHost(company.domain);
    const lead = leadOf(company);
    let pages: Page[] = [];
    let dropped: string[] = [];
    let refused: Refusal[] = [];
    const real = serverResearchDeps(anthropic, OWNER_RUN, "pf73:b");
    const deps: ResearchDeps = {
      ...real,
      instructions: readResearchInstructions,
      ...(dry && host ? { model: (step) => savedModel(host, step), get: savedGet, callRoute: undefined } : { model: (step) => budget.watch(stepModel(step, anthropic)) }),
      report: evalAiReport(log, env.ANTHROPIC_API_KEY),
      seen: (found) => {
        pages = found.pages;
        dropped = found.dropped;
        refused = found.refused;
      },
    };
    const result = await researchCompany({ lead, sellerDescription: list.offer }, deps);
    if (!result.ok) {
      log(`${index + 1}. ${company.name}: no research (${result.error.kind}). ${result.error.message}`);
      continue;
    }
    const { research } = result;
    const reasons = reasonsFor(lead, icp);
    const score = fitScore(reasons, research.signals);
    const same = JSON.stringify(fitScore(reasons, research.signals)) === JSON.stringify(score);
    const brief = research.brief;
    // Looked up a second time, apart from the check that let them through.
    const shown = [...research.signals, ...(brief ? [...brief.whatTheyDo, ...brief.pains, ...brief.openers] : [])];
    const missing = shown.filter((s) => !quoteOn(s.quote, s.url, pages)).length;
    unsourced += missing;
    const file = join(folder, `${index + 1}-${host}.md`);
    writeFileSync(file, report(company, research, score, dropped, refused));
    ratings.push(`| ${index + 1} | ${company.name} | | |`);
    log(`${index + 1}. ${company.name}: score ${score.score}, same twice: ${same ? "yes" : "NO"}; ${research.signals.length} reasons (${research.droppedSignals} left out); ${brief ? `${brief.questions.length} questions, ${dropped.length} sentences left out` : `no brief (${research.noBrief})`}; without a source: ${missing}. ${file}`);
    log(`   Spent so far: ${usd(budget.spentUsd())} of ${usd(limitUsd)}`);
  }
  writeFileSync(join(folder, "ratings.md"), `${ratings.join("\n")}\n`);
  log(`Pass bar 1, shown without a verified source: ${unsourced} (must be 0). To rate: ${join(folder, "ratings.md")}`);
  return unsourced;
}
