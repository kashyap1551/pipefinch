import { z } from "zod";
import { JOB_LEVELS, JOB_ROLES, type JobLevel, type JobRole } from "../leads/vocab";
import { PREFIX, type KeyStore } from "../workspace/store";
import { titleKey } from "./titleRules";

// PF-84: every job title the AI read, kept in THIS BROWSER (under a key that starts with "pipefinch.", so "Delete everything" removes it),
// so the owner can download the list, mark the readings they agree with, and add them to the word list with `npm run titles:approve`.
// Nothing goes to the server: the server reads the titles, answers, and keeps nothing. A job title alone names no person.

export const TITLE_LOG_KEY = `${PREFIX}titles.v1`;
/** The most titles kept: the oldest go first. */
export const MAX_LOGGED_TITLES = 500;
export const TITLE_LOG_FILE = "ai-read-job-titles.json";

export type LoggedTitle = { title: string; role: JobRole | null; level: JobLevel | null; approved: boolean };

const roleOf = z.union([z.enum(JOB_ROLES), z.null()]);
const levelOf = z.union([z.enum(JOB_LEVELS), z.null()]);
const entrySchema = z.object({ title: z.string().trim().min(1).max(200), role: roleOf, level: levelOf, approved: z.boolean() });

/** What is kept for each title: only those where the AI named something (a "cannot tell" on both is nothing to approve). */
export function addToTitleLog(known: readonly LoggedTitle[], read: readonly { title: string; role: JobRole | null; level: JobLevel | null }[]): LoggedTitle[] {
  const seen = new Set(known.map((entry) => titleKey(entry.title)));
  const added: LoggedTitle[] = [];
  for (const { title, role, level } of read) {
    const key = titleKey(title);
    if (!key || seen.has(key) || (!role && !level)) continue;
    seen.add(key);
    added.push({ title: title.replace(/\s+/g, " ").trim(), role, level, approved: false });
  }
  return [...known, ...added].slice(-MAX_LOGGED_TITLES);
}

export function readTitleLog(storage: KeyStore | null): LoggedTitle[] {
  try {
    const parsed = z.array(entrySchema).safeParse(JSON.parse(storage?.getItem(TITLE_LOG_KEY) ?? "[]"));
    return parsed.success ? parsed.data.slice(-MAX_LOGGED_TITLES) : [];
  } catch {
    return [];
  }
}

/** False when the browser did not keep it. An empty list removes the key. */
export function saveTitleLog(storage: KeyStore | null, entries: readonly LoggedTitle[]): boolean {
  if (!storage) return false;
  try {
    if (entries.length) storage.setItem(TITLE_LOG_KEY, JSON.stringify(entries.slice(-MAX_LOGGED_TITLES)));
    else storage.removeItem(TITLE_LOG_KEY);
    return true;
  } catch {
    return false;
  }
}

/** Adds what a search's answer holds. Never throws: a search must not fail because the browser would not keep a list. */
export function logTitles(storage: KeyStore | null, read: readonly { title: string; role: JobRole | null; level: JobLevel | null }[]): void {
  if (read.length === 0) return;
  saveTitleLog(storage, addToTitleLog(readTitleLog(storage), read));
}

/** The file the owner downloads: every reading with `"approved": false`, to be changed to true for the ones they agree with. */
export const titleLogFile = (entries: readonly LoggedTitle[]): string => `${JSON.stringify(entries, null, 2)}\n`;
