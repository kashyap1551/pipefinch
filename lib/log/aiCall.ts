import { createHash } from "node:crypto";
import { wrapLanguageModel, type LanguageModel } from "ai";
import { failureStatus } from "../ai/failure";
import { costCents } from "../ai/prices";
import { logCall, type Call, type CallProvider, type CallRoute } from "./call";

// PF-47: a model that writes one line for each request it sends. It wraps the model itself, not the whole question: the AI library
// sends a failed request again by itself (up to twice), and each of those requests is a call of its own.
// `ok` says that the service answered. Whether our checks accepted what the model wrote is not part of it (lib/ai/failure.ts).

export function loggedModel(model: LanguageModel, route: CallRoute, instructions: string): LanguageModel {
  // A model named only by text would go through the AI library's own gateway, which we do not use; it could not be logged.
  if (typeof model === "string") throw new Error("The AI model must be a model object");
  const promptHash = createHash("sha256").update(instructions, "utf8").digest("hex").slice(0, 10);

  return wrapLanguageModel({
    model,
    middleware: {
      wrapGenerate: async ({ doGenerate, model: asked }) => {
        const provider = asked.provider.split(".")[0] as CallProvider; // "groq.chat" is Groq; anything unknown is written as null
        const started = Date.now();
        const line = (outcome: Pick<Call, "ok" | "status" | "tokensIn" | "tokensOut">) =>
          logCall({
            ...outcome,
            route,
            provider,
            model: asked.modelId,
            promptHash,
            ms: Date.now() - started,
            costEstimateCents: costCents(provider, asked.modelId, outcome.tokensIn, outcome.tokensOut),
            results: null,
          });
        let result: Awaited<ReturnType<typeof doGenerate>>;
        try {
          result = await doGenerate();
        } catch (error) {
          line({ ok: false, status: failureStatus(error), tokensIn: null, tokensOut: null });
          throw error;
        }
        line({ ok: true, status: 200, tokensIn: result.usage?.inputTokens?.total ?? null, tokensOut: result.usage?.outputTokens?.total ?? null });
        return result;
      },
    },
  });
}
