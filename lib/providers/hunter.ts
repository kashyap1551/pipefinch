import { z } from "zod";
import { normalizeDomain } from "../leads/normalize";
import type { EmailStatus, Lead, LeadEmail } from "../leads/types";
import { failure, type ErrorKind, type Failure } from "./errors";
import { requireKey, type ProviderRequest } from "./types";

// Hunter, Email Finder and Email Verifier (API v2). Every fact used here has its documentation URL in docs/DECISIONS.md.
// Pure: no environment, no network. The key is handed in, and goes in a header so that it never sits in an address.

export const HUNTER_FINDER_URL = "https://api.hunter.io/v2/email-finder";
export const HUNTER_VERIFIER_URL = "https://api.hunter.io/v2/email-verifier";
/** "This call is free." https://hunter.io/api-documentation, "Account Information". */
export const HUNTER_ACCOUNT_URL = "https://api.hunter.io/v2/account";

export type EmailFinderInput = { firstName: string; lastName: string; domain: string };

/** What the Finder needs from a lead; null when the record lacks it, so nothing is spent. */
export function emailFinderInput(lead: Lead): EmailFinderInput | null {
  const { firstName, lastName } = lead.person;
  const { domain } = lead.company;
  return firstName && lastName && domain ? { firstName, lastName, domain } : null;
}

function get(url: string, params: Record<string, string>, apiKey: string): ProviderRequest {
  const query = new URLSearchParams(params).toString();
  return { method: "GET", url: query ? `${url}?${query}` : url, headers: { "X-API-KEY": requireKey(apiKey) } };
}

export function buildEmailFinderRequest(input: EmailFinderInput, apiKey: string): ProviderRequest {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const domain = normalizeDomain(input.domain);
  if (!firstName) throw new Error("A first name is required");
  if (!lastName) throw new Error("A last name is required");
  if (!domain) throw new Error("A company domain is required");
  return get(HUNTER_FINDER_URL, { domain, first_name: firstName, last_name: lastName }, apiKey);
}

export function buildHunterAccountRequest(apiKey: string): ProviderRequest {
  return get(HUNTER_ACCOUNT_URL, {}, apiKey);
}

const requestCount = z.object({ remaining: z.number().nonnegative() });
const accountSchema = z.object({
  data: z.object({ requests: z.object({ credits: requestCount.nullish(), searches: requestCount.nullish() }) }),
});

export type HunterAccountResult = { ok: true; remaining: number } | Failure;

/**
 * What is left of the month's quota for the Email Finder. The docs: "Use `remaining` to know how many requests are left" (`available`
 * does not drop as the quota is used); `requests.credits` is only present when the team has one credits pool, and then it is the one to
 * plan with; without it, Email Finder requests use `searches`.
 */
export function parseHunterAccountResponse(httpStatus: number, body: unknown): HunterAccountResult {
  if (httpStatus !== 200) return httpFailure(httpStatus, body);
  const answer = accountSchema.safeParse(body);
  if (!answer.success) return failure("hunter", "bad_response", httpStatus);
  const { credits, searches } = answer.data.data.requests;
  const remaining = credits?.remaining ?? searches?.remaining;
  return remaining === undefined ? failure("hunter", "bad_response", httpStatus) : { ok: true, remaining: Math.floor(remaining) };
}

export function buildEmailVerifierRequest(email: string, apiKey: string): ProviderRequest {
  const address = z.email().safeParse(email.trim());
  if (!address.success) throw new Error("A valid email address is required");
  return get(HUNTER_VERIFIER_URL, { email: address.data }, apiKey);
}

const KIND_BY_STATUS: Record<number, ErrorKind<"hunter">> = {
  202: "pending", // verifier only: still running
  222: "try_later", // verifier only: the other mail server answered oddly
  400: "bad_request",
  401: "auth",
  403: "rate_limited", // NOT "forbidden": Hunter uses 403 for the rate limit
  404: "no_match",
  422: "bad_request",
  429: "out_of_credits", // NOT the rate limit: Hunter uses 429 for the usage limit
  451: "legal_block",
};

function httpFailure(status: number, body: unknown): Failure {
  const kind = KIND_BY_STATUS[status] ?? (status >= 500 && status < 600 ? "server" : "unknown");
  return failure("hunter", kind, status, (body as { errors?: { id?: unknown }[] } | null)?.errors?.[0]?.id);
}

const finderSchema = z.object({
  data: z.object({
    email: z.string().nullish(),
    score: z.number().nullish(),
    accept_all: z.boolean().nullish(),
    provenance: z.string().nullish(),
    verification: z.object({ date: z.string().nullish(), status: z.string().nullish() }).nullish(),
  }),
});

function finderStatus(verification: string | null | undefined, acceptAll: boolean, provenance: string | null): EmailStatus {
  // A server that accepts every address proves nothing about this one.
  if (verification === "accept_all" || (verification === "valid" && acceptAll)) return "guessed";
  if (verification === "valid") return "verified";
  if (!verification && provenance === "inferred") return "guessed";
  return "unknown";
}

export type EmailFinderResult =
  | { ok: true; email: LeadEmail; score: number | null; provenance: string | null; verifiedOn: string | null }
  | Failure;

export function parseEmailFinderResponse(httpStatus: number, body: unknown): EmailFinderResult {
  if (httpStatus !== 200) return httpFailure(httpStatus, body);
  const answer = finderSchema.safeParse(body);
  if (!answer.success) return failure("hunter", "bad_response", httpStatus);
  const { email, score, accept_all, provenance, verification } = answer.data.data;
  if (!email) return failure("hunter", "no_match", httpStatus);
  const address = z.email().safeParse(email);
  if (!address.success) return failure("hunter", "bad_response", httpStatus);
  return {
    ok: true,
    email: { address: address.data, status: finderStatus(verification?.status, accept_all === true, provenance ?? null), source: "hunter" },
    score: score ?? null,
    provenance: provenance ?? null,
    verifiedOn: verification?.date ?? null,
  };
}

const verifierSchema = z.object({ data: z.object({ email: z.string(), status: z.string() }) });

// null means: do not use this address.
const STATUS_BY_VERDICT: Record<string, EmailStatus | null> = {
  valid: "verified",
  accept_all: "guessed",
  webmail: "unknown",
  unknown: "unknown",
  invalid: null,
  disposable: null,
};

export type Verification = { address: string; status: EmailStatus | null };
export type EmailVerifierResult = ({ ok: true; verdict: string } & Verification) | Failure;

export function parseEmailVerifierResponse(httpStatus: number, body: unknown): EmailVerifierResult {
  if (httpStatus !== 200) return httpFailure(httpStatus, body);
  const answer = verifierSchema.safeParse(body);
  if (!answer.success) return failure("hunter", "bad_response", httpStatus);
  const { email, status } = answer.data.data;
  return { ok: true, verdict: status, address: email, status: Object.hasOwn(STATUS_BY_VERDICT, status) ? STATUS_BY_VERDICT[status] : "unknown" };
}

export function withEmail(lead: Lead, email: LeadEmail): Lead {
  return { ...lead, email };
}

/** Applies a check to the address it was about. The lead keeps where the address came from. */
export function applyVerification(lead: Lead, check: Verification): Lead {
  const { email, ...rest } = lead;
  if (!email || email.address.toLowerCase() !== check.address.toLowerCase()) return lead;
  return check.status === null ? rest : { ...rest, email: { ...email, status: check.status } };
}
