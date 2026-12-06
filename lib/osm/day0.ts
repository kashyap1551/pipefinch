import { createHash } from "node:crypto";
import { INDUSTRIES, type Industry } from "../leads/vocab";
import { BAR_GROUPS, INDUSTRY_TAGS, type BarGroup } from "./industryTags";
import type { OsmEntry } from "./overpass";

// The counting of the first-day test. Pure. The pass bar below was fixed before the first query (round PF-32).

export const BAR = { cities: 3, names: 10, websiteShare: 0.4 } as const;

/** withWebsite: the website tag, which is what the pass bar counts. withAnyWebsite: that tag or a contact:website, for information. */
export type Count = { count: number; withWebsite: number; withAnyWebsite: number };

export type CityStats = {
  city: string;
  total: Count;
  industries: Record<Industry, Count>;
  groups: Record<BarGroup["name"], Count>;
  /** Names whose tags stand for no industry of the list. */
  withoutIndustry: number;
  /** Tags that stand for no industry, the most frequent first. */
  unmapped: [string, number][];
};

/** One company is one name in one city: a name mapped twice (a point and a building, or two branches) counts once. */
export function mergeByName(entries: readonly OsmEntry[]): OsmEntry[] {
  const byName = new Map<string, OsmEntry>();
  for (const entry of entries) {
    const key = entry.name.toLocaleLowerCase("de");
    const known = byName.get(key);
    if (!known) {
      byName.set(key, { ...entry });
      continue;
    }
    const website = known.website ?? entry.website;
    byName.set(key, { ...known, tags: [...new Set([...known.tags, ...entry.tags])], ...(website ? { website } : {}), hasContactWebsite: known.hasContactWebsite || entry.hasContactWebsite });
  }
  return [...byName.values()];
}

const hasOne = (entry: OsmEntry, tags: readonly string[]) => entry.tags.some((tag) => tags.includes(tag));

const countOf = (entries: readonly OsmEntry[]): Count => ({
  count: entries.length,
  withWebsite: entries.filter((e) => e.website).length,
  withAnyWebsite: entries.filter((e) => e.website || e.hasContactWebsite).length,
});

export function cityStats(city: string, entries: readonly OsmEntry[]): CityStats {
  const merged = mergeByName(entries);
  const mapped = new Set<string>(Object.values(INDUSTRY_TAGS).flat());
  const unmapped = new Map<string, number>();
  for (const tag of merged.flatMap((e) => e.tags)) if (!mapped.has(tag)) unmapped.set(tag, (unmapped.get(tag) ?? 0) + 1);
  const countTags = (tags: readonly string[]) => countOf(merged.filter((e) => hasOne(e, tags)));
  return {
    city,
    total: countOf(merged),
    industries: Object.fromEntries(INDUSTRIES.map((industry) => [industry, countTags(INDUSTRY_TAGS[industry])])) as Record<Industry, Count>,
    groups: Object.fromEntries(BAR_GROUPS.map((group) => [group.name, countTags(group.tags)])) as Record<BarGroup["name"], Count>,
    withoutIndustry: merged.filter((e) => !e.tags.some((tag) => mapped.has(tag))).length,
    unmapped: [...unmapped].sort(([a, x], [b, y]) => y - x || a.localeCompare(b)),
  };
}

export const groupPasses = ({ count, withWebsite }: Count) => count >= BAR.names && withWebsite >= BAR.websiteShare * count;

/** A city passes when each of the three groups has enough names and enough of them a website. */
export function barResult(stats: readonly CityStats[]): { met: boolean; passing: string[] } {
  const passing = stats.filter((city) => BAR_GROUPS.every((group) => groupPasses(city.groups[group.name]))).map((city) => city.city);
  return { met: passing.length >= BAR.cities, passing };
}

// Sample names go into a public repository, and a sole trader's name can be a person's name. So only names that carry a company's
// legal form are taken (e.K., GbR, OHG and a bare KG are left out), and names held back after reading them are skipped.
const LEGAL_FORM = /(?<!\p{L})(GmbH|gGmbH|mbH|AG|SE|KGaA|eG|e\. ?V\.|UG)(?!\p{L})/u;

const shuffleKey = (entry: OsmEntry) => createHash("sha256").update(`${entry.type}/${entry.id}`).digest("hex");

/** The same names on every run, in an order that favours no letter and no id. */
export function pickSamples(entries: readonly OsmEntry[], tags: readonly string[], options: { limit: number; heldBack?: readonly string[] }): string[] {
  const held = new Set(options.heldBack ?? []);
  return mergeByName([...entries].sort((a, b) => shuffleKey(a).localeCompare(shuffleKey(b))))
    .filter((e) => hasOne(e, tags) && LEGAL_FORM.test(e.name) && !held.has(e.name))
    .slice(0, options.limit)
    .map((e) => e.name);
}
