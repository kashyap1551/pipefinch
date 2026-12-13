import Anthropic from "@anthropic-ai/sdk";
import { jsonSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/json-schema";
import { APICallError, type LanguageModel } from "ai";

// The Anthropic API directly, through Anthropic's own SDK, in the shape the rest of the app already speaks (a model of the AI
// library), so the drafts, the profile and the research run the same code whoever answers. Sources (read 2026-12-11):
// https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/typescript, .../build-with-claude/structured-outputs,
// .../build-with-claude/effort, .../api/errors.
//
// What is sent: model, max_tokens, system, messages, and output_config with the effort and the answer format. Nothing else:
// today's API version rejects temperature and its kin.

type V4 = Extract<LanguageModel, { specificationVersion: "v4" }>;
type Options = Parameters<V4["doGenerate"]>[0];
type Result = Awaited<ReturnType<V4["doGenerate"]>>;

const URL_BASE = "https://api.anthropic.com";
/** Only these two are sent again: "too many requests" and "overloaded". The AI library waits between tries, longer each time. */
const RETRY = new Set([429, 529]);

export type AnthropicModelSettings = {
  apiKey: string;
  model: string;
  effort: "low" | "medium" | "high";
  /** Replaces the network (tests). */
  fetch?: typeof fetch;
};

const textOf = (content: unknown): string =>
  typeof content === "string" ? content : Array.isArray(content) ? content.map((part) => (part && typeof part === "object" && "text" in part ? String(part.text) : "")).join("") : "";

function request(settings: AnthropicModelSettings, options: Options): Anthropic.MessageCreateParamsNonStreaming {
  const system = options.prompt.flatMap((m) => (m.role === "system" ? [m.content] : [])).join("\n\n");
  const messages = options.prompt.flatMap((m) => (m.role === "user" || m.role === "assistant" ? [{ role: m.role, content: textOf(m.content) }] : []));
  const schema = options.responseFormat?.type === "json" ? options.responseFormat.schema : undefined;
  // Every call carries a max_tokens; without one there is no limit on the cost, so there is no call.
  if (!options.maxOutputTokens) throw new Error("An AI call needs a maximum number of tokens");
  return {
    model: settings.model,
    max_tokens: options.maxOutputTokens,
    ...(system ? { system } : {}),
    messages,
    output_config: {
      effort: settings.effort,
      // The SDK's helper drops the parts of JSON Schema the API does not take; our own code checks the answer again.
      ...(schema ? { format: { type: "json_schema" as const, schema: jsonSchemaOutputFormat(schema as { type: "object" }).schema } } : {}),
    },
  };
}

const FINISH: Record<string, Result["finishReason"]["unified"]> = { end_turn: "stop", stop_sequence: "stop", max_tokens: "length", refusal: "content-filter" };

function result(message: Anthropic.Message): Result {
  const { input_tokens, output_tokens, cache_read_input_tokens, cache_creation_input_tokens } = message.usage;
  const input = input_tokens + (cache_read_input_tokens ?? 0) + (cache_creation_input_tokens ?? 0);
  return {
    content: message.content.flatMap((block) => (block.type === "text" ? [{ type: "text" as const, text: block.text }] : [])),
    finishReason: { unified: FINISH[message.stop_reason ?? ""] ?? "other", raw: message.stop_reason ?? undefined },
    usage: {
      inputTokens: { total: input, noCache: input_tokens, cacheRead: cache_read_input_tokens ?? undefined, cacheWrite: cache_creation_input_tokens ?? undefined },
      outputTokens: { total: output_tokens, text: output_tokens, reasoning: undefined },
    },
    warnings: [],
  };
}

/** A failure of the SDK as one the AI library knows, so that retries and our own messages work as for every other provider. */
function failure(error: unknown, signal: AbortSignal | undefined): unknown {
  if (signal?.aborted) return signal.reason ?? error;
  if (!(error instanceof Anthropic.APIError)) return error;
  const status = typeof error.status === "number" ? error.status : undefined;
  return new APICallError({
    message: error.message,
    url: `${URL_BASE}/v1/messages`,
    requestBodyValues: {}, // what we sent is not carried along: an error must not repeat it
    statusCode: status,
    responseHeaders: error.headers ? Object.fromEntries(error.headers.entries()) : undefined,
    responseBody: error.error ? JSON.stringify(error.error) : undefined,
    isRetryable: status !== undefined && RETRY.has(status),
  });
}

export function anthropicModel(settings: AnthropicModelSettings): V4 {
  return {
    specificationVersion: "v4",
    provider: "anthropic.messages",
    modelId: settings.model,
    supportedUrls: {},
    async doGenerate(options) {
      // maxRetries 0: the AI library does the retrying, so each try is logged and counted. The key is the one handed in, never
      // one the SDK finds by itself.
      const client = new Anthropic({ apiKey: settings.apiKey, authToken: null, baseURL: URL_BASE, maxRetries: 0, timeout: 600_000, ...(settings.fetch ? { fetch: settings.fetch } : {}) });
      try {
        return result(await client.messages.create(request(settings, options), { signal: options.abortSignal }));
      } catch (error) {
        throw failure(error, options.abortSignal);
      }
    },
    async doStream() {
      throw new Error("Pipefinch does not stream");
    },
  };
}
