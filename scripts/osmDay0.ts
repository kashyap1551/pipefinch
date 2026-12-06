import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { CONTACT } from "../app/privacy/text";
import { INDUSTRIES, type Industry } from "../lib/leads/vocab";
import { BAR, barResult, cityStats, groupPasses, mergeByName, pickSamples, type CityStats, type Count } from "../lib/osm/day0";
import { BAR_GROUPS, INDUSTRY_TAGS, industriesWithoutTag } from "../lib/osm/industryTags";
import { DAY0_CITIES, OVERPASS_URL, cityQuery, parseCityAnswer, type City, type OsmEntry } from "../lib/osm/overpass";

// The first-day test for "real companies for visitors" (round PF-32). Run by hand, never by the site or by a test.
//   npx tsx scripts/osmDay0.ts            prints the queries, sends nothing
//   npx tsx scripts/osmDay0.ts --go       one query per city to the public Overpass API, 65 seconds apart; needs the owner's go
//   npx tsx scripts/osmDay0.ts --report   writes docs/day0/OSM-DAY0.md from the saved answers, sends nothing (this replaces any
//                                         text added to the report by hand)
// A city already saved is not asked again. What is saved holds no phone number, email address or contact:* value, and stays in
// local-data/, which git ignores. A failed query stops the run: nothing is tried again by itself.

const FOLDER = "local-data/osm-day0";
const REPORT = "docs/day0/OSM-DAY0.md";
const PAUSE_MS = 65_000;
const USER_AGENT = `Pipefinch/0.1 (first-day test, run by hand; ${CONTACT})`;

type Saved = { city: string; askedAt: string; dataAsOf: string; answerBytes: number; entries: OsmEntry[] };

