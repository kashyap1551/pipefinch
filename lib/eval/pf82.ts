import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { OWNER_RUN } from "../ai/allowance";
import type { createBudget } from "../ai/budget";
import { evalAiReport } from "../ai/failure";
import { stepModel } from "../ai/provider";
import { notInQuoteReasons } from "../email/draftCheck";
import { leadSchema, type Lead } from "../leads/types";
import { companyHost } from "../research/address";
import { readResearchInstructions } from "../research/instructions";
import { findQuote, type Refusal } from "../research/quote";
import { jobLine } from "../research/signals";
import { researchCompany, serverResearchDeps, type ResearchDeps } from "../research/service";
import type { Page } from "../research/site";
import type { Research } from "../research/types";

// PF-82: one real research for each of three real companies, through the default route (OpenRouter), run by scripts/pf82-research.ts.
// The pass bars are written in docs/rounds/PF-82.md, before the run. This file holds the judge of them, which is run on invented
// pages in tests/pf82.test.ts, and the runner. What a real site said is written only to private/pf82/ (git ignores it).

export const LIMIT_USD = 0.3;
/** Bar 2. */
export const MIN_REASONS = 3;

export type Company = { name: string; domain: string; jobTitle?: string; industry?: string; sizeRange?: string; hqCountry?: string };
export type CompanyList = { offer: string; companies: Company[] };

type Env = Record<string, string | undefined>;
type Budget = ReturnType<typeof createBudget>;
type Log = (line: string) => void;

export type Verdict = {
  bars: { ran: boolean; reasons: boolean; quotes: boolean; numbers: boolean };
  pass: boolean;
  reasons: number;
  quotesChecked: number;
  missingQuotes: string[];
  sentencesChecked: number;
  missingInQuote: string[];
  droppedSignals: number;
  droppedSentences: number;
};

/** Every quote that was shown, with the sentence that rests on it (reasons to call have none). */
function shownQuotes(research: Research): { quote: string; url: string; sentence?: string; hiring?: true }[] {
  const { brief } = research;
  return [
    ...research.signals.map(({ quote, url, type }) => ({ quote, url, ...(type === "hiring" || type === "hiring_sales" ? { hiring: true as const } : {}) })),
    ...(brief ? [...brief.whatTheyDo, ...brief.pains, ...brief.openers].map(({ text, quote, url }) => ({ quote, url, sentence: text })) : []),
  ];
}

/**
 * The four bars, on the pages read back from the saved file (not the copy in memory). Bars 3 and 4 repeat rules the product already
 * applies; here they are applied again, apart from the check that let the answer through. Whether a quote MEANS what its sentence
 * says is not checked by code.
 */
export function judgeResearch(research: Research, saved: readonly Page[], companyName: string): Verdict {
  const shown = shownQuotes(research);
  // PF-85: a hiring reason is found again by the rule the product applies to it (an open job's line may be a list entry); every other quote by the plain rule.
  const missingQuotes = shown.filter(({ quote, url, hiring }) => !findQuote(quote, url, saved, hiring ? jobLine : undefined).page).map(({ quote }) => quote);
  const sentences = shown.filter((s): s is { quote: string; url: string; sentence: string } => s.sentence !== undefined);
  const missingInQuote = sentences.flatMap(({ sentence, quote }) => notInQuoteReasons(sentence, quote, companyName).map((reason) => `${reason} — ${sentence}`));
  const bars = {
    ran: research.brief !== null && research.noBrief === undefined,
    reasons: research.signals.length >= MIN_REASONS,
    quotes: missingQuotes.length === 0,
    numbers: missingInQuote.length === 0,
  };
  return {
    bars,
    pass: Object.values(bars).every(Boolean),
    reasons: research.signals.length,
    quotesChecked: shown.length,
    missingQuotes,
    sentencesChecked: sentences.length,
    missingInQuote,
    droppedSignals: research.droppedSignals,
    droppedSentences: research.droppedSentences,
  };
}

export function savePages(file: string, pages: readonly Page[]): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(pages));
}

export const readSavedPages = (file: string): Page[] => JSON.parse(readFileSync(file, "utf8")) as Page[];

const leadOf = (c: Company): Lead =>
  leadSchema.parse({
    person: { fullName: "(no name)", firstName: null, lastName: null, jobTitle: c.jobTitle ?? null, role: null, levels: [] },
    company: { name: c.name, domain: c.domain, sizeRange: c.sizeRange ?? null, industry: c.industry ?? null, hqCountry: c.hqCountry ?? null },
    source: "csv",
  });

const usd = (dollars: number) => `$${dollars.toFixed(4)}`;
const isBudgetStop = (error: unknown): boolean => error instanceof Error && (error.name === "BudgetStopError" || isBudgetStop(error.cause));

export type CompanyResult = { name: string; host: string; ran: boolean; why?: string; costUsd: number; verdict?: Verdict };

export type Run = {
  env: Env;
  budget: Budget;
  log: Log;
  list: CompanyList;
  folder: string;
  /** For the tests only: the real run leaves these as they are (the real website reader, the real model through OpenRouter). */
  override?: Partial<ResearchDeps>;
  /** PF-85: how many companies of the list are run; PF-82 ran three. */
  max?: number;
  /** Only to stop at once if a key is missing: when there is none, the model builder fails closed and spends nothing. */
  limitUsd?: number;
};

