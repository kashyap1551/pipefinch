import { PROVIDER_MESSAGES } from "./messages";

export type Provider = keyof typeof PROVIDER_MESSAGES;
export type ErrorKind<P extends Provider = Provider> = P extends Provider ? keyof (typeof PROVIDER_MESSAGES)[P] : never;

export type ProviderError = {
  [P in Provider]: {
    provider: P;
    kind: ErrorKind<P>;
    status: number;
    /** Plain language, safe to show. */
    message: string;
    /** The provider's short error name, for logs. Never its free text. */
    providerCode?: string;
  };
}[Provider];

export type Failure = { ok: false; error: ProviderError };

export function failure<P extends Provider>(provider: P, kind: ErrorKind<P>, status: number, providerCode?: unknown): Failure {
  const message = (PROVIDER_MESSAGES[provider] as Record<string, string>)[kind as string];
  const code = typeof providerCode === "string" && /^[a-z0-9_]{1,60}$/i.test(providerCode.trim()) ? providerCode.trim() : undefined;
  return { ok: false, error: { provider, kind, status, message, ...(code ? { providerCode: code } : {}) } as ProviderError };
}
