import { z } from "zod";
import { icpSchema, type Icp } from "../icp/types";
import { httpsUrl, normalizeDomain } from "../leads/normalize";
import { leadSchema, type Lead, type LeadFieldPath } from "../leads/types";
import { SIZE_BANDS, type SizeBand } from "../leads/vocab";
import { failure, type ErrorKind, type Failure } from "./errors";
import { requireKey, type ProviderRequest } from "./types";

// People Data Labs, Person Search API. Every fact used here has its documentation URL in docs/DECISIONS.md.
// Pure: no environment, no network. The key is handed in.

export const PDL_SEARCH_URL = "https://api.peopledatalabs.com/v5/person/search";
/** The documented upper limit of `size`. Each returned record costs one credit. */
export const PDL_MAX_SIZE = 100;

/**
 * The response header that tells how many credits are left in all (https://docs.peopledatalabs.com/docs/usage-limits.md: "The total
 * number of credits that you have available to consume"; at zero "all API requests will return `402` errors"). Every API response includes it.
 */
export const PDL_CREDITS_LEFT_HEADER = "x-totallimit-remaining";

/** The credits left, read from the headers of an answer we already have. Never asks for it. Null when the header is missing or is not a whole number. */
export function readPdlCreditsLeft(headers: Record<string, string> | undefined): number | null {
  const raw = headers?.[PDL_CREDITS_LEFT_HEADER]?.trim();
  return raw && /^\d{1,9}$/.test(raw) ? Number(raw) : null;
}

/** Which PDL field each lead field is read from. */
export const PDL_FIELD_MAP: Partial<Record<LeadFieldPath, string>> = {
  "person.fullName": "full_name",
  "person.firstName": "first_name",
  "person.lastName": "last_name",
  "person.jobTitle": "job_title",
  "person.role": "job_title_role",
  "person.levels": "job_title_levels",
  "person.linkedinUrl": "linkedin_url",
  "company.name": "job_company_name",
  "company.domain": "job_company_website",
  "company.sizeRange": "job_company_size",
  "company.industry": "job_company_industry",
  "company.hqCountry": "job_company_location_country",
  "company.hqCity": "job_company_location_locality",
  "company.linkedinUrl": "job_company_linkedin_url",
  jobStartDate: "job_start_date",
  lastVerified: "job_last_verified",
  "email.address": "work_email",
};

/** Data minimisation: we ask only for what we keep (no phones, no personal emails, no home location). */
export const PDL_DATA_INCLUDE = Object.values(PDL_FIELD_MAP).join(",");

type Clause =
  | { term: Record<string, string> }
  | { terms: Record<string, string[]> }
  | { bool: { must?: Clause[]; should?: Clause[]; must_not?: Clause[] } };

export type PdlQuery = { bool: { must: Clause[]; must_not?: Clause[] } };

export function buildPdlSearchQuery(icp: Icp): PdlQuery {
  const { industries, sizeBands, hqCountries, buyers, exclusions } = icpSchema.parse(icp);

  // A buyer without a role is asked for by level alone (the schema makes sure it has one).
  const anyBuyer: Clause[] = buyers.map(({ role, levels }) => ({
    bool: {
      must: [...(role ? [{ term: { job_title_role: role } }] : []), ...(levels.length ? [{ terms: { job_title_levels: levels } }] : [])],
    },
  }));

  const must: Clause[] = [
    // The company's headquarters, never `location_country` (where the person lives).
    { terms: { job_company_location_country: hqCountries } },
    // No industries means "any industry": then there is no industry filter, only the exclusions below.
    ...(industries.length ? [{ terms: { job_company_industry: industries } }] : []),
    { terms: { job_company_size: sizeBands } },
    { bool: { should: anyBuyer } },
  ];

  const domains = exclusions.companyDomains.map(normalizeDomain).filter((d): d is string => d !== null);
  const mustNot: Clause[] = [
    ...(domains.length ? [{ terms: { job_company_website: domains } }] : []),
    ...(exclusions.industries.length ? [{ terms: { job_company_industry: exclusions.industries } }] : []),
  ];

  return { bool: { must, ...(mustNot.length ? { must_not: mustNot } : {}) } };
}

