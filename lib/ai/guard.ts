// Limits every AI call keeps before it is sent (PF-73): how long the prompt may be, and how many calls may run at once.

/** Claude Haiku 5.5 costs five times as much above this (https://platform.claude.com/docs/en/about-claude/pricing). */
export const MAX_PROMPT_TOKENS = 100_000;
export const MAX_AT_ONCE = 2;

/** Counted high on purpose, from the size alone: two bytes to a token. English text is nearer four. */
export const estimateTokens = (text: string): number => Math.ceil(new TextEncoder().encode(text).length / 2);

export class PromptTooLargeError extends Error {
  constructor(tokens: number) {
    super(`The prompt is about ${tokens} tokens; the limit is ${MAX_PROMPT_TOKENS}`);
    this.name = "PromptTooLargeError";
  }
}

/** Runs at most `most` jobs at once; the others wait their turn. */
export function createLimiter(most: number) {
  let running = 0;
  const waiting: (() => void)[] = [];
  return async function limit<T>(job: () => PromiseLike<T>): Promise<T> {
    // A finished job hands its place straight to the next one, so `running` only moves when nobody waits.
    if (running < most) running++;
    else await new Promise<void>((go) => waiting.push(go));
    try {
      return await job();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else running--;
    }
  };
}

/** The one limiter of a running server: every AI call goes through it (lib/log/aiCall.ts). */
export const aiLimit = createLimiter(MAX_AT_ONCE);
