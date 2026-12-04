import { APICallError, NoObjectGeneratedError, NoOutputGeneratedError, RetryError } from "ai";
import { MissingSettingError } from "./model";

// What went wrong with an AI call: one of a few kinds for the user, and one line of technical detail for the server log and the
// evals. The line never holds the key, the answer, or what was sent. The evals, whose businesses and people are invented, add the
// start of what the model generated when Groq returns it; the server log never does.

export type AiFailureKind = "not_set_up" | "bad_response" | "unreachable" | "rate_limited" | "unknown";

/** The SDK retries a retryable failure and wraps the last one. */
const lastOf = (raw: unknown) => (RetryError.isInstance(raw) && raw.lastError !== undefined ? raw.lastError : raw);

export function aiFailureKind(raw: unknown): AiFailureKind {
  const error = lastOf(raw);
  if (error instanceof MissingSettingError) return "not_set_up";
  if (NoObjectGeneratedError.isInstance(error) || NoOutputGeneratedError.isInstance(error)) return "bad_response";
  if (APICallError.isInstance(error)) {
    const status = error.statusCode;
    if (status === undefined || status >= 500) return "unreachable";
    if (status === 429) return "rate_limited";
    if (status === 401 || status === 403 || status === 404) return "not_set_up"; // the key or the model name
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

function safe(text: unknown, { key, sent = [], names = [] }: AiFailureContext, max: number): string {
  if (typeof text !== "string" || !text.trim()) return "none";
  let clean = oneLine(text.slice(0, 5000));
  if (key?.trim()) clean = clean.replaceAll(key.trim(), "[key]");
  clean = clean.replace(/gsk_[\w-]+/g, "[key]").replace(/Bearer\s+\S+/gi, "Bearer [key]");
  clean = withoutEchoes(clean, sent);
  for (const name of [...names].sort((a, b) => b.length - a.length)) {
    if (name.trim().length >= 3) clean = clean.replaceAll(name.trim(), "[name]");
  }
  return clean.slice(0, max);
}

/**
 * Groq's own error body: { error: { message, type, code } }. https://console.groq.com/docs/errors shows message and type.
 * `failed_generation` is on none of the pages read (docs/DECISIONS.md, "Unclear in the docs"): read only when it is there.
 */
function groqError(body: string | undefined): { message?: unknown; type?: unknown; code?: unknown; failed_generation?: unknown } {
  try {
    return JSON.parse(body ?? "")?.error ?? {};
  } catch {
    return {};
  }
}

export function describeAiFailure(raw: unknown, context: AiFailureContext = {}): string {
  const error = lastOf(raw);
  const call = APICallError.isInstance(error) ? error : null;
  const groq = groqError(call?.responseBody);
  const unusable = NoObjectGeneratedError.isInstance(error) ? error : null;
  // Only the library's own messages and Groq's: another error's text could repeat anything.
  const ours = call || unusable || NoOutputGeneratedError.isInstance(error) || error instanceof MissingSettingError;
  const name = error instanceof Error || error instanceof DOMException ? error.name : "unknown";
  return [
    `AI call failed: error ${name}`,
    `HTTP ${call?.statusCode ?? "none"}`,
    `type ${safe(groq.type, context, MAX_WORD)}`,
    `code ${safe(groq.code, context, MAX_WORD)}`,
    `finish reason ${context.finishReason ?? unusable?.finishReason ?? "none"}`,
    `message: ${safe(groq.message ?? (ours ? (error as Error).message : undefined), context, MAX_MESSAGE)}`,
  ].join(" | ");
}

/** The start of the answer Groq refused, blanked like the line above; null when Groq sent none. For the evals only. */
export function describeFailedGeneration(raw: unknown, context: AiFailureContext = {}): string | null {
  const error = lastOf(raw);
  const generated = APICallError.isInstance(error) ? groqError(error.responseBody).failed_generation : undefined;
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
