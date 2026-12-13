import { APICallError, wrapLanguageModel, type LanguageModel } from "ai";
import { estimateTokens } from "./guard";
import { costUsd } from "./prices";

// PF-73: a run by hand has a budget in US dollars. Before each call the WORST it could cost is worked out (the whole prompt,
// counted high, and every token of its max_tokens); if that could take the run past the budget, the call is not made.

export class BudgetStopError extends Error {
  constructor(spent: number, limit: number) {
    super(`Stopped before the budget: $${spent.toFixed(4)} spent of $${limit.toFixed(2)}, and one more call could pass it`);
    this.name = "BudgetStopError";
  }
}

/** "Too many requests" and "overloaded" are answered before the model reads anything. */
const NOT_BILLED = new Set([429, 529]);

export function createBudget(limitUsd: number, alreadySpentUsd = 0, onSpend: (totalUsd: number) => void = () => {}) {
  let spent = alreadySpentUsd;
  const add = (dollars: number) => {
    spent += dollars;
    onSpend(spent);
  };
  return {
    spentUsd: () => spent,
    watch(model: LanguageModel): LanguageModel {
      if (typeof model === "string") throw new Error("The AI model must be a model object");
      return wrapLanguageModel({
        model,
        middleware: {
          wrapGenerate: async ({ doGenerate, params, model: asked }) => {
            const provider = asked.provider.split(".")[0];
            const worst = costUsd(provider, asked.modelId, estimateTokens(JSON.stringify([params.prompt, params.responseFormat ?? null])), params.maxOutputTokens ?? null);
            // A model without a price, or a call without a limit, could cost anything.
            if (worst === null || spent + worst > limitUsd) throw new BudgetStopError(spent, limitUsd);
            try {
              const result = await doGenerate();
              add(costUsd(provider, asked.modelId, result.usage?.inputTokens?.total ?? null, result.usage?.outputTokens?.total ?? null) ?? worst);
              return result;
            } catch (error) {
              if (!(APICallError.isInstance(error) && NOT_BILLED.has(error.statusCode ?? 0))) add(worst);
              throw error;
            }
          },
        },
      });
    },
  };
}
