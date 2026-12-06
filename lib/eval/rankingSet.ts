import file from "../../fixtures/ranking/ranking-set.json";
import { EXAMPLE_LEADS } from "../demo/exampleLeads";
import { EXAMPLES, type ExampleId } from "../demo/examples";
import { formToIcp, proposalToForm } from "../icp/form";
import type { Icp } from "../icp/types";
import type { Lead } from "../leads/types";
import { SIZE_BANDS, type SizeBand } from "../leads/vocab";
import { rankLeads, type Fit, type Ranking } from "../ranking/rank";

// The ranking set of round PF-35 (docs/quality/RANKING-SET.md; the data is fixtures/ranking/ranking-set.json). Pure: no network, no AI.
// Part 1 is the 40 invented example leads, each against its own example's profile. Part 2 is 16 invented leads against the UK
// example's profile. Both are scored by the ranking code as it stands, so the same file scores the code before and after a change.

/** The clock the set is scored with: 6 December 2026. */
export const SET_CLOCK = new Date(`${file.clock}T12:00:00Z`);

export type Ranker = (leads: readonly Lead[], icp: Icp) => Ranking;
const today: Ranker = (leads, icp) => rankLeads(leads, icp, { now: SET_CLOCK });

type Part2Row = { n: number; name: string; title: string; industry: string; employees: number | null; country: string; jobStart: string | null; expected: Fit; junior?: true; firstAmongHighs?: true };
const part2Rows = file.part2.leads as Part2Row[];
const part1Bands = file.part1.bands as Record<ExampleId, Record<string, Fit>>;

