import { APICallError, NoObjectGeneratedError, NoOutputGeneratedError, RetryError } from "ai";
import { InvalidSettingError, MissingSettingError } from "./model";

// What went wrong with an AI call: one of a few kinds for the user, and one line of technical detail for the server log and the
// evals. The line never holds the key, the answer, or what was sent. The evals, whose businesses and people are invented, add the
// start of what the model generated when Groq returns it; the server log never does.

export type AiFailureKind = "not_set_up" | "bad_response" | "unreachable" | "rate_limited" | "unknown";

/** The SDK retries a retryable failure and wraps the last one. */
const lastOf = (raw: unknown) => (RetryError.isInstance(raw) && raw.lastError !== undefined ? raw.lastError : raw);

/** The error object of a provider's answer: in the body of a failed request, or (OpenRouter, PF-38) in the body of a 200 answer. */
type ProviderError = { message?: unknown; type?: unknown; code?: unknown; failed_generation?: unknown };

function providerError(call: APICallError | null): ProviderError {
  if (!call) return {};
  try {
    const parsed = JSON.parse(call.responseBody ?? "")?.error;
    if (parsed && typeof parsed === "object") return parsed;
  } catch {
    // no JSON body: the error may be in `data`
  }
  const data = call.data as { error?: unknown } | undefined;
  const found = data && typeof data === "object" && "error" in data ? data.error : data;
  return found && typeof found === "object" ? (found as ProviderError) : {};
}

/**
 * The HTTP status a failed call stands for. OpenRouter documents that "the returned HTTP response status will be `200`" when the error
 * happens while the model writes, with the error in the body (https://openrouter.ai/docs/api-reference/errors, read 2026-12-07):
 * then the status is the error's own `code`.
 */
function statusOf(call: APICallError): number | undefined {
  if (call.statusCode !== 200) return call.statusCode;
  const code = providerError(call).code;
  return typeof code === "number" ? code : call.statusCode;
}

/** The status of a failed request, as above; null when no answer came. For the log line of PF-47 (lib/log/aiCall.ts). */
export function failureStatus(raw: unknown): number | null {
  const error = lastOf(raw);
  return APICallError.isInstance(error) ? (statusOf(error) ?? null) : null;
}

/**
 * True when the provider refuses for money: 402 ("insufficient credits") or 403 (a spent key limit is "rejected with a `403` before it
 * reaches a provider"), as a status or inside a 200 answer. A run of drafts stops on it and does not ask again (PF-38).
 */
export function isSpendStop(raw: unknown): boolean {
  const error = lastOf(raw);
  if (!APICallError.isInstance(error)) return false;
  const status = statusOf(error);
  return status === 402 || status === 403;
}

export function aiFailureKind(raw: unknown): AiFailureKind {
  const error = lastOf(raw);
  if (error instanceof MissingSettingError || error instanceof InvalidSettingError) return "not_set_up";
  if (NoObjectGeneratedError.isInstance(error) || NoOutputGeneratedError.isInstance(error)) return "bad_response";
  if (APICallError.isInstance(error)) {
    const status = statusOf(error);
    if (status === undefined || status >= 500) return "unreachable";
    if (status === 429) return "rate_limited";
    if (status === 401 || status === 402 || status === 403 || status === 404) return "not_set_up"; // the key, its credit or the model name
    return status === 400 ? "bad_response" : "unknown";
  }
  if (error instanceof Error || error instanceof DOMException) {
    if (error.name === "TimeoutError" || error.name === "AbortError") return "unreachable";
  }
  return "unknown";
}

const MAX_MESSAGE = 300;
const MAX_WORD = 60;
/** This many characters in a row that also stand in what we sent count as an echo of it. */
const ECHO = 24;

export type AiFailureContext = {
  /** Why the model stopped, when an answer came back at all. */
  finishReason?: string;
  /** The key in use, to blank it out. */
  key?: string;
  /** The texts that were sent: an echo of them is blanked out. */
  sent?: readonly string[];
  /** Short private values (a person's or a company's name), blanked out wherever they stand. */
  names?: readonly string[];
};

const oneLine = (text: string) => text.replace(/\\n|\s+/g, " ").trim();

function withoutEchoes(text: string, sent: readonly string[]): string {
  const corpus = sent.map(oneLine);
  const isSent = (from: number, to: number) => corpus.some((s) => s.includes(text.slice(from, to)));
  let kept = "";
  for (let at = 0; at < text.length; ) {
    let end = at + ECHO;
    if (end > text.length || !isSent(at, end)) {
      kept += text[at++];
      continue;
    }
    while (end < text.length && isSent(at, end + 1)) end++;
    kept += "[sent text]";
    at = end;
  }
  return kept;
}