/** Never forced from here: the default route is the one with AI_PROVIDER unset; it is set to "openrouter" to say so out loud. */
export async function runResearches({ env, budget, log, list, folder, override, limitUsd = LIMIT_USD, max = 3 }: Run): Promise<CompanyResult[]> {
  const route: Env = { ...env, AI_ENABLED: "true", DATA_ENABLED: "true", AI_PROVIDER: "openrouter" };
  mkdirSync(folder, { recursive: true });
  const results: CompanyResult[] = [];
  for (const company of list.companies.slice(0, max)) {
    const host = companyHost(company.domain) ?? company.domain;
    const file = join(folder, "pages", `${host}.json`);
    const before = budget.spentUsd();
    let stopped = false;
    let refused: Refusal[] = [];
    let dropped: string[] = [];
    const real = serverResearchDeps(route, OWNER_RUN, "pf73:b");
    const deps: ResearchDeps = {
      ...real,
      callRoute: undefined,
      instructions: readResearchInstructions,
      model: (step) => budget.watch(stepModel(step, route)),
      report: (error, context) => {
        if (isBudgetStop(error)) stopped = true;
        evalAiReport(log, route.OPENROUTER_API_KEY)(error, context);
      },
      seen: (found) => {
        savePages(file, found.pages);
        refused = found.refused;
        dropped = found.dropped;
      },
      ...override,
    };
    const result = await researchCompany({ lead: leadOf(company), sellerDescription: list.offer }, deps);
    const costUsd = budget.spentUsd() - before;
    if (!result.ok) {
      const why = `${result.error.kind}: ${result.error.message}`;
      log(`${company.name}: no research (${why}); cost ${usd(costUsd)}`);
      results.push({ name: company.name, host, ran: false, why, costUsd });
      continue;
    }
    const saved = readSavedPages(file);
    const verdict = judgeResearch(result.research, saved, company.name);
    writeFileSync(join(folder, `${host}.research.json`), JSON.stringify(result.research));
    const notRun = stopped;
    writeFileSync(join(folder, `${host}.md`), reportOf(company, result.research, verdict, dropped, refused, costUsd, notRun));
    log(
      `${company.name}: ${notRun ? "NOT RUN (the budget refused a call before it was made)" : verdict.pass ? "PASS" : "FAIL"}; bars ran/reasons/quotes/numbers = ${Object.values(verdict.bars).map((b) => (b ? "yes" : "no")).join("/")}; ` +
        `${verdict.reasons} reasons, ${verdict.quotesChecked} quotes, ${verdict.sentencesChecked} sentences checked; left out by the checks: ${verdict.droppedSignals} reasons, ${verdict.droppedSentences} sentences; cost ${usd(costUsd)}`,
    );
    results.push({ name: company.name, host, ran: !notRun, ...(notRun ? { why: "budget" } : {}), costUsd, verdict });
  }
  log(`Spent in all: ${usd(budget.spentUsd())} of ${usd(limitUsd)} (list prices).`);
  return results;
}

function reportOf(company: Company, research: Research, verdict: Verdict, dropped: string[], refused: Refusal[], costUsd: number, notRun: boolean): string {
  const mark = (lang?: string) => (lang ? ` [${lang}]` : "");
  const facts = (heading: string, list: { text: string; quote: string; url: string; lang?: string }[]) =>
    `### ${heading}\n${list.map((f) => `- ${f.text}\n  > ${f.quote}${mark(f.lang)}\n  ${f.url}`).join("\n") || "(none)"}`;
  const { brief } = research;
  return [
    `# ${company.name}`,
    `Result: ${notRun ? "NOT RUN (budget)" : verdict.pass ? "PASS" : "FAIL"}. Cost ${usd(costUsd)}.`,
    `Bars: ${JSON.stringify(verdict.bars)}`,
    `Quotes not found again: ${verdict.missingQuotes.map((q) => `"${q}"`).join(", ") || "none"}`,
    `Numbers or names not in the quote: ${verdict.missingInQuote.join("; ") || "none"}`,
    `Pages read: ${research.pages.map((p) => p.url).join(" ")}`,
    `## Why now`,
    research.signals.map((s) => `- ${s.type}: "${s.quote}"${mark(s.lang)} ${s.url}`).join("\n") || "(nothing found)",
    `## Call prep brief`,
    brief
      ? [facts("What they do", brief.whatTheyDo), facts("What may be hurting them", brief.pains), `### Questions\n${brief.questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}`, facts("Openers", brief.openers)].join("\n\n")
      : `(no brief: ${research.noBrief})`,
    `## Left out by the checks`,
    [`Reasons without a quote on the page: ${research.droppedSignals}`, ...dropped.map((d) => `- ${d}`)].join("\n"),
    `## Refused quotes`,
    refused.map((r) => `- ${r.part}: ${r.rule}\n  > ${r.quote}\n  ${r.url}`).join("\n") || "(none)",
    "",
  ].join("\n\n");
}
