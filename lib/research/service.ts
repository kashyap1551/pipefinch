import { generateText, Output, type LanguageModel } from "ai";
import type { z } from "zod";
import { NO_ALLOWANCE, type AiAllowance } from "../ai/allowance";
import { answerFormat } from "../ai/answerFormat";
import { aiFailureKind, aiReport, type AiReport } from "../ai/failure";
import { AI_STEPS } from "../ai/models";
import { anthropicKeyInUse, stepModel } from "../ai/provider";
import { meaningCheckOn, readSwitches, type Switches } from "../config/switches";
import { DESCRIPTION_MAX, DESCRIPTION_MIN } from "../icp/proposal";
import type { Lead } from "../leads/types";
import { loggedModel } from "../log/aiCall";
import { dataCall, logCall, type CallRoute } from "../log/call";
import { companyHost } from "./address";
import { briefSchema, checkBrief } from "./brief";
import { readResearchInstructions, type ResearchStep } from "./instructions";
import { applyMeaning, serverMeaningDeps, type MeaningDeps } from "./meaning";
import { researchError, type ResearchError, type ResearchErrorKind } from "./messages";
import { getPublic } from "./net";
import { buildBriefPrompt, buildResearchPrompt } from "./prompts";
import type { Refusal } from "./quote";
import { checkSignals, signalsSchema } from "./signals";
import { readSite, type Get, type Page, type SiteFailure } from "./site";
import type { Research } from "./types";

// One research: read the company's website, ask the AI for reasons to call, check every quote, then ask for the call brief and
// check it. Nothing is spent until the gates are passed: switches, access code, a public web address, a key, and enough text to
// read. Each AI call takes one from today's cap. Nothing is stored; the log lines name no company and no person.

export type ResearchDeps = AiAllowance & {
  switches: Switches;
  /** Built before anything is read, so a missing key spends nothing. */
  model: (step: ResearchStep) => LanguageModel;
  instructions: (step: ResearchStep) => string;
  /** Reads one page (lib/research/net.ts on the server). */
  get: Get;
  report?: AiReport;
  /** With it, each call writes one log line. */
  callRoute?: CallRoute;
  maxRetries?: number;
  /** PF-88: the meaning check. Absent unless MEANING_CHECK_ENABLED is "true"; without it the research is exactly what it was. */
  meaning?: MeaningDeps;
  /** Told what was read, what the checks left out and which quotes they refused. For the owner's own runs: the app does not set it. */
  seen?: (found: { pages: Page[]; dropped: string[]; refused: Refusal[] }) => void;
};

export function serverResearchDeps(env: Record<string, string | undefined> = process.env, allowance: AiAllowance = NO_ALLOWANCE, callRoute: CallRoute = "/api/research"): ResearchDeps {
  return {
    ...allowance,
    switches: readSwitches(env),
    model: (step) => stepModel(step, env),
    instructions: readResearchInstructions,
    get: getPublic(),
    report: aiReport(console.error, anthropicKeyInUse(env) ?? env.OPENROUTER_API_KEY),
    callRoute,
    ...(meaningCheckOn(env) ? { meaning: serverMeaningDeps(env, allowance, callRoute) } : {}),
  };
}

export type ResearchInput = { lead: Lead; sellerDescription: string };
export type ResearchResult = { ok: true; research: Research } | { ok: false; error: ResearchError };

const failed = (kind: ResearchErrorKind): ResearchResult => ({ ok: false, error: researchError(kind) });
const SITE_ERRORS: Record<SiteFailure, ResearchErrorKind> = { unreachable: "site_unreadable", forbidden: "site_forbids", empty: "site_empty" };

export async function researchCompany({ lead, sellerDescription }: ResearchInput, deps: ResearchDeps): Promise<ResearchResult> {
  // Reading a real website is live data, asking about it is AI: both switches must be on.
  if (!deps.switches.aiEnabled || !deps.switches.dataEnabled) return failed("ai_off");
  if (!deps.ownerAccess) return failed("access");
  const host = lead.source === "demo" ? null : companyHost(lead.company.domain);
  if (!host) return failed("no_website");

  const description = sellerDescription.trim();
  const wantsBrief = description.length >= DESCRIPTION_MIN && description.length <= DESCRIPTION_MAX;
  const sent: string[] = [];
  const names = [lead.person.fullName, lead.company.name, host];

  async function ask<T>(step: ResearchStep, model: LanguageModel, prompt: string, schema: z.ZodType<T>): Promise<T> {
    const instructions = deps.instructions(step);
    sent.push(prompt, instructions);
    const result = await generateText({
      model: deps.callRoute ? loggedModel(model, deps.callRoute, instructions, step) : model,
      instructions,
      prompt,
      output: Output.object({ schema: answerFormat(schema) }),
      maxOutputTokens: AI_STEPS[step].maxTokens,
      timeout: AI_STEPS[step].timeoutMs,
      maxRetries: deps.maxRetries,
    });
    return result.output;
  }

  try {
    const research = deps.model("research");
    const writer = wantsBrief ? deps.model("brief") : null;

    const started = Date.now();
    const site = await readSite(host, deps.get);
    if (deps.callRoute) logCall(dataCall(deps.callRoute, "website", { ok: site.ok, status: null, ms: Date.now() - started, results: site.ok ? site.pages.length : 0 }));
    if (!site.ok) return failed(SITE_ERRORS[site.why]);
    const { pages } = site;

    if (!(await deps.takeCall())) return failed("daily_cap");
    const refused: Refusal[] = [];
    const refuse = (refusal: Refusal) => void refused.push(refusal);
    const found = checkSignals(await ask("research", research, buildResearchPrompt(lead.company.name, pages), signalsSchema), pages, lead.company.name, refuse);
    const base: Research = { pages: pages.map(({ url, kind }) => ({ url, kind })), signals: found.signals, droppedSignals: found.dropped, brief: null, droppedSentences: 0 };
    // PF-88: with the meaning check on, one more call takes out the claims whose quote does not support them.
    const judged = (research: Research) => (deps.meaning ? applyMeaning(research, lead.company.name, deps.meaning) : research);
    const without = async (noBrief: Research["noBrief"]): Promise<ResearchResult> => {
      deps.seen?.({ pages, dropped: [], refused });
      return { ok: true, research: await judged({ ...base, noBrief }) };
    };
    if (!writer) return without("needs_description");
    if (!(await deps.takeCall())) return without("daily_cap");

    // The reasons are paid for: a brief that fails does not take them with it.
    try {
      const prompt = buildBriefPrompt({ companyName: lead.company.name, sellerDescription: description, jobTitle: lead.person.jobTitle, signals: found.signals, pages });
      const checked = checkBrief(await ask("brief", writer, prompt, briefSchema), pages, { sellerDescription: description, lead }, refuse);
      deps.seen?.({ pages, dropped: checked.dropped, refused });
      return { ok: true, research: await judged({ ...base, brief: checked.brief, droppedSentences: checked.dropped.length, ...(checked.brief ? {} : { noBrief: "nothing_held" as const }) }) };
    } catch (error) {
      deps.report?.(error, { sent, names });
      return without("failed");
    }
  } catch (error) {
    deps.report?.(error, { sent, names });
    return failed(aiFailureKind(error));
  }
}
