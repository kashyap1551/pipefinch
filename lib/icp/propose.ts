import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";
import { NO_ALLOWANCE, type AiAllowance } from "../ai/allowance";
import { answerFormat } from "../ai/answerFormat";
import { aiFailureKind, aiReport, type AiReport } from "../ai/failure";
import { getModel } from "../ai/model";
import { AI_STEPS } from "../ai/models";
import { anthropicKeyInUse, direct, stepModel } from "../ai/provider";
import { AI_TIMEOUT_MS, GENERATION_SETTINGS } from "../ai/settings";
import { readSwitches, type Switches } from "../config/switches";
import { loggedModel } from "../log/aiCall";
import type { CallRoute } from "../log/call";
import { companyHost } from "../research/address";
import { getPublic } from "../research/net";
import { pagesBlock } from "../research/prompts";
import { readSite, type Get, type Page } from "../research/site";
import { readInstructions, readSiteInstructions } from "./instructions";
import { profileError, type ProfileError, type ProfileErrorKind, type SiteState } from "./messages";
import { checkProposal, DESCRIPTION_MAX, DESCRIPTION_MIN, modelAnswerSchema, type Checked } from "./proposal";

// Description in, proposed customer profile out. The one AI call of this step; everything it returns is checked by our code.
// The description is the user's: it is neither stored nor logged. Each request writes one line without it (lib/log/call.ts), and a
// failed call one more line of technical detail (lib/ai/failure.ts).

export type ProposeDeps = AiAllowance & {
  switches: Switches;
  /** Built only when it is about to be asked. */
  model: () => LanguageModel;
  /** How the model is asked, when it is not Groq (PF-73). */
  asked?: () => { maxOutputTokens: number; timeout: number };
  instructions: () => string;
  /** PF-83: what is added to the instructions when pages of the user's own website are sent (docs/wording/ICP-SITE-NOTE.md). */
  siteInstructions?: () => string;
  /** PF-83: reads one page of the user's own website (lib/research/net.ts on the server). Without it, no website is read. */
  get?: Get;
  /** Told about a call that failed. */
  report?: AiReport;
  /** Where the call is made from: with it, each request writes one log line (lib/log/call.ts). Unset for saved answers, which send nothing. */
  callRoute?: CallRoute;
  /** How often the AI library may send a failed request again. Unset: its own default (2). */
  maxRetries?: number;
  /** Fill buyers the model left empty from the description's own words (PF-41). The server's own deps turn it on; the evals leave it off. */
  ownBuyers?: boolean;
};

export function serverProposeDeps(env: Record<string, string | undefined> = process.env, allowance: AiAllowance = NO_ALLOWANCE, callRoute: CallRoute = "/api/profile"): ProposeDeps {
  // PF-73: with AI_PROVIDER=anthropic the profile is asked of Claude Sonnet; otherwise of Groq, as before.
  const { maxTokens, timeoutMs } = AI_STEPS.profile;
  return {
    ...allowance,
    switches: readSwitches(env),
    model: () => (direct(env) ? stepModel("profile", env) : getModel(env)),
    asked: () => (direct(env) ? { maxOutputTokens: maxTokens, timeout: timeoutMs } : { ...GENERATION_SETTINGS, timeout: AI_TIMEOUT_MS }),
    instructions: readInstructions,
    siteInstructions: readSiteInstructions,
    get: getPublic(),
    report: aiReport(console.error, anthropicKeyInUse(env) ?? env.GROQ_API_KEY),
    ownBuyers: true,
    callRoute,
  };
}

export type ProposeResult = ({ ok: true; site?: SiteState } & Checked) | { ok: false; error: ProfileError };

const descriptionSchema = z.string().trim().min(DESCRIPTION_MIN).max(DESCRIPTION_MAX);

/** PF-83: how much of the user's own website is read: up to 3 pages, and no more than this much of each, so that a small plan's limits hold. */
export const MAX_SITE_PAGES = 3;
export const MAX_SITE_PAGE_CHARACTERS = 4000;

/** The description, marked off from the instructions; then, when the user's own website was read, its pages. Nothing else is added. */
export const buildPrompt = (description: string, pages: readonly Page[] = []) =>
  `<description>\n${description}\n</description>${pages.length ? `\n<website>\n${pagesBlock(pages)}\n</website>` : ""}`;

/** Reads up to 3 pages of the website the user gave, by the rules of company research. Nothing is stored. */
async function readOwnSite(website: string, deps: ProposeDeps): Promise<{ state: "read"; pages: Page[] } | Extract<SiteState, { state: "unread" }>> {
  const host = companyHost(website);
  if (!host) return { state: "unread", why: "address" };
  if (!deps.switches.dataEnabled || !deps.get) return { state: "unread", why: "off" };
  try {
    const site = await readSite(host, deps.get, Date.now, MAX_SITE_PAGES);
    if (!site.ok) return { state: "unread", why: ({ unreachable: "unreadable", forbidden: "forbids", empty: "empty" } as const)[site.why] };
    return { state: "read", pages: site.pages.map((page) => ({ ...page, text: page.text.slice(0, MAX_SITE_PAGE_CHARACTERS) })) };
  } catch {
    return { state: "unread", why: "unreadable" };
  }
}

const failed = (kind: ProfileErrorKind): ProposeResult => ({ ok: false, error: profileError(kind) });

/** What went wrong, as one of our own answers. The error's own text is dropped: it could repeat the description. */
export const toProfileError = (raw: unknown): ProfileError => profileError(aiFailureKind(raw));

/** `website` (PF-83): the user's own, optional. Up to 3 of its pages are read and sent with the description; if they cannot be, the description alone is used and the answer says so. */
export async function proposeIcp(description: string, deps: ProposeDeps = serverProposeDeps(), website?: string): Promise<ProposeResult> {
  if (!deps.switches.aiEnabled) return failed("ai_off");
  if (!deps.ownerAccess) return failed("access");
  const read = descriptionSchema.safeParse(description);
  if (!read.success) return failed("bad_request");

  const given = website?.trim();
  const site = given ? await readOwnSite(given, deps) : null;
  const pages = site?.state === "read" ? site.pages : [];
  const prompt = buildPrompt(read.data, pages);
  const sent = [prompt];
  let finishReason: string | undefined;
  try {
    const model = deps.model(); // before the cap: a server without a key spends nothing
    if (!(await deps.takeCall())) return failed("daily_cap");
    const instructions = pages.length && deps.siteInstructions ? `${deps.instructions()}\n\n${deps.siteInstructions()}` : deps.instructions();
    sent.push(instructions);
    const result = await generateText({
      model: deps.callRoute ? loggedModel(model, deps.callRoute, instructions, "profile") : model,
      instructions,
      prompt,
      output: Output.object({ schema: answerFormat(modelAnswerSchema) }),
      maxRetries: deps.maxRetries,
      // Unset: Groq's settings and time limit. PF-73: Anthropic has its own (serverProposeDeps).
      ...(deps.asked?.() ?? { ...GENERATION_SETTINGS, timeout: AI_TIMEOUT_MS }),
    });
    finishReason = result.finishReason;
    return { ok: true, ...checkProposal(result.output, read.data, { ownBuyers: deps.ownBuyers, pages }), ...(site ? { site: site.state === "read" ? { state: "read", pages: site.pages.map(({ url, kind }) => ({ url, kind })) } : site } : {}) };
  } catch (error) {
    deps.report?.(error, { finishReason, sent });
    return { ok: false, error: toProfileError(error) };
  }
}