export function buildPdlSearchRequest(icp: Icp, apiKey: string, options: { size: number }): ProviderRequest {
  const key = requireKey(apiKey);
  if (!Number.isInteger(options.size) || options.size < 1) throw new Error("size must be a whole number of at least 1");
  return {
    method: "POST",
    url: PDL_SEARCH_URL,
    headers: { "X-Api-Key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      query: buildPdlSearchQuery(icp),
      size: Math.min(options.size, PDL_MAX_SIZE),
      titlecase: true,
      data_include: PDL_DATA_INCLUDE,
    }),
  };
}

const successSchema = z.object({
  data: z.array(z.unknown()),
  total: z.number().int().nonnegative(),
  scroll_token: z.string().nullish(),
});

// A field may be null, missing, or (for locked fields on some plans) true/false. Only real text is text.
const readText = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value.trim() : null);
const readEnum = (value: unknown): string | null => readText(value)?.toLowerCase() ?? null;
const readDate = (value: unknown): string | undefined => {
  const text = readText(value);
  return text && /^\d{4}(-\d{2}(-\d{2})?)?$/.test(text) ? text : undefined;
};
const optional = <K extends string, V>(key: K, value: V | null | undefined) => (value ? ({ [key]: value } as Record<K, V>) : {});

function readLead(raw: unknown): Lead | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const levels = Array.isArray(r.job_title_levels) ? r.job_title_levels.map(readEnum).filter((l): l is string => l !== null) : [];
  const size = readEnum(r.job_company_size);
  const workEmail = z.email().safeParse(readEnum(r.work_email));

  const lead = leadSchema.safeParse({
    person: {
      fullName: readText(r.full_name),
      firstName: readText(r.first_name),
      lastName: readText(r.last_name),
      jobTitle: readText(r.job_title),
      role: readEnum(r.job_title_role),
      levels: [...new Set(levels)],
      ...optional("linkedinUrl", httpsUrl(r.linkedin_url)),
    },
    company: {
      name: readText(r.job_company_name),
      domain: normalizeDomain(r.job_company_website),
      sizeRange: (SIZE_BANDS as readonly string[]).includes(size ?? "") ? (size as SizeBand) : null,
      industry: readEnum(r.job_company_industry),
      hqCountry: readEnum(r.job_company_location_country),
      ...optional("hqCity", readText(r.job_company_location_locality)),
      ...optional("linkedinUrl", httpsUrl(r.job_company_linkedin_url)),
    },
    ...optional("jobStartDate", readDate(r.job_start_date)),
    ...optional("lastVerified", readDate(r.job_last_verified)),
    // PDL gives no verification result with an address, so we claim none.
    ...(workEmail.success ? { email: { address: workEmail.data, status: "unknown", source: "pdl" } } : {}),
    source: "pdl",
  });
  return lead.success ? lead.data : null;
}

export type PdlSearchResult =
  | {
      ok: true;
      leads: Lead[];
      total: number;
      /** What was billed: every record in `data`, whether we could use it or not. */
      recordsReturned: number;
      skipped: number;
      scrollToken: string | null;
    }
  | Failure;

const KIND_BY_STATUS: Record<number, ErrorKind<"pdl">> = {
  400: "bad_request",
  401: "auth",
  402: "out_of_credits",
  404: "no_match",
  405: "bad_request",
  429: "rate_limited",
};

export function parsePdlSearchResponse(httpStatus: number, body: unknown): PdlSearchResult {
  if (httpStatus !== 200) {
    const kind = KIND_BY_STATUS[httpStatus] ?? (httpStatus >= 500 && httpStatus < 600 ? "server" : "unknown");
    return failure("pdl", kind, httpStatus, (body as { error?: { type?: unknown } } | null)?.error?.type);
  }
  const answer = successSchema.safeParse(body);
  if (!answer.success) return failure("pdl", "bad_response", httpStatus);
  const read = answer.data.data.map(readLead);
  const leads = read.filter((l): l is Lead => l !== null);
  return {
    ok: true,
    leads,
    total: answer.data.total,
    recordsReturned: read.length,
    skipped: read.length - leads.length,
    scrollToken: answer.data.scroll_token ?? null,
  };
}