/** The size band of a head count, as PDL's bands read ("51-200" holds 200 and 51). */
export function sizeBandOf(employees: number | null): SizeBand | null {
  if (employees === null) return null;
  const band = SIZE_BANDS.find((b) => {
    const [from, to] = b.endsWith("+") ? [Number.parseInt(b, 10), Infinity] : b.split("-").map(Number);
    return employees >= from && employees <= to;
  });
  return band ?? null;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** A lead of Part 2: a job title only, no role and no level stated, as a CSV import would hold it. */
export function part2Lead(row: Part2Row): Lead {
  const [firstName, ...rest] = row.name.split(" ");
  return {
    person: { fullName: row.name, firstName, lastName: rest.join(" "), jobTitle: row.title, role: null, levels: [] },
    company: { name: `Set Company ${pad(row.n)}`, domain: `set-${pad(row.n)}.example.com`, sizeRange: sizeBandOf(row.employees), industry: row.industry, hqCountry: row.country },
    ...(row.jobStart ? { jobStartDate: row.jobStart } : {}),
    source: "csv",
  };
}

export const profileOf = (id: ExampleId): Icp => {
  const read = formToIcp(proposalToForm(EXAMPLES.find((e) => e.id === id)!.proposal));
  if (!read.ok) throw new Error(`the example ${id} has an incomplete profile`);
  return read.icp;
};

export type ScoredRow = {
  part: 1 | 2;
  /** "UK" for Part 1, "UK 16" for Part 2 */
  where: string;
  name: string;
  title: string;
  expected: Fit;
  got: Fit;
  /** An intern, trainee or junior: may not stand above Low. */
  junior: boolean;
  /** Part 2, row 16: also has to come first among the Highs. */
  firstAmongHighs: boolean;
  firstOk: boolean;
  /** The reasons that decided it, one line (for the score documents). */
  why: string;
};

export type ScoredSet = { part1: ScoredRow[]; part2: ScoredRow[] };

const JUNIOR_LEVELS = ["training", "unpaid", "entry"];

const whyLine = (ranked: Ranking["ranked"][number]) =>
  ranked.reasons.map((r) => `${r.criterion} ${r.outcome}${r.inferred ? " (from title)" : ""}`).join(", ");

export function scoreRankingSet(rank: Ranker = today): ScoredSet {
  const part1 = (Object.keys(part1Bands) as ExampleId[]).flatMap((id) => {
    const ranking = rank(EXAMPLE_LEADS[id], profileOf(id));
    return EXAMPLE_LEADS[id].map((lead): ScoredRow => {
      const got = ranking.ranked.find((r) => r.lead === lead)!;
      return {
        part: 1,
        where: id,
        name: lead.person.fullName,
        title: lead.person.jobTitle ?? "",
        expected: part1Bands[id][lead.person.fullName],
        got: got.fit,
        junior: lead.person.levels.some((l) => JUNIOR_LEVELS.includes(l)),
        firstAmongHighs: false,
        firstOk: true,
        why: whyLine(got),
      };
    });
  });

  const leads = part2Rows.map(part2Lead);
  const ranking = rank(leads, profileOf("UK"));
  const firstHigh = ranking.ranked.find((r) => r.fit === "high");
  const part2 = part2Rows.map((row, i): ScoredRow => {
    const got = ranking.ranked.find((r) => r.lead === leads[i])!;
    return {
      part: 2,
      where: `UK ${row.n}`,
      name: row.name,
      title: row.title,
      expected: row.expected,
      got: got.fit,
      junior: row.junior === true,
      firstAmongHighs: row.firstAmongHighs === true,
      firstOk: row.firstAmongHighs !== true || firstHigh?.lead === leads[i],
      why: whyLine(got),
    };
  });
  return { part1, part2 };
}

export type Bar = { id: number; text: string; pass: boolean; detail: string };

/** The four bars of docs/quality/RANKING-SET.md. */
export function barsOf({ part1, part2 }: ScoredSet): Bar[] {
  const all = [...part1, ...part2];
  const highLow = all.filter((r) => r.expected === "high" && r.got === "low");
  const juniorUp = all.filter((r) => r.junior && r.got !== "low");
  const right2 = part2.filter((r) => r.got === r.expected && r.firstOk).length;
  const moved1 = part1.filter((r) => r.got !== r.expected);
  const names = (rows: ScoredRow[]) => (rows.length ? rows.map((r) => `${r.where} ${r.name}`).join("; ") : "none");
  return [
    { id: 1, text: "No row the set calls High is Low", pass: highLow.length === 0, detail: names(highLow) },
    { id: 2, text: "No intern, trainee or junior row is above Low", pass: juniorUp.length === 0, detail: names(juniorUp) },
    { id: 3, text: "At least 15 of the 16 Part 2 rows are in their expected band", pass: right2 >= 15, detail: `${right2} of ${part2.length}` },
    { id: 4, text: "All 40 example leads keep their band", pass: moved1.length === 0, detail: names(moved1) },
  ];
}

const cell = (text: string) => text.replace(/\|/g, "\\|");
const mark = (r: ScoredRow) => (r.got === r.expected && r.firstOk ? "yes" : "NO");
const label = (fit: Fit) => fit.charAt(0).toUpperCase() + fit.slice(1);

/** The two parts as Markdown tables. */
export function renderScore(scored: ScoredSet): string {
  const tally = (rows: ScoredRow[]) => `${rows.filter((r) => r.got === r.expected && r.firstOk).length} of ${rows.length}`;
  const head = "| # | Name | Title | Expected | Got | In band |\n| - | - | - | - | - | - |";
  const line = (r: ScoredRow) => `| ${r.where} | ${cell(r.name)} | ${cell(r.title)} | ${label(r.expected)}${r.firstAmongHighs ? ", first among the Highs" : ""} | ${label(r.got)}${r.firstAmongHighs && !r.firstOk ? " (not first)" : ""} | ${mark(r)} |`;
  return [
    `**Part 1: the 40 example leads, in their band: ${tally(scored.part1)}**`,
    "",
    ...(scored.part1.every((r) => r.got === r.expected)
      ? ["All 40 are in the band they had before the round."]
      : [head, ...scored.part1.filter((r) => r.got !== r.expected).map(line)]),
    "",
    `**Part 2: the 16 leads against the UK example's profile, in their band: ${tally(scored.part2)}**`,
    "",
    head,
    ...scored.part2.map(line),
    `Rows 1 to 10: ${tally(scored.part2.slice(0, 10))}.`,
  ].join("\n");
}

/** The four bars as Markdown: each marked PASS or FAIL. */
export function renderBars(bars: Bar[]): string {
  return ["| Bar | Result | Detail |", "| - | - | - |", ...bars.map((b) => `| ${b.id}. ${b.text} | ${b.pass ? "PASS" : "FAIL"} | ${cell(b.detail)} |`)].join("\n");
}