const fileOf = (city: City) => `${FOLDER}/${city.name.toLowerCase().replaceAll(" ", "-")}.json`;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchCity(city: City): Promise<Saved> {
  const askedAt = new Date().toISOString();
  const response = await fetch(OVERPASS_URL, {
    method: "POST",
    headers: { "User-Agent": USER_AGENT },
    body: new URLSearchParams({ data: cityQuery(city) }),
    redirect: "error",
    signal: AbortSignal.timeout(240_000),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300)}`);
  const { dataAsOf, entries } = parseCityAnswer(JSON.parse(text), city.name);
  return { city: city.name, askedAt, dataAsOf, answerBytes: Buffer.byteLength(text), entries };
}

async function run() {
  mkdirSync(FOLDER, { recursive: true });
  const missing = DAY0_CITIES.filter((city) => !existsSync(fileOf(city)));
  console.log(`${missing.length} of ${DAY0_CITIES.length} cities to ask. User-Agent: ${USER_AGENT}`);
  for (const [index, city] of missing.entries()) {
    if (index > 0) await wait(PAUSE_MS);
    console.log(`${new Date().toISOString()} asking for ${city.name}`);
    const saved = await fetchCity(city);
    writeFileSync(fileOf(city), `${JSON.stringify(saved)}\n`);
    console.log(`${new Date().toISOString()} ${city.name}: ${saved.entries.length} named features, ${saved.answerBytes} bytes received, data of ${saved.dataAsOf}`);
  }
  console.log("done");
}

const percent = (part: number, whole: number) => (whole === 0 ? "–" : `${Math.floor((100 * part) / whole)}%`);
const cell = ({ count, withWebsite }: Count) => (count === 0 ? "0" : `${count} (${percent(withWebsite, count)})`);
const row = (cells: readonly (string | number)[]) => `| ${cells.join(" | ")} |`;
const table = (head: readonly string[], rows: readonly (readonly (string | number)[])[]) => [row(head), row(head.map(() => "---")), ...rows.map(row)].join("\n");
const bullets = (items: readonly string[]) => (items.length ? items.map((item) => `- ${item}`).join("\n") : "- none");
const kilobytes = (bytes: number) => `${Math.round(bytes / 1024)} KB`;

function report() {
  const saved = DAY0_CITIES.filter((city) => existsSync(fileOf(city))).map((city) => JSON.parse(readFileSync(fileOf(city), "utf8")) as Saved);
  if (saved.length !== DAY0_CITIES.length) throw new Error(`Only ${saved.length} of ${DAY0_CITIES.length} cities are saved; run with --go first.`);
  const heldFile = `${FOLDER}/held-names.json`;
  const heldBack = existsSync(heldFile) ? (JSON.parse(readFileSync(heldFile, "utf8")) as string[]) : [];
  const stats: CityStats[] = saved.map((s) => cityStats(s.city, s.entries));
  const cities = stats.map((s) => s.city);
  const result = barResult(stats);
  const mappedTags = new Set<string>(Object.values(INDUSTRY_TAGS).flat());
  const sum = (industry: Industry) => stats.reduce((total, s) => total + s.industries[industry].count, 0);
  const mapped = INDUSTRIES.filter((industry) => INDUSTRY_TAGS[industry].length > 0);
  const top = [...mapped].sort((a, b) => sum(b) - sum(a)).slice(0, 5);
  const thin = mapped.filter((industry) => stats.every((s) => s.industries[industry].count < BAR.names));
  const samples = (names: readonly string[]) => (names.length ? names.map((name, i) => `${i + 1}. ${name}`).join("\n") : "none with a company's legal form");
  // What a snapshot of this city would hold: the companies with an industry or a pass-bar tag, without the yes/no on contact websites.
  const snapshot = saved.map((s) => {
    const useful = new Set<string>([...mappedTags, ...BAR_GROUPS.flatMap((g) => g.tags)]);
    const companies = mergeByName(s.entries)
      .filter((e) => e.tags.some((tag) => useful.has(tag)))
      .map(({ type, id, name, tags, website }) => ({ type, id, name, tags, website }));
    return { city: s.city, companies: companies.length, bytes: Buffer.byteLength(JSON.stringify(companies)) };
  });

  const text = [
    "# First-day test: real companies from OpenStreetMap",
    "",
    "Data: © OpenStreetMap contributors, available under the Open Database License (https://www.openstreetmap.org/copyright).",
    "",
    "Written by `npx tsx scripts/osmDay0.ts --report` from the answers saved on the owner's computer (not in the repository).",
    "",
    "## The queries",
    "",
    "One query per city to https://overpass-api.de/api/interpreter: named features with office=*, industrial=* or craft=* inside the city's boundary.",
    "",
    table(["City", "Asked (UTC)", "Map data as of", "Answer size"], saved.map((s) => [s.city, s.askedAt, s.dataAsOf, kilobytes(s.answerBytes)])),
    "",
    "## The pass bar (fixed before the first query)",
    "",
    `In at least ${BAR.cities} of the ${cities.length} cities, each of transport and logistics, software and IT, and manufacturing has at least ${BAR.names} named companies, and at least ${BAR.websiteShare * 100}% of those have a website (the \`website\` tag).`,
    "",
    `**Result: ${result.met ? "MET" : "NOT MET"}.** Cities that pass: ${result.passing.length} of ${cities.length}${result.passing.length ? ` (${result.passing.join(", ")})` : ""}.`,
    "",
    table(
      ["City", "Group", "Named companies", "With website tag", "Share", "Group passes", "Share if contact:website counted (not part of the bar)"],
      stats.flatMap((s) =>
        BAR_GROUPS.map(({ name }) => {
          const g = s.groups[name];
          return [s.city, name, g.count, g.withWebsite, percent(g.withWebsite, g.count), groupPasses(g) ? "yes" : "no", percent(g.withAnyWebsite, g.count)];
        }),
      ),
    ),
    "",
    "The groups' tags:",
    "",
    bullets(BAR_GROUPS.map((g) => `${g.name}: ${g.tags.join(", ")}`)),
    "",
    "What each group is made of (named companies per tag; tags with none in all cities are left out):",
    "",
    table(
      ["Group", "Tag", ...cities],
      BAR_GROUPS.flatMap((g) =>
        g.tags
          .map((tag) => ({ tag, counts: saved.map((s) => mergeByName(s.entries).filter((e) => e.tags.includes(tag)).length) }))
          .filter(({ counts }) => counts.some((n) => n > 0))
          .map(({ tag, counts }) => [g.name, tag, ...counts]),
      ),
    ),
    "",
    "## All named entries",
    "",
    "A company is counted once per name and city. These totals also hold public offices, associations, parties and other entries that are not companies.",
    "",
    table(
      ["City", "Named entries", "With website tag", "Share", "Share with website or contact:website", "Standing for no industry of the list"],
      stats.map((s) => [s.city, s.total.count, s.total.withWebsite, percent(s.total.withWebsite, s.total.count), percent(s.total.withAnyWebsite, s.total.count), `${s.withoutIndustry} (${percent(s.withoutIndustry, s.total.count)})`]),
    ),
    "",
    "## Count per mapped industry",
    "",
    "Named companies, and in brackets the share with a website tag. An entry can count in more than one industry.",
    "",
    table(["Industry", ...cities], mapped.map((industry) => [industry, ...stats.map((s) => cell(s.industries[industry]))])),
    "",
    "## Industries OpenStreetMap covers poorly",
    "",
    `**No fitting tag among office, industrial and craft** (${industriesWithoutTag().length} of ${INDUSTRIES.length}). Some of these may be mapped under other keys, which this test did not read or ask for.`,
    "",
    industriesWithoutTag().join(", "),
    "",
    `**A tag, but under ${BAR.names} named companies in every one of the four cities** (${thin.length} of ${mapped.length} mapped industries):`,
    "",
    thin.join(", ") || "none",
    "",
    "## The most frequent tags that stand for no industry",
    "",
    table(["City", "Tags (entries)"], stats.map((s) => [s.city, s.unmapped.slice(0, 12).map(([tag, n]) => `${tag} ${n}`).join(", ")])),
    "",
    "## What a snapshot of these cities would weigh",
    "",
    "Companies with at least one mapped or pass-bar tag, as compact JSON with name, tags, website and OpenStreetMap id.",
    "",
    table(["City", "Companies", "Size"], snapshot.map((s) => [s.city, s.companies, kilobytes(s.bytes)])),
    "",
    "## Sample names",
    "",
    `Only names that carry a company's legal form (GmbH, AG, SE, KGaA, eG, e.V., UG, mbH) are shown, because other names can be a person's name and this repository is public. ${heldBack.length} further names were held back after reading them. The order is fixed by a hash of the OpenStreetMap id, not chosen by hand. These samples therefore look tidier than the whole list.`,
    "",
    ...saved.flatMap((s) => BAR_GROUPS.flatMap((g) => [`### ${s.city}: ${g.name}`, "", samples(pickSamples(s.entries, g.tags, { limit: 10, heldBack })), ""])),
    "### The five largest mapped industries, all four cities together",
    "",
    ...top.flatMap((industry) => [`#### ${industry} (${sum(industry)})`, "", samples(pickSamples(saved.flatMap((s) => s.entries), INDUSTRY_TAGS[industry], { limit: 10, heldBack })), ""]),
    "## The table of industries and tags",
    "",
    table(["Industry", "Tags"], mapped.map((industry) => [industry, INDUSTRY_TAGS[industry].join(", ")])),
    "",
  ].join("\n");

  mkdirSync("docs/day0", { recursive: true });
  writeFileSync(REPORT, text);
  console.log(`Wrote ${REPORT}. Pass bar ${result.met ? "MET" : "NOT MET"}: ${result.passing.length} of ${cities.length} cities.`);
}

const mode = process.argv[2];
if (mode === "--go") {
  run().catch((error: unknown) => {
    console.error(error instanceof Error ? `${error.message}${error.cause instanceof Error ? ` (${error.cause.message})` : ""}` : error);
    process.exitCode = 1;
  });
} else if (mode === "--report") {
  report();
} else {
  console.log(`Nothing is sent without --go. User-Agent: ${USER_AGENT}\n`);
  for (const city of DAY0_CITIES) console.log(`${cityQuery(city)}\n`);
}
