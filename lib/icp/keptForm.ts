import { z } from "zod";
import { COUNTRIES, INDUSTRIES, JOB_LEVELS, JOB_ROLES, SIZE_BANDS } from "../leads/vocab";

// PF-106: what was typed and chosen on "Find leads", kept in the tab's session storage so that a reload does not lose it. It is
// read back only in the exact shape written here; anything else is dropped. The AI's proposal is not kept, only the form.

export const FORM_KEY = "pipefinch.form.v1";

const industry = z.enum(INDUSTRIES);
const form = z.object({
  industries: z.array(industry),
  anyIndustry: z.boolean(),
  sizeBands: z.array(z.enum(SIZE_BANDS)),
  hqCountries: z.array(z.enum(COUNTRIES)),
  buyers: z.array(z.object({ role: z.enum(JOB_ROLES).nullable(), levels: z.array(z.enum(JOB_LEVELS)) })),
  excludedIndustries: z.array(industry),
});

const kept = z.object({
  description: z.string(),
  company: z.object({ name: z.string(), website: z.string(), leaveOut: z.string() }),
  picks: z.array(industry),
  /** The example the form came from, if it did; then the example's own form is taken. */
  example: z.string().optional(),
  /** The form as the person left it; null when there was none. */
  form: form.nullable(),
});

export type KeptForm = z.infer<typeof kept>;

export function parseKeptForm(text: string | null): KeptForm | null {
  if (!text) return null;
  try {
    const read = kept.safeParse(JSON.parse(text));
    return read.success ? read.data : null;
  } catch {
    return null;
  }
}

/** Nothing typed and nothing chosen: not worth keeping. */
export const isEmptyForm = ({ description, company, picks, form: shown }: KeptForm) => !description && !company.name && !company.website && !company.leaveOut && !picks.length && !shown;
