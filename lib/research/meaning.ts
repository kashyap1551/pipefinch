import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";
import { NO_ALLOWANCE, type AiAllowance } from "../ai/allowance";
import { answerFormat } from "../ai/answerFormat";
import { aiReport, type AiReport } from "../ai/failure";
import { AI_STEPS } from "../ai/models";
import { anthropicKeyInUse, stepModel } from "../ai/provider";
import { loggedModel } from "../log/aiCall";
import type { CallRoute } from "../log/call";
import { readMeaningInstructions } from "./instructions";
import type { Brief, Fact } from "./brief";
import type { ReasonType, Signal } from "./signals";
import type { Research } from "./types";

// PF-88: the meaning check. The quote check says that a quote stands on the page, word for word; it cannot say that the quote supports
// the sentence it is shown under ("Our customers are hiring sales reps" is on the page, and it is not a reason to call the company).
// A second model reads each sentence with its quote, and nothing else, and says yes or no. A "no" takes the claim out, as any claim
// that fails a check is taken out; a "yes" changes nothing. The check is OFF unless MEANING_CHECK_ENABLED is exactly "true"
// (lib/config/switches.ts), and a failure of it leaves the research as it is. One call for all the claims of a research.

export type Claim = { id: number; sentence: string; quote: string };
export type Verdict = { supports: boolean; why: string };

/** The most claims one call judges: six reasons and the brief's facts (3 + 3 + 2) stay under it. */
export const MAX_CLAIMS = 20;

export const verdictsSchema = z.strictObject({
  verdicts: z.array(z.strictObject({ id: z.number().int(), supports: z.boolean(), why: z.string() })),
});

/** What a reason says, in plain words, as a sentence about the company. The model never sees our kind names. */
const SAYS: Record<ReasonType, (company: string) => string> = {
  hiring_sales: (c) => `${c} is hiring people to sell.`,
  hiring: (c) => `${c} is hiring.`,
  new_product: (c) => `${c} has something new: a product, a feature or a release.`,
  expansion: (c) => `${c} is growing: a new office, a new market or a bigger team.`,
  funding: (c) => `${c} has raised money.`,
  new_leader: (c) => `${c} has a new leader: someone has just joined or taken a senior role.`,
  partnership: (c) => `${c} has a new partner or a new connection to another product.`,
};

export const sentenceOfReason = (type: ReasonType, company: string): string => SAYS[type](company);

/** Angle brackets would let a page close our tags: they are turned into spaces. */
const plain = (text: string) => text.replace(/[<>]/g, " ").replace(/\s+/g, " ").trim();

export function buildMeaningPrompt(claims: readonly Claim[]): string {
  const lines = claims.map(({ id, sentence, quote }) => `[${id}]\nSENTENCE: ${plain(sentence)}\nQUOTE: ${plain(quote)}`);
  return `<claims>\n${lines.join("\n\n")}\n</claims>`;
}

/**
 * The verdicts, when the answer holds one for every claim asked, no more, none twice; null otherwise. A partial answer is not used:
 * the claims it does not cover would otherwise be taken for judged.
 */
export function checkMeaningAnswer(claims: readonly Claim[], answer: unknown): Map<number, Verdict> | null {
  const read = verdictsSchema.safeParse(answer);
  if (!read.success) return null;
  const verdicts = new Map<number, Verdict>();
  const asked = new Set(claims.map((c) => c.id));
  for (const { id, supports, why } of read.data.verdicts) {
    if (!asked.has(id) || verdicts.has(id)) return null;
    verdicts.set(id, { supports, why });
  }
  return verdicts.size === asked.size ? verdicts : null;
}

export type MeaningDeps = AiAllowance & {
  /** Built only when it is about to be asked, so that a missing key spends nothing. */
  model: () => LanguageModel;
  instructions: () => string;
  report?: AiReport;
  callRoute?: CallRoute;
  maxRetries?: number;
  /** Told why the check did not run or did not hold (one line, no company, no person). */
  notRun?: (why: "daily_cap" | "failed" | "bad_answer") => void;
  /** Told what the model answered, before our check. For the owner's own runs; the app does not set it. */
  seen?: (answer: unknown) => void;
};

