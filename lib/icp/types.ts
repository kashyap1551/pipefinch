import { z } from "zod";
import { COUNTRIES, INDUSTRIES, JOB_LEVELS, JOB_ROLES, SIZE_BANDS } from "../leads/vocab";

// The ideal-customer profile AFTER the user has confirmed it. Only confirmed profiles reach a search.

/** How many industries a confirmed profile may name. The AI proposes fewer (MAX_PROPOSED_INDUSTRIES, lib/icp/proposal.ts). */
export const MAX_INDUSTRIES = 5;
export const MAX_BUYERS = 3;
export const MAX_EXCLUSIONS = 100;
/** The one note a profile may carry in place of industries. */
export const ANY_INDUSTRY = "any industry";

const word = z.string().trim().min(2).max(100);

/** The levels that may stand without a role: records often name no department for the person at the top. */
export const ROLELESS_LEVELS = ["owner", "cxo"] as const;

export const allowsNoRole = (levels: readonly string[]) => levels.some((level) => (ROLELESS_LEVELS as readonly string[]).includes(level));

export const buyerSchema = z
  .strictObject({
    /** null means "whatever the department": allowed only when the levels include owner or cxo. */
    role: z.enum(JOB_ROLES).nullable(),
    /** Empty means any level. */
    levels: z.array(z.enum(JOB_LEVELS)),
  })
  .refine((buyer) => buyer.role !== null || allowsNoRole(buyer.levels), { path: ["levels"], message: "A buyer without a role needs the level owner or cxo" });

export const exclusionsSchema = z.strictObject({
  companyDomains: z.array(word).max(MAX_EXCLUSIONS),
  industries: z.array(z.enum(INDUSTRIES)).max(MAX_EXCLUSIONS),
  /** Applied by our own code to the results (lib/icp/exclusions.ts), not sent to the provider. */
  titleKeywords: z.array(word).max(MAX_EXCLUSIONS),
});

const profile = z.strictObject({
  /** Empty only together with `industriesNote`. */
  industries: z.array(z.enum(INDUSTRIES)).max(MAX_INDUSTRIES),
  industriesNote: z.literal(ANY_INDUSTRY).optional(),
  sizeBands: z.array(z.enum(SIZE_BANDS)).min(1),
  /** Where the COMPANY has its headquarters. */
  hqCountries: z.array(z.enum(COUNTRIES)).min(1),
  buyers: z.array(buyerSchema).min(1).max(MAX_BUYERS),
  exclusions: exclusionsSchema.default({ companyDomains: [], industries: [], titleKeywords: [] }),
  /** PF-83: the user's own company, as typed. Its leads are left out by our own code (lib/icp/ownCompany.ts); it is not sent to the provider. */
  own: z.strictObject({ name: word.optional(), website: word.optional() }).optional(),
  /** PF-83: companies to leave out (customers, competitors, partners): names or domains, as typed. Applied by our own code. */
  leaveOut: z.array(word).max(MAX_EXCLUSIONS).optional(),
});

/** Either one to five industries, or none and the note "any industry": never both, never neither. */
export const icpSchema = profile.refine((icp) => (icp.industries.length === 0) === (icp.industriesNote === ANY_INDUSTRY), {
  path: ["industries"],
  message: "Name at least one industry, or say that any industry will do",
});

export type Icp = z.infer<typeof icpSchema>;
export type Buyer = z.infer<typeof buyerSchema>;
