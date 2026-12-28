import type { JobLevel, JobRole } from "../leads/vocab";
import approved from "./approvedTitles.json";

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
  { role: "human_resources", phrases: ["human resources", "hr", "talent acquisition", "recruiter", "recruiterin", "personalleiter", "personalleiterin", "personalreferent", "personalreferentin", "personalwesen", "leiter personal", "leiterin personal", "leitung personal", "personalleitung", "people culture"] },
  { role: "engineering", phrases: ["engineering", "software engineer", "software developer", "softwareentwickler", "softwareentwicklerin", "cto", "chief technology officer", "head of it", "it leiter", "it leiterin", "leiter it", "leiterin it"] },
  { role: "finance", phrases: ["finance", "cfo", "chief financial officer", "controller", "controlling", "finanzen", "buchhaltung"] },
  { role: "product", phrases: ["product manager", "product managerin", "product owner", "head of product", "produktmanager", "produktmanagerin"] },
  {
    role: "operations",
    phrases: [
      "operations", "ops", "opérations", "operaciones", "operazioni", "coo", "chief operating officer",
      // PF-106, DRAFT: production, plant and technical heads as German files write them, and field service.
      "produktionsleiter", "produktionsleiterin", "produktionsleitung", "leiter produktion", "leiterin produktion", "fertigungsleiter", "fertigungsleiterin", "leiter fertigung",
      "werksleiter", "werksleiterin", "werkleiter", "werkleiterin", "werksleitung", "betriebsleiter", "betriebsleiterin", "betriebsleitung",
      "technischer leiter", "technische leiterin", "technische leitung", "leiter technik", "leiterin technik", "field service",
    ],
  },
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
      // PF-106, DRAFT.
      "produktionsleiter", "produktionsleiterin", "produktionsleitung", "fertigungsleiter", "fertigungsleiterin", "werksleiter", "werksleiterin", "werkleiter", "werkleiterin",
      "werksleitung", "betriebsleiter", "betriebsleiterin", "betriebsleitung", "technische leitung", "personalleitung",
    ],
  },
  { levels: ["entry"], phrases: ["junior"] },
  { levels: ["manager"], phrases: ["manager", "managerin", "responsable", "responsabile", "team lead", "teamlead", "teamleiter", "teamleiterin", "gruppenleiter", "gruppenleiterin"] },
  { levels: ["senior"], phrases: ["senior"] },
  { levels: ["entry"], phrases: ["sdr", "bdr", "sales development representative", "business development representative"] },
];

/** `byAi` (PF-84): which part came from the AI's reading of a title the list could not read. Absent from what the word list reads. */
export type TitleReading = { role: JobRole | null; levels: JobLevel[]; byAi?: { role?: true; level?: true } };

/** PF-84: a whole title the owner approved after the AI read it (scripts/titles-approve.ts adds them to lib/ranking/approvedTitles.json). */
export type ApprovedTitle = { title: string; role: JobRole | null; level: JobLevel | null };
export const APPROVED_TITLES: readonly ApprovedTitle[] = approved as ApprovedTitle[];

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

/** A title as it is compared: lowercase words, no accents, no punctuation, one space between. */
export const titleKey = (title: string): string => words(title).trim();

/** What the word list reads, and for each part whether any rule matched at all ("matched, and gives nothing" is a reading: an assistant is nobody's level). */
export type ListReading = { role: JobRole | null; levels: JobLevel[]; roleRead: boolean; levelRead: boolean };

export function listReading(jobTitle: string | null, approvedTitles: readonly ApprovedTitle[] = APPROVED_TITLES): ListReading {
  const title = words(jobTitle ?? "");
  const first = <R extends { phrases: readonly string[] }>(rules: readonly R[]) => rules.find((rule) => phrasesOf(rule).some((p) => title.includes(p)));
  const roleRule = first(ROLE_RULES);
  const levelRule = first(LEVEL_RULES);
  // The owner's approved titles come after the hand-written rules, and only for a part they read nothing for. A whole title, never a part of one.
  const same = approvedTitles.find((entry) => titleKey(entry.title) === title.trim() && title.trim() !== "");
  const role = roleRule ? (roleRule.role ?? null) : (same?.role ?? null);
  const levels = levelRule ? [...levelRule.levels] : same?.level ? [same.level] : [];
  return { role, levels, roleRead: Boolean(roleRule) || Boolean(same?.role), levelRead: Boolean(levelRule) || Boolean(same?.level) };
}

export function readTitle(jobTitle: string | null): TitleReading {
  const { role, levels } = listReading(jobTitle);
  return { role, levels };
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

/**
 * PF-100b: words that name work of another kind than any buyer role, which a provider may still file under "operations". People Data
 * Labs puts the sub roles administrative, corporate development, strategy and investor relations (and aides, building and grounds,
 * executive) under the role "operations" (https://docs.peopledatalabs.com/docs/title-subroles-to-roles, read 2026-12-17), so that a
 * "Senior Vice President of Corporate Development" and an "Administrative Director" carry the role "operations" in the record. The
 * rest are functions the rules above do not read. Approved by the reviewer (an AI), at the owner's request, 17 December 2026 (docs/WORDING.md, PF-100b).
 */
export const OTHER_FUNCTION_PHRASES: readonly string[] = [
  "corporate development", "business development", "strategy", "administrative", "administration", "corporate affairs", "investor relations",
  "communications", "public relations", "treasury", "tax", "real estate",
];

/**
 * True when the job title names a function of its own and none of the roles asked: a word of the lists above for another role, or one
 * of OTHER_FUNCTION_PHRASES. A title that names a role asked as well ("Strategy and Operations") is not another function's.
 */
export function namesOtherFunction(jobTitle: string | null, asked: readonly string[]): boolean {
  const title = words(jobTitle ?? "");
  if (!title.trim()) return false;
  const named = (phrases: readonly string[]) => phrases.some((phrase) => title.includes(words(phrase)));
  if (ROLE_RULES.some((rule) => rule.role !== null && asked.includes(rule.role) && named(rule.phrases))) return false;
  return ROLE_RULES.some((rule) => rule.role !== null && named(rule.phrases)) || named(OTHER_FUNCTION_PHRASES);
}
