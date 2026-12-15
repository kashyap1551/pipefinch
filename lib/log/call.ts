// PF-47: the one function that writes a log line about a call to a provider. Server and command line only, never a page.
// The line is built field by field from the list below: anything else it is handed is dropped, and a value that does not have the
// shape its field expects becomes null. So no name, company, address, description, draft, code or IP address can be written.
// Where to read the lines: docs/MONITORING.md.

import { AI_STEPS, type AiStep } from "../ai/models";

const ROUTES = ["/api/search", "/api/email", "/api/profile", "/api/draft", "/api/research", "eval:icp", "eval:email", "demo:drafts", "osm:day0", "pf73:b", "pf84:titles"] as const;
/** "website": the public pages of a company, read for its research (PF-73). */
const PROVIDERS = ["groq", "openrouter", "anthropic", "peopledatalabs", "hunter", "openstreetmap", "website"] as const;
const STEPS = Object.keys(AI_STEPS) as AiStep[];

export type CallRoute = (typeof ROUTES)[number];
export type CallProvider = (typeof PROVIDERS)[number];

export type Call = {
  /** The route of the site, or the command run by hand. */
  route: CallRoute;
  provider: CallProvider;
  /** The AI model; null for a service that is not AI. */
  model: string | null;
  /** The first 10 characters of the SHA-256 of OUR instruction text, never of what a user typed; null for a service that is not AI. */
  promptHash: string | null;
  ok: boolean;
  /** The HTTP status; null when no answer came. */
  status: number | null;
  ms: number;
  tokensIn: number | null;
  tokensOut: number | null;
  /** At the list price (lib/ai/prices.ts); null where there is no price or no token count. */
  costEstimateCents: number | null;
  /** How many records a data service returned; null for AI and for a call that returns no records. */
  results: number | null;
  /** PF-73, for an AI call only: which step asked, the version of its instruction text, and the cost in US dollars. */
  step?: AiStep;
  promptVersion?: string;
  costUsd?: number | null;
};

const oneOf = <T extends string>(allowed: readonly T[], value: unknown): T | null => (allowed.includes(value as T) ? (value as T) : null);
const shaped = (pattern: RegExp, value: unknown): string | null => (typeof value === "string" && pattern.test(value) ? value : null);
const count = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null);

const MODEL = /^[a-z0-9][a-z0-9._/:-]{0,79}$/i;
const HASH = /^[0-9a-f]{10}$/;
const VERSION = /^[a-z]{1,20}-\d{1,4}$/;

export function logCall(call: Call): void {
  const step = oneOf(STEPS, call.step);
  console.log(
    JSON.stringify({
      event: "call",
      route: oneOf(ROUTES, call.route),
      provider: oneOf(PROVIDERS, call.provider),
      model: shaped(MODEL, call.model),
      promptHash: shaped(HASH, call.promptHash),
      ok: call.ok === true,
      status: count(call.status),
      ms: count(call.ms),
      tokensIn: count(call.tokensIn),
      tokensOut: count(call.tokensOut),
      costEstimateCents: count(call.costEstimateCents),
      results: count(call.results),
      ...(step ? { step, promptVersion: shaped(VERSION, call.promptVersion), costUsd: count(call.costUsd) } : {}),
    }),
  );
}

/** The line of a service that is not AI. */
export const dataCall = (route: CallRoute, provider: CallProvider, outcome: Pick<Call, "ok" | "status" | "ms" | "results">): Call => ({
  ...outcome,
  route,
  provider,
  model: null,
  promptHash: null,
  tokensIn: null,
  tokensOut: null,
  costEstimateCents: null,
});
