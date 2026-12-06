import { z } from "zod";

// The Overpass query for one city, and the reading of its answer. Pure: no env, no network (scripts/osmDay0.ts sends it).
// What is kept of a feature: type, id, name, its office/industrial/craft tags, its website tag, and a yes or no for "has a
// contact:website". Phone numbers, email addresses and the values of contact:* tags are dropped here and never written anywhere.
// Sources for the query language and the answer's shape: docs/DECISIONS.md, PF-32.

export const OVERPASS_URL = "https://overpass-api.de/api/interpreter";

export type City = { name: string; adminLevel: "4" | "6" };

/** admin_level 6: an independent city (kreisfreie Stadt); 4: a city state (https://wiki.openstreetmap.org/wiki/DE:Grenze). */
export const DAY0_CITIES: readonly City[] = [
  { name: "Mannheim", adminLevel: "6" },
  { name: "Frankfurt am Main", adminLevel: "6" },
  { name: "Berlin", adminLevel: "4" },
  { name: "Worms", adminLevel: "6" },
];

const KEYS = ["office", "industrial", "craft"] as const;

/** The first "out tags" returns the boundary itself, so that the answer shows which city was searched. */
export function cityQuery(city: City): string {
  return [
    // Less than the server's defaults (180 seconds, 512 MiB): the public server is shared, and a smaller claim is easier to place.
    "[out:json][timeout:120][maxsize:134217728];",
    `rel["boundary"="administrative"]["admin_level"="${city.adminLevel}"]["name"="${city.name}"];`,
    "out tags;",
    "map_to_area->.city;",
    "(",
    ...KEYS.map((key) => `  nwr["${key}"]["name"](area.city);`),
    ");",
    "out tags;",
  ].join("\n");
}

const answerSchema = z.object({
  osm3s: z.object({ timestamp_osm_base: z.string() }),
  remark: z.string().optional(),
  elements: z.array(z.object({ type: z.enum(["node", "way", "relation"]), id: z.number().int(), tags: z.record(z.string(), z.string()).optional() })),
});

export type OsmEntry = {
  type: "node" | "way" | "relation";
  id: number;
  name: string;
  /** "key=value" for the three keys; a value list "a;b" becomes two. */
  tags: string[];
  website?: string;
  hasContactWebsite: boolean;
};

/** A name or address that holds an email address or something like a phone number is not kept. */
const looksLikeContact = (text: string) => /@|mailto:|tel:/i.test(text) || /\+?\d[\d ()/.-]{6,}\d/.test(text);

function websiteOf(value: string | undefined): string | undefined {
  const address = value?.trim();
  if (!address || /\s|@|^(mailto|tel):/i.test(address)) return undefined;
  return /^(https?:\/\/)?[^/:]+\.[^/:]+/i.test(address) ? address : undefined;
}

function entryOf(element: z.infer<typeof answerSchema>["elements"][number]): OsmEntry | null {
  const tags = element.tags ?? {};
  const name = tags.name?.trim();
  if (!name || looksLikeContact(name)) return null;
  const kept = KEYS.flatMap((key) =>
    (tags[key] ?? "")
      .split(";")
      .map((value) => value.trim())
      .filter((value) => value !== "" && value !== "no" && value !== "vacant")
      .map((value) => `${key}=${value}`),
  );
  if (kept.length === 0) return null;
  const website = websiteOf(tags.website);
  return { type: element.type, id: element.id, name, tags: kept, ...(website ? { website } : {}), hasContactWebsite: Boolean(tags["contact:website"]?.trim()) };
}

/** Throws unless the answer holds exactly the one boundary asked for. An answer with a remark is not trusted as complete. */
export function parseCityAnswer(answer: unknown, cityName: string): { dataAsOf: string; entries: OsmEntry[] } {
  const { osm3s, remark, elements } = answerSchema.parse(answer);
  if (remark) throw new Error(`The answer carries a remark, so it may be incomplete: ${remark.slice(0, 200)}`);
  const boundaries = elements.filter((e) => e.type === "relation" && e.tags?.boundary === "administrative");
  if (boundaries.length !== 1 || boundaries[0].tags?.name !== cityName) throw new Error(`Expected exactly one boundary named ${cityName}, found ${boundaries.length}`);
  const entries = elements.filter((e) => e !== boundaries[0]).flatMap((e) => entryOf(e) ?? []);
  return { dataAsOf: osm3s.timestamp_osm_base, entries };
}
