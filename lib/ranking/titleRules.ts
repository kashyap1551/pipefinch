import type { JobLevel, JobRole } from "../leads/vocab";

// Reads a role and a level from a job title, for records that state neither. Pipefinch's own rule, not a provider's; approved by
// the owner on 2026-12-05. This file is the one place for the table, and docs/RANKING.md prints it (tests/titleRules.test.ts).
//
// A phrase matches whole words only, whatever the capitals or the punctuation between them. Role and level are read separately:
// in each list the FIRST rule with a matching phrase wins. A rule that gives nothing stops the search, so that for example a
// "Product Owner" is not read as an owner.

export type RoleRule = { phrases: readonly string[]; role: JobRole | null };
export type LevelRule = { phrases: readonly string[]; levels: readonly JobLevel[] };

export const ROLE_RULES: readonly RoleRule[] = [
  { role: "sales_engineering", phrases: ["sales engineer", "sales engineering", "presales", "pre sales", "vertriebsingenieur", "vertriebsingenieurin"] },
  {
    role: "sales",
    phrases: [
      "sales", "sdr", "bdr", "business development representative", "revenue operations",
      "vertrieb", "vertriebsleiter", "vertriebsleiterin", "vertriebsmitarbeiter", "vertriebsmitarbeiterin", "verkauf", "verkaufsleiter", "verkaufsleiterin",
    ],
  },
  { role: "marketing", phrases: ["marketing", "marketingleiter", "marketingleiterin", "cmo", "demand generation"] },
  { role: "human_resources", phrases: ["human resources", "hr", "talent acquisition", "recruiter", "recruiterin", "personalleiter", "personalleiterin", "personalreferent", "personalreferentin", "personalwesen"] },
  { role: "engineering", phrases: ["engineering", "software engineer", "software developer", "softwareentwickler", "softwareentwicklerin", "cto", "chief technology officer", "head of it", "it leiter", "it leiterin", "leiter it", "leiterin it"] },
  { role: "finance", phrases: ["finance", "cfo", "chief financial officer", "controller", "controlling", "finanzen", "buchhaltung"] },
  { role: "product", phrases: ["product manager", "product managerin", "product owner", "head of product", "produktmanager", "produktmanagerin"] },
  { role: "operations", phrases: ["operations", "ops", "opérations", "operaciones", "operazioni", "coo", "chief operating officer"] },
  { role: "legal", phrases: ["legal", "general counsel", "rechtsabteilung", "justiziar", "justiziarin"] },
  { role: "support", phrases: ["customer support", "technical support", "customer service", "kundendienst"] },
];

export const LEVEL_RULES: readonly LevelRule[] = [
  { levels: ["training"], phrases: ["werkstudent", "werkstudentin", "working student", "praktikant", "praktikantin", "intern", "internship", "sales intern", "marketing intern", "stagiaire", "becario", "becaria", "stagista", "trainee", "auszubildende", "auszubildender", "azubi"] },
  // An assistant to someone is not that someone.
  { levels: [], phrases: ["assistant", "assistent", "assistentin", "assistenz"] },
  { levels: [], phrases: ["product owner", "process owner", "system owner", "art director"] },
  { levels: ["owner", "cxo"], phrases: ["founder ceo", "founder and ceo", "ceo founder", "ceo and founder", "inhaber geschäftsführer", "inhaberin geschäftsführerin", "geschäftsführender gesellschafter", "geschäftsführende gesellschafterin"] },
  { levels: ["owner"], phrases: ["owner", "founder", "cofounder", "inhaber", "inhaberin", "gründer", "gründerin", "mitgründer", "mitgründerin"] },
  { levels: ["vp"], phrases: ["vp", "svp", "evp", "vice president", "vizepräsident", "vizepräsidentin"] },
  {
    levels: ["cxo"],
    phrases: [
      "ceo", "cfo", "cto", "coo", "cmo", "cro", "cso", "cio",
      "chief executive officer", "chief financial officer", "chief technology officer", "chief operating officer", "chief marketing officer",
      "chief revenue officer", "chief sales officer", "chief information officer", "chief commercial officer",
      "managing director", "geschäftsführer", "geschäftsführerin", "vorstand", "vorständin", "pdg", "vd",
    ],
  },
  {
    levels: ["director"],
    phrases: [
      "director", "direktor", "direktorin", "directeur", "directrice", "directora", "direttore", "direttrice", "direktör", "head of", "leiter", "leiterin",
      "vertriebsleiter", "vertriebsleiterin", "verkaufsleiter", "verkaufsleiterin", "marketingleiter", "marketingleiterin",
      "personalleiter", "personalleiterin", "abteilungsleiter", "abteilungsleiterin", "bereichsleiter", "bereichsleiterin",
    ],
  },
  { levels: ["entry"], phrases: ["junior"] },
  { levels: ["manager"], phrases: ["manager", "managerin", "responsable", "responsabile", "team lead", "teamlead", "teamleiter", "teamleiterin", "gruppenleiter", "gruppenleiterin"] },
  { levels: ["senior"], phrases: ["senior"] },
  { levels: ["entry"], phrases: ["sdr", "bdr", "sales development representative", "business development representative"] },
];

export type TitleReading = { role: JobRole | null; levels: JobLevel[] };

/** The text as lowercase words without accents ("opérations" is "operations"), with one space around each, so a phrase can only match whole words. */
const words = (text: string) => ` ${text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(" ")} `;

/** Each rule's phrases in the same folded form, made once. */
const folded = new WeakMap<object, string[]>();
const phrasesOf = (rule: { phrases: readonly string[] }) => {
  const known = folded.get(rule);
  if (known) return known;
  const made = rule.phrases.map(words);
  folded.set(rule, made);
  return made;
};

export function readTitle(jobTitle: string | null): TitleReading {
  const title = words(jobTitle ?? "");
  const first = <R extends { phrases: readonly string[] }>(rules: readonly R[]) => rules.find((rule) => phrasesOf(rule).some((p) => title.includes(p)));
  return { role: first(ROLE_RULES)?.role ?? null, levels: [...(first(LEVEL_RULES)?.levels ?? [])] };
}

/** Both lists as the Markdown that docs/RANKING.md holds. */
export function rulesTable(): string {
  const table = (gives: string, rows: [string, readonly string[]][]) =>
    [`| # | ${gives} | Words in the job title |`, "| - | - | - |", ...rows.map(([result, phrases], i) => `| ${i + 1} | ${result} | ${phrases.join(", ")} |`)].join("\n");
  return [
    table("Role", ROLE_RULES.map((r) => [r.role ?? "nothing", r.phrases])),
    table("Level", LEVEL_RULES.map((r) => [r.levels.join(", ") || "nothing", r.phrases])),
  ].join("\n\n");
}
