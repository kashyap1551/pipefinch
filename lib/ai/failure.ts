import { APICallError, NoObjectGeneratedError, NoOutputGeneratedError, RetryError } from "ai";
import { MissingSettingError } from "./model";

// What went wrong with an AI call, as one of a few kinds. The error's own text is dropped by the callers: it could repeat what was sent.

export type AiFailureKind = "not_set_up" | "bad_response" | "unreachable" | "rate_limited" | "unknown";

export function aiFailureKind(raw: unknown): AiFailureKind {
  // The SDK retries a retryable failure and wraps the last one.
  const error = RetryError.isInstance(raw) && raw.lastError !== undefined ? raw.lastError : raw;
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
