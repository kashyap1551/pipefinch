import type { Industry } from "../leads/vocab";

// HubSpot's "Industry" is a fixed list, and an import accepts only a value that matches one of its options (English label or
// internal value). Pipefinch writes that column only for a value seen on an official HubSpot page; ours always goes into
// "Pipefinch industry". HubSpot's help pages do not list the options (docs/DECISIONS.md, "CSV columns"), so there is one entry,
// the example its company property page gives. Add a line only with the list from HubSpot in hand.

export const HUBSPOT_INDUSTRIES: Partial<Record<Industry, string>> = {
  "airlines/aviation": "Airlines/Aviation",
};

export const hubspotIndustry = (industry: string | null): string | undefined =>
  industry && Object.hasOwn(HUBSPOT_INDUSTRIES, industry) ? HUBSPOT_INDUSTRIES[industry as Industry] : undefined;
