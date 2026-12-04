import type { Country, Industry, SizeBand } from "../leads/vocab";
import type { Proposal } from "./proposal";
import { allowsNoRole, ANY_INDUSTRY, icpSchema, type Buyer, type Icp } from "./types";

// What the user edits between the proposal and the confirmed profile. Pure; safe to load in the browser.

export type ProfileForm = {
  industries: Industry[];
  anyIndustry: boolean;
  sizeBands: SizeBand[];
  hqCountries: Country[];
  buyers: Buyer[];
  excludedIndustries: Industry[];
};

/** The fields a search cannot do without. */
export type RequiredField = "industries" | "sizeBands" | "hqCountries" | "buyers" | "openBuyerLevels";

/** The form as "fill it in myself" opens it: nothing chosen, and "any industry" not ticked. */
export const emptyForm = (): ProfileForm => ({ industries: [], anyIndustry: false, sizeBands: [], hqCountries: [], buyers: [], excludedIndustries: [] });

/** Industries the user picked before a form was opened take the place of the form's own, and of "any industry". Nothing else changes. */
export function withPickedIndustries(form: ProfileForm, picks: readonly Industry[]): ProfileForm {
  return picks.length ? { ...form, industries: [...picks], anyIndustry: false } : form;
}

/** Industries both chosen and "never sell to": the search leaves their leads out, so the form warns. With "any industry" nothing is chosen. */
export function clashingIndustries(form: ProfileForm): Industry[] {
  return form.anyIndustry ? [] : form.industries.filter((industry) => form.excludedIndustries.includes(industry));
}

export function proposalToForm(p: Proposal): ProfileForm {
  return {
    industries: [...p.industries.values],
    anyIndustry: p.industriesNote === ANY_INDUSTRY,
    sizeBands: [...p.sizeBands.values],
    hqCountries: [...p.hqCountries.values],
    buyers: p.buyers.values.map((b) => ({ role: b.role, levels: [...b.levels] })),
    excludedIndustries: [...p.exclusions.values],
  };
}

export function formToIcp(form: ProfileForm): { ok: true; icp: Icp } | { ok: false; missing: RequiredField[] } {
  const missing: RequiredField[] = [];
  if (!form.anyIndustry && form.industries.length === 0) missing.push("industries");
  if (form.sizeBands.length === 0) missing.push("sizeBands");
  if (form.hqCountries.length === 0) missing.push("hqCountries");
  if (form.buyers.length === 0) missing.push("buyers");
  if (form.buyers.some((b) => b.role === null && !allowsNoRole(b.levels))) missing.push("openBuyerLevels");
  if (missing.length) return { ok: false, missing };

  // The form offers only allowed values and keeps to the limits; the schema would throw on anything else.
  const icp = icpSchema.parse({
    industries: form.anyIndustry ? [] : form.industries,
    ...(form.anyIndustry ? { industriesNote: ANY_INDUSTRY } : {}),
    sizeBands: form.sizeBands,
    hqCountries: form.hqCountries,
    buyers: form.buyers,
    exclusions: { companyDomains: [], industries: form.excludedIndustries, titleKeywords: [] },
  });
  return { ok: true, icp };
}
