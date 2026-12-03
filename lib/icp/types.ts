import { z } from "zod";
import { COUNTRIES, INDUSTRIES, JOB_LEVELS, JOB_ROLES, SIZE_BANDS } from "../leads/vocab";

// The ideal-customer profile AFTER the user has confirmed it. Only confirmed profiles reach a search.

export const MAX_INDUSTRIES = 3;
export const MAX_BUYERS = 3;
export const MAX_EXCLUSIONS = 100;

const word = z.string().trim().min(2).max(100);

export const buyerSchema = z.strictObject({
  role: z.enum(JOB_ROLES),
  /** Empty means any level. */
  levels: z.array(z.enum(JOB_LEVELS)),
});

export const exclusionsSchema = z.strictObject({
  companyDomains: z.array(word).max(MAX_EXCLUSIONS),
  industries: z.array(z.enum(INDUSTRIES)).max(MAX_EXCLUSIONS),
  /** Applied by our own code to the results (lib/icp/exclusions.ts), not sent to the provider. */
  titleKeywords: z.array(word).max(MAX_EXCLUSIONS),
});

export const icpSchema = z.strictObject({
  industries: z.array(z.enum(INDUSTRIES)).min(1).max(MAX_INDUSTRIES),
  sizeBands: z.array(z.enum(SIZE_BANDS)).min(1),
  /** Where the COMPANY has its headquarters. */
  hqCountries: z.array(z.enum(COUNTRIES)).min(1),
  buyers: z.array(buyerSchema).min(1).max(MAX_BUYERS),
  exclusions: exclusionsSchema.default({ companyDomains: [], industries: [], titleKeywords: [] }),
});

export type Icp = z.infer<typeof icpSchema>;
export type Buyer = z.infer<typeof buyerSchema>;
