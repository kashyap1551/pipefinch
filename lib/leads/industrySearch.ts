import { INDUSTRY_GROUPS } from "./industryGroups";
import { INDUSTRIES, type Industry } from "./vocab";

// What the industry picker lists. Pure; safe to load in the browser.

/** `label` is the group's name; null for the flat list of a search. */
export type IndustrySection = { label: string | null; industries: Industry[] };

/** With an empty search box, the groups; with text, one flat list of the names holding it anywhere. What is chosen is not offered again. */
export function industrySections(query: string, chosen: readonly Industry[]): IndustrySection[] {
  const wanted = query.trim().toLowerCase();
  const open = (industries: readonly Industry[]) => industries.filter((i) => !chosen.includes(i));
  const sections: IndustrySection[] = wanted
    ? [{ label: null, industries: open(INDUSTRIES.filter((i) => i.includes(wanted))) }]
    : INDUSTRY_GROUPS.map((group) => ({ label: group.name, industries: open(group.industries) }));
  return sections.filter((section) => section.industries.length > 0);
}

/** The place the arrow keys lead to, going round at both ends. -1 means nothing is highlighted. */
export function moveActive(active: number, step: 1 | -1, count: number): number {
  if (count === 0) return -1;
  if (active < 0) return step === 1 ? 0 : count - 1;
  return (active + step + count) % count;
}
