import type { JobLevel, JobRole } from "../leads/vocab";
import { allowsNoRole, MAX_BUYERS, type Buyer } from "./types";

// Buyers named in the words of the description, read by our code (PF-41). It is the way back when the model's buyers come out empty:
// its quote was not an exact piece of the description (so the checks emptied the field), or none of its values was on our lists.
// Without it a description that plainly says "founders, CEOs and heads of marketing or product" gave a profile with no buyers.
//
// What it reads: a title that names the buyer (founder, owner, CEO, head of X, director of X, VP of X, X manager, and the German forms),
// with the level that title stands for (the instruction text's rule 6) and, where the title names a department, its role.
// The model's own answer is never changed when it holds buyers: this only fills a field that would be empty.
// Known limit: a title in a sentence about the seller ("I am the founder") is skipped only in the plain cases below.

/** `title`: the words are a title on their own (founder, CEO), not a title with a department after it. */
type Found = { start: number; end: number; role: JobRole | null; levels: JobLevel[]; title?: boolean };

/** The words that name a department, with the role each stands for. Spelled in English and German; the search ignores capitals. */
const DEPARTMENTS: Record<string, JobRole> = {
  marketing: "marketing",
  product: "product",
  "product management": "product",
  produkt: "product",
  produktmanagement: "product",
  sales: "sales",
  vertrieb: "sales",
  engineering: "engineering",
  technology: "engineering",
  tech: "engineering",
  it: "engineering",
  entwicklung: "engineering",
  technik: "engineering",
  finance: "finance",
  financial: "finance",
  finanzen: "finance",
  finanz: "finance",
  accounting: "finance",
  controlling: "finance",
  hr: "human_resources",
  "human resources": "human_resources",
  people: "human_resources",
  talent: "human_resources",
  personal: "human_resources",
  operations: "operations",
  betrieb: "operations",
  logistics: "operations",
  logistik: "operations",
  "supply chain": "operations",
  procurement: "operations",
  einkauf: "operations",
  legal: "legal",
  compliance: "legal",
  recht: "legal",
  "customer success": "support",
  "customer support": "support",
  support: "support",
  kundenservice: "support",
  research: "research",
  forschung: "research",
  design: "creative",
  manufacturing: "manufacturing",
  production: "manufacturing",
  produktion: "manufacturing",
  fertigung: "manufacturing",
  partnerships: "partnerships",
  // PF-100b: People Data Labs files health and safety and quality assurance under the role "manufacturing", not under "health" or
  // "operations" (https://docs.peopledatalabs.com/docs/title-subroles-to-roles, read 2026-12-17).
  "food safety": "manufacturing",
  "food quality": "manufacturing",
  "health and safety": "manufacturing",
  "quality assurance": "manufacturing",
  "quality control": "manufacturing",
  safety: "manufacturing",
};

const NOT_LETTER = "(?<![\\p{L}\\p{N}])";
const NOT_MORE = "(?![\\p{L}\\p{N}])";
const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
/** Longest first, so that "product management" is read before "product". */
const DEPARTMENT = Object.keys(DEPARTMENTS)
  .sort((a, b) => b.length - a.length)
  .map(escape)
  .join("|");
const SEPARATOR = "(?:\\s*[,/&]\\s*(?:(?:and|or|und|oder)\\s+)?|\\s+(?:and|or|und|oder)\\s+)";
const DEPARTMENTS_LIST = `(?:${DEPARTMENT})(?:${SEPARATOR}(?:${DEPARTMENT}))*`;

const departmentsIn = (text: string): JobRole[] => {
  const roles: JobRole[] = [];
  for (const m of text.matchAll(new RegExp(`${NOT_LETTER}(${DEPARTMENT})${NOT_MORE}`, "giu"))) {
    // The lower-case pronoun "it" is not the department.
    if (m[1] === "it") continue;
    const role = DEPARTMENTS[m[1].toLowerCase().replace(/\s+/g, " ")];
    if (role && !roles.includes(role)) roles.push(role);
  }
  return roles;
};

/** The title nouns that carry a level (rule 6: "head of" and "director" mean director). */
const LEVEL_NOUNS: [string, JobLevel][] = [
  ["heads?", "director"],
  ["directors?", "director"],
  ["direktor(?:en|in|innen)?", "director"],
  ["leiter(?:in|innen)?", "director"],
  ["vps?", "vp"],
  ["vice\\s+presidents?", "vp"],
  ["managers?", "manager"],
];
const levelOf = (noun: string): JobLevel => LEVEL_NOUNS.find(([pattern]) => new RegExp(`^(?:${pattern})$`, "iu").test(noun.trim().replace(/\s+/g, " ")))?.[1] ?? "director";
const NOUN = LEVEL_NOUNS.map(([pattern]) => pattern).join("|");

const ROLELESS: [string, JobLevel][] = [
  ["co-?founders?|founders?|owners?|business\\s+owners?|inhaber(?:in|innen)?|gründer(?:in|innen)?|eigentümer(?:in|innen)?", "owner"],
  ["ceos?|managing\\s+directors?|geschäftsführer(?:in|innen)?|geschäftsleitung", "cxo"],
];
/** The chief officers, each with the department it leads. */
const CHIEFS: [string, JobRole][] = [
  ["ctos?|cios?", "engineering"],
  ["cfos?", "finance"],
  ["coos?", "operations"],
  ["cmos?", "marketing"],
  ["cpos?", "product"],
  ["cros?", "sales"],
  ["chros?", "human_resources"],
];