function safe(value: unknown, { key, sent = [], names = [] }: AiFailureContext, max: number): string {
  const text = typeof value === "number" && Number.isFinite(value) ? String(value) : value; // OpenRouter's error code is a number
  if (typeof text !== "string" || !text.trim()) return "none";
  let clean = oneLine(text.slice(0, 5000));
  if (key?.trim()) clean = clean.replaceAll(key.trim(), "[key]");
  clean = clean.replace(/gsk_[\w-]+/g, "[key]").replace(/sk-or-[\w-]+/g, "[key]").replace(/sk-ant-[\w-]+/g, "[key]").replace(/Bearer\s+\S+/gi, "Bearer [key]");
  clean = withoutEchoes(clean, sent);
  for (const name of [...names].sort((a, b) => b.length - a.length)) {
    if (name.trim().length >= 3) clean = clean.replaceAll(name.trim(), "[name]");
  }
  return clean.slice(0, max);
}

const MAX_ISSUES = 6;
/** A path of our own answer format ("buyers.values.0.role"): only plain key names and numbers, never a value the model wrote. */
const plainPath = (path: unknown): string => (Array.isArray(path) && path.every((p) => typeof p === "number" || (typeof p === "string" && /^\w{1,30}$/.test(p))) ? path.join(".") : "?");

/**
 * For an answer that did not fit the answer format (PF-41): which kinds of error stand behind it and where in the format each problem
 * was, as the format's own names and the validator's codes ("buyers.values.0.role invalid_value"). Never what the model wrote. Null when
 * there is no such cause.
 */
export function describeAnswerCause(raw: unknown): string | null {
  const error = lastOf(raw);
  if (!NoObjectGeneratedError.isInstance(error)) return null;
  const names: string[] = [];
  const problems: string[] = [];
  let at: unknown = error.cause;
  for (let depth = 0; depth < 4 && at && typeof at === "object"; depth++) {
    const here = at as { name?: unknown; issues?: unknown; cause?: unknown };
    if (typeof here.name === "string" && /^\w{1,40}$/.test(here.name)) names.push(here.name);
    if (Array.isArray(here.issues)) {
      for (const issue of here.issues.slice(0, MAX_ISSUES)) {
        const { path, code } = (issue ?? {}) as { path?: unknown; code?: unknown };
        problems.push(`${plainPath(path)} ${typeof code === "string" && /^\w{1,30}$/.test(code) ? code : "?"}`);
      }
    }
    at = here.cause;
  }
  if (names.length === 0 && problems.length === 0) return null;
  return `cause ${names.join(" > ") || "unknown"}${problems.length ? ` (${problems.join("; ")})` : ""}`;
}

export function describeAiFailure(raw: unknown, context: AiFailureContext = {}): string {
  const error = lastOf(raw);
  const call = APICallError.isInstance(error) ? error : null;
  const groq = providerError(call);
  const unusable = NoObjectGeneratedError.isInstance(error) ? error : null;
  // Only the library's own messages and Groq's: another error's text could repeat anything.
  const ours = call || unusable || NoOutputGeneratedError.isInstance(error) || error instanceof MissingSettingError || error instanceof InvalidSettingError;
  const name = error instanceof Error || error instanceof DOMException ? error.name : "unknown";
  const cause = describeAnswerCause(raw);
  return [
    `AI call failed: error ${name}`,
    `HTTP ${call?.statusCode ?? "none"}`,
    `type ${safe(groq.type, context, MAX_WORD)}`,
    `code ${safe(groq.code, context, MAX_WORD)}`,
    `finish reason ${context.finishReason ?? unusable?.finishReason ?? "none"}`,
    `message: ${safe(groq.message ?? (ours ? (error as Error).message : undefined), context, MAX_MESSAGE)}`,
    ...(cause ? [cause] : []),
  ].join(" | ");
}

/** The start of the answer Groq refused, blanked like the line above; null when Groq sent none. For the evals only. */
export function describeFailedGeneration(raw: unknown, context: AiFailureContext = {}): string | null {
  const error = lastOf(raw);
  const generated = APICallError.isInstance(error) ? providerError(error).failed_generation : undefined;
  if (typeof generated !== "string" || !generated.trim()) return null;
  return `failed_generation (first ${MAX_MESSAGE} characters): ${safe(generated, context, MAX_MESSAGE)}`;
}

export type AiReport = (error: unknown, context: AiFailureContext) => void;

/** Writes the line about a failed call; `key` is blanked out of it. */
export const aiReport =
  (write: (line: string) => void, key?: string): AiReport =>
  (error, context) =>
    write(describeAiFailure(error, { ...context, key }));

/** The eval commands' report: the same line, then what the model generated, if Groq returned it. */
export const evalAiReport =
  (write: (line: string) => void, key?: string): AiReport =>
  (error, context) => {
    aiReport(write, key)(error, context);
    const generated = describeFailedGeneration(error, { ...context, key });
    if (generated) write(generated);
  };
