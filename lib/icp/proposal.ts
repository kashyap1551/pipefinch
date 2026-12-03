import { z } from "zod";
import { COUNTRIES, INDUSTRIES, JOB_LEVELS, JOB_ROLES, SIZE_BANDS, type Country, type Industry, type SizeBand } from "../leads/vocab";
import { ANY_INDUSTRY, MAX_BUYERS, MAX_EXCLUSIONS, MAX_INDUSTRIES, type Buyer } from "./types";

// A profile as PROPOSED by the AI, before the user confirms it: the shape the model must answer in, and the checks our code runs
// on that answer. The model is never trusted. Pure; safe to load in the browser.

export const DESCRIPTION_MIN = 20;
export const DESCRIPTION_MAX = 2000;
export const NOT_ENOUGH = "not enough information";
const MAX_NOTES = 1000;

// The model's answer format. Groq's strict mode wants every property required and no others. Caps and duplicates are not in the
// schema (the documentation does not say which limits strict mode accepts): checkProposal enforces them.
const quoted = <T extends z.ZodType>(value: T) => z.strictObject({ values: z.array(value), evidence: z.string() });

export const modelAnswerSchema = z.strictObject({
  industries: quoted(z.enum(INDUSTRIES)),
  // Spelled as in the instruction text.
  industries_note: z.enum([ANY_INDUSTRY]).nullable(),
  sizeBands: quoted(z.enum(SIZE_BANDS)),
  hqCountries: quoted(z.enum(COUNTRIES)),
  buyers: quoted(z.strictObject({ role: z.enum(JOB_ROLES), levels: z.array(z.enum(JOB_LEVELS)) })),
  exclusions: quoted(z.enum(INDUSTRIES)),
  notes: z.string(),
});

export const PROPOSAL_FIELDS = ["industries", "sizeBands", "hqCountries", "buyers", "exclusions"] as const;
export type ProposalField = (typeof PROPOSAL_FIELDS)[number];

/** The values of one field, and the words of the description they rest on (or NOT_ENOUGH, then without values). */
export type Quoted<T> = { values: T[]; evidence: string };

export type Proposal = {
  industries: Quoted<Industry>;
  industriesNote?: typeof ANY_INDUSTRY;
  sizeBands: Quoted<SizeBand>;
  hqCountries: Quoted<Country>;
  buyers: Quoted<Buyer>;
  /** Industries the seller never sells to. */
  exclusions: Quoted<Industry>;
  notes: string;
};

export type Checked = {
  proposal: Proposal;
  /** Fields where the model proposed something without a quote from the description. They were emptied. */
  unsupported: ProposalField[];
};

const flat = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();

/** An exact piece of the description, whatever the capitals and the white space. */
function isQuote(evidence: string, description: string): boolean {
  const quote = flat(evidence);
  return quote !== "" && quote !== NOT_ENOUGH && flat(description).includes(quote);
}

const record = (value: unknown): Record<string, unknown> => (typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Only values on our list, each once. */
const allowed = <T extends string>(values: unknown, vocabulary: readonly T[]): T[] =>
  [...new Set(list(values))].filter((v): v is T => (vocabulary as readonly unknown[]).includes(v));

/** Buyers with an allowed role; a role named twice becomes one buyer with the levels of both. */
function readBuyers(values: unknown): Buyer[] {
  const byRole = new Map<Buyer["role"], Buyer["levels"]>();
  for (const entry of list(values)) {
    const [role] = allowed([record(entry).role], JOB_ROLES);
    if (role) byRole.set(role, [...new Set([...(byRole.get(role) ?? []), ...allowed(record(entry).levels, JOB_LEVELS)])]);
  }
  return [...byRole].map(([role, levels]) => ({ role, levels }));
}

export function checkProposal(answer: unknown, description: string): Checked {
  const raw = record(answer);
  const unsupported: ProposalField[] = [];

  function check<T>(field: ProposalField, read: (values: unknown) => T[], max: number, claimsMore = false): Quoted<T> {
    const given = record(raw[field]);
    const evidence = typeof given.evidence === "string" ? given.evidence.trim() : "";
    const values = read(given.values).slice(0, max);
    if (values.length === 0 && !claimsMore) return { values: [], evidence: NOT_ENOUGH };
    if (isQuote(evidence, description)) return { values, evidence };
    unsupported.push(field);
    return { values: [], evidence: NOT_ENOUGH };
  }

  // "Any industry" is a claim of its own and needs its quote too. Named industries are the narrower answer, so they win over it.
  const saysAny = raw.industries_note === ANY_INDUSTRY && allowed(record(raw.industries).values, INDUSTRIES).length === 0;
  const industries = check("industries", (v) => allowed(v, INDUSTRIES), MAX_INDUSTRIES, saysAny);

  return {
    proposal: {
      industries,
      ...(saysAny && industries.evidence !== NOT_ENOUGH ? { industriesNote: ANY_INDUSTRY } : {}),
      sizeBands: check("sizeBands", (v) => allowed(v, SIZE_BANDS), SIZE_BANDS.length),
      hqCountries: check("hqCountries", (v) => allowed(v, COUNTRIES), COUNTRIES.length),
      buyers: check("buyers", readBuyers, MAX_BUYERS),
      exclusions: check("exclusions", (v) => allowed(v, INDUSTRIES), MAX_EXCLUSIONS),
      notes: typeof raw.notes === "string" ? raw.notes.trim().slice(0, MAX_NOTES) : "",
    },
    unsupported,
  };
}