function collect(description: string): Found[] {
  const found: Found[] = [];
  const add = (m: RegExpMatchArray, role: JobRole | null, levels: JobLevel[], title = false) => found.push({ start: m.index!, end: m.index! + m[0].length, role, levels, title });
  const all = (pattern: string) => description.matchAll(new RegExp(pattern, "giu"));

  // "heads of marketing or product", "VP of sales", "Leiter Marketing": one title noun, then the departments it leads.
  for (const m of all(`${NOT_LETTER}(${NOUN})\\s+(?:(?:of|for|in|von|für)\\s+(?:the\\s+)?)?(${DEPARTMENTS_LIST})${NOT_MORE}`)) {
    const noun = m[1];
    const needsOf = /^(heads?|directors?|managers?)$/i.test(noun);
    if (needsOf && !/^\s*(?:of|for|in|von|für)\s/i.test(m[0].slice(noun.length))) continue;
    for (const role of departmentsIn(m[2])) add(m, role, [levelOf(noun)]);
  }
  // "marketing directors", "finance heads", "HR managers".
  for (const m of all(`${NOT_LETTER}(${DEPARTMENT})\\s+(${NOUN})${NOT_MORE}`)) {
    const [role] = departmentsIn(m[1]);
    if (role) add(m, role, [levelOf(m[2])]);
  }
  // German compounds: "Marketingleiter", "Vertriebsleiterin", "Produktchef".
  for (const m of all(`${NOT_LETTER}(${DEPARTMENT})s?-?(leiter(?:in|innen)?|direktor(?:en|in|innen)?|chefs?|manager(?:in|innen)?)${NOT_MORE}`)) {
    const [role] = departmentsIn(m[1]);
    if (role) add(m, role, [/manager/i.test(m[2]) ? "manager" : "director"]);
  }
  // Titles with no department: founders, owners, CEOs.
  for (const [pattern, level] of ROLELESS) for (const m of all(`${NOT_LETTER}(?:${pattern})${NOT_MORE}`)) add(m, null, [level], true);
  // "CMO", "CFO": the chief of one department.
  for (const [pattern, role] of CHIEFS) for (const m of all(`${NOT_LETTER}(?:${pattern})${NOT_MORE}`)) add(m, role, ["cxo"], true);
  for (const m of all(`${NOT_LETTER}chief\\s+([\\p{L}]+(?:\\s+[\\p{L}]+)?)\\s+officers?${NOT_MORE}`)) add(m, departmentsIn(m[1])[0] ?? null, ["cxo"], true);
  return found;
}

/** A singular title followed by "of" or "at" and a name is most likely the seller's own ("the founder of Acme"). Plural titles are buyers. */
function aboutTheSeller(description: string, found: Found): boolean {
  const before = description.slice(Math.max(0, found.start - 30), found.start);
  const after = description.slice(found.end, found.end + 12);
  const own = /(?:\b(?:i am|i'm|we are|we're|ich bin|wir sind)\s+(?:the|a|an|der|die|ein|eine)?\s*|\b(?:our|my|unser\w*|mein\w*)\s+)$/i.test(before);
  const singular = !/s$/i.test(description.slice(found.start, found.end));
  return own || (Boolean(found.title) && singular && /^\s+(?:of|at|from|von|bei)\s+\p{Lu}/u.test(after));
}

/** Two pieces with only commas and joining words between them are one piece of the description. */
const JOINED = /^[\s,;/&]*(?:(?:and|or|und|oder)\s+)?$/i;

export type OwnBuyers = { buyers: Buyer[]; evidence: string; /** The pieces of the description the evidence is made of, each exact. */ pieces: string[] };

/**
 * The buyers the description names, each with the level its title stands for, and the words they rest on: one exact piece of the
 * description, or several pieces each in quotation marks (the same two forms the checks accept from the model). Null when none is named.
 */
export function namedBuyers(description: string): OwnBuyers | null {
  const sorted = collect(description)
    .filter((f) => !aboutTheSeller(description, f))
    .sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));

  const byRole = new Map<Buyer["role"], Buyer["levels"]>();
  const spans: { start: number; end: number }[] = [];
  for (const found of sorted) {
    byRole.set(found.role, [...new Set([...(byRole.get(found.role) ?? []), ...found.levels])]);
    const last = spans.at(-1);
    if (last && found.start <= last.end) last.end = Math.max(last.end, found.end);
    else if (last && JOINED.test(description.slice(last.end, found.start))) last.end = found.end;
    else spans.push({ start: found.start, end: found.end });
  }

  const roles = [...byRole].filter(([role, levels]) => role !== null || allowsNoRole(levels));
  if (roles.length === 0) return null;
  const pieces = spans.map(({ start, end }) => description.slice(start, end));
  const evidence = pieces.length === 1 ? pieces[0] : pieces.map((piece) => `“${piece}”`).join(" and ");
  return { buyers: roles.slice(0, MAX_BUYERS).map(([role, levels]) => ({ role, levels })), evidence, pieces };
}
