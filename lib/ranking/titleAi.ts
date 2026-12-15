import { z } from "zod";
import type { Lead } from "../leads/types";
import { JOB_LEVELS, JOB_ROLES, type JobLevel, type JobRole } from "../leads/vocab";
import { listReading, titleKey, type TitleReading } from "./titleRules";

// PF-84: AI reads, code decides. For a job title the hand-written word list reads nothing for, the AI may name a role and a level of
// the lists that already exist, or say "cannot tell". Everything it says is checked here; what is not on the lists is thrown away, and
// the ranking rule (lib/ranking/rank.ts) then judges the reading exactly as it judges one made by the word list. Pure.

/** The AI's word for "the title does not say". */
export const CANNOT_TELL = "cannot tell";
/** The most titles one call carries: a search returns at most this many leads. */
export const MAX_TITLES = 100;

export type AiReading = { role: JobRole | null; level: JobLevel | null };
/** By `titleKey`. */
export type TitleReadings = ReadonlyMap<string, AiReading>;

/** The shape the AI must answer in. Values are plain text here and are checked by `checkTitleAnswer`: the model is never trusted. */
export const titleAnswerSchema = z.strictObject({ titles: z.array(z.strictObject({ title: z.string(), role: z.string(), level: z.string() })) });

/**
 * The titles to ask about, each once, in the order they stand: those of leads for which the word list reads nothing for a part
 * (the role, or the level) that the record itself leaves empty. A title a rule reads as "nothing" on purpose (an assistant) is read.
 */
export function unreadTitles(leads: readonly Lead[], max = MAX_TITLES): string[] {
  const seen = new Set<string>();
  const titles: string[] = [];
  for (const { person } of leads) {
    const title = person.jobTitle?.replace(/\s+/g, " ").trim();
    if (!title) continue;
    const key = titleKey(title);
    if (!key || seen.has(key)) continue;
    const read = listReading(title);
    const gap = (!read.roleRead && !person.role) || (!read.levelRead && person.levels.length === 0);
    if (!gap) continue;
    seen.add(key);
    titles.push(title);
    if (titles.length >= max) break;
  }
  return titles;
}

const roles: readonly string[] = JOB_ROLES;
const levels: readonly string[] = JOB_LEVELS;

/**
 * The readings out of whatever the AI answered. Only titles that were asked about, each once (the first answer stands), and only
 * values spelled exactly as on the lists: anything else is thrown away, a role and a level apart. Every title asked is in the result,
 * a title the AI left out as "cannot tell".
 */
export function checkTitleAnswer(answer: unknown, asked: readonly string[]): Map<string, AiReading> {
  const result = new Map<string, AiReading>(asked.map((title) => [titleKey(title), { role: null, level: null }]));
  const given = new Set<string>();
  const list = typeof answer === "object" && answer !== null && Array.isArray((answer as { titles?: unknown }).titles) ? (answer as { titles: unknown[] }).titles : [];
  for (const entry of list) {
    if (typeof entry !== "object" || entry === null) continue;
    const { title, role, level } = entry as Record<string, unknown>;
    if (typeof title !== "string") continue;
    const key = titleKey(title);
    if (!result.has(key) || given.has(key)) continue;
    given.add(key);
    result.set(key, {
      role: typeof role === "string" && roles.includes(role) ? (role as JobRole) : null,
      level: typeof level === "string" && levels.includes(level) ? (level as JobLevel) : null,
    });
  }
  return result;
}

/** What the lead's title says: the word list first, and the AI's reading only for a part the list reads nothing for. */
export function readingFor(lead: Lead, readings?: TitleReadings): TitleReading {
  const title = lead.person.jobTitle;
  const list = listReading(title);
  const ai = title && readings ? readings.get(titleKey(title)) : undefined;
  const byAi: NonNullable<TitleReading["byAi"]> = {};
  let { role, levels: read } = list;
  if (!list.roleRead && ai?.role) {
    role = ai.role;
    byAi.role = true;
  }
  if (!list.levelRead && ai?.level) {
    read = [ai.level];
    byAi.level = true;
  }
  return { role, levels: read, ...(byAi.role || byAi.level ? { byAi } : {}) };
}