export function serverMeaningDeps(env: Record<string, string | undefined> = process.env, allowance: AiAllowance = NO_ALLOWANCE, callRoute: CallRoute = "/api/research"): MeaningDeps {
  return {
    ...allowance,
    model: () => stepModel("meaning", env),
    instructions: readMeaningInstructions,
    report: aiReport(console.error, anthropicKeyInUse(env) ?? env.OPENROUTER_API_KEY),
    callRoute,
    notRun: (why) => console.info(JSON.stringify({ event: "meaning_check_not_run", why })),
  };
}

export type Judged = { ok: true; verdicts: Map<number, Verdict> } | { ok: false; why: "daily_cap" | "failed" | "bad_answer" };

/** One call about all the claims. Never throws: a failure says why. */
export async function judgeClaims(claims: readonly Claim[], deps: MeaningDeps): Promise<Judged> {
  if (claims.length === 0) return { ok: true, verdicts: new Map() };
  const asked = claims.slice(0, MAX_CLAIMS);
  const prompt = buildMeaningPrompt(asked);
  const sent = [prompt];
  try {
    const model = deps.model(); // before the cap: a server without a key spends nothing
    if (!(await deps.takeCall())) return { ok: false, why: "daily_cap" };
    const instructions = deps.instructions();
    sent.push(instructions);
    const result = await generateText({
      model: deps.callRoute ? loggedModel(model, deps.callRoute, instructions, "meaning") : model,
      instructions,
      prompt,
      output: Output.object({ schema: answerFormat(verdictsSchema) }),
      maxOutputTokens: AI_STEPS.meaning.maxTokens,
      timeout: AI_STEPS.meaning.timeoutMs,
      maxRetries: deps.maxRetries,
    });
    deps.seen?.(result.output);
    const verdicts = checkMeaningAnswer(asked, result.output);
    return verdicts ? { ok: true, verdicts } : { ok: false, why: "bad_answer" };
  } catch (error) {
    deps.report?.(error, { sent });
    return { ok: false, why: "failed" };
  }
}

/**
 * The research without the claims the judge says are not supported. Reasons and the facts of the brief are judged (the questions
 * carry no quote). Anything the judge did not cover, or all of it when the judge fails, stays. Counted in the numbers the screen shows
 * as left out by the checks.
 */
export async function applyMeaning(research: Research, company: string, deps: MeaningDeps): Promise<Research> {
  const facts: { list: "whatTheyDo" | "pains" | "openers"; fact: Fact }[] = research.brief
    ? (["whatTheyDo", "pains", "openers"] as const).flatMap((list) => research.brief![list].map((fact) => ({ list, fact })))
    : [];
  const claims: Claim[] = [
    ...research.signals.map((s: Signal, i) => ({ id: i + 1, sentence: sentenceOfReason(s.type, company), quote: s.quote })),
    ...facts.map(({ fact }, i) => ({ id: research.signals.length + i + 1, sentence: fact.text, quote: fact.quote })),
  ];
  if (claims.length === 0) return research;
  const judged = await judgeClaims(claims, deps);
  if (!judged.ok) {
    deps.notRun?.(judged.why);
    return research;
  }
  const out = (id: number) => judged.verdicts.get(id)?.supports === false;

  const signals = research.signals.filter((_, i) => !out(i + 1));
  let brief: Brief | null = research.brief;
  let droppedFacts = 0;
  if (research.brief) {
    const kept = { whatTheyDo: [] as Fact[], pains: [] as Fact[], openers: [] as Fact[] };
    facts.forEach(({ list, fact }, i) => {
      if (out(research.signals.length + i + 1)) droppedFacts++;
      else kept[list].push(fact);
    });
    brief = { ...research.brief, ...kept };
  }
  const nothingLeft = brief !== null && brief.whatTheyDo.length + brief.pains.length + brief.openers.length === 0 && droppedFacts > 0;
  const next: Research = {
    ...research,
    signals,
    droppedSignals: research.droppedSignals + (research.signals.length - signals.length),
    brief: nothingLeft ? null : brief,
    droppedSentences: research.droppedSentences + droppedFacts,
    ...(nothingLeft ? { noBrief: "nothing_held" as const } : {}),
  };
  return next;
}
