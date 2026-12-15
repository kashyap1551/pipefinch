import { z } from "zod";
import { EXPORT_TARGETS } from "../csv/export";
import { DRAFT_FIELDS, LANGUAGES, type Draft, type Language } from "../email/draftTypes";
import { ANY_INDUSTRY, icpSchema, type Icp } from "../icp/types";
import { countryName, industryName } from "../leads/display";
import { LEAD_FIELD_PATHS, leadSchema, type Lead } from "../leads/types";
import { CRITERIA, FITS, NOTE_KINDS, OUTCOMES, type ExcludedLead, type RankedLead } from "../ranking/rank";

// What Pipefinch keeps in THIS BROWSER and nowhere else: confirmed profiles, the last ranked list of each, email drafts, a log of
// downloads, and the outreach board's marks on saved leads. Safe to load in the browser. Every touch of the storage is inside
// try/catch: a browser may block it, or be full. Only the fields named below are ever written, so an access code or a key cannot
// ride along.

/** Every key Pipefinch writes starts with this; "Delete everything" removes exactly those. */
export const PREFIX = "pipefinch.";
export const WORKSPACE_KEY = `${PREFIX}workspace.v1`;

export const MAX_PROFILES = 20;
export const MAX_SAVED_LEADS = 200;
export const MAX_DRAFTS = 100;
export const MAX_EXPORTS = 100;
/** The longest name of a list: one the user gives, and one code makes. */
const MAX_NAME = 80;
export const MAX_AUTO_NAME = 48;
/** Approved (was DRAFT, PF-35): the start of the name of an imported file's list, "Imported: {file name}". */
export const IMPORT_NAME_PREFIX = "Imported: ";

export type KeyStore = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

export const LIST_SOURCES = ["demo", "live", "import"] as const;
/** Where picked leads went: a file for a CRM, or the user's own webhook. Its address is not logged. */
export const SENT_FORMATS = [...EXPORT_TARGETS, "webhook"] as const;
/** Where a saved draft came from: asked of the AI, written by it in advance for a demo lead, or the template made by code. */
const DRAFT_SOURCES = ["ai", "prepared", "template"] as const;

const when = z.iso.datetime();
const value = z.union([z.string(), z.array(z.string()), z.null()]);
const reasonSchema = z.object({
  criterion: z.enum(CRITERIA),
  outcome: z.enum(OUTCOMES),
  fieldPath: z.enum(LEAD_FIELD_PATHS),
  value,
  inferred: z.literal(true).optional(),
  byAi: z.literal(true).optional(),
  anyIndustry: z.literal(true).optional(),
  anyRole: z.literal(true).optional(),
});
const noteSchema = z.object({
  kind: z.enum(NOTE_KINDS),
  criterion: z.enum(CRITERIA).optional(),
  fieldPath: z.enum(LEAD_FIELD_PATHS),
  value,
  with: z.string().optional(),
  family: z.string().optional(),
  asOf: z.iso.date().optional(),
});
const rankedSchema = z.object({ lead: leadSchema, fit: z.enum(FITS), metCount: z.number().int().min(0), reasons: z.array(reasonSchema), notes: z.array(noteSchema).optional() });
const excludedSchema = z.object({ lead: leadSchema, field: z.enum(LEAD_FIELD_PATHS), value, matched: z.string(), why: z.enum(["own", "list"]).optional() });

const profileSchema = z.object({ id: z.string().min(1), name: z.string().min(1).max(MAX_NAME), description: z.string(), icp: icpSchema, savedAt: when });
const listShape = { source: z.enum(LIST_SOURCES), savedAt: when, total: z.number().int().min(0) };
const draftSchema = z.object({
  profileId: z.string().min(1),
  leadKey: z.string().min(1),
  leadName: z.string().min(1),
  companyName: z.string().min(1),
  language: z.enum(LANGUAGES),
  source: z.enum(DRAFT_SOURCES),
  draft: z.object({ subject: z.string(), body: z.string(), factsUsed: z.array(z.object({ fieldPath: z.enum(DRAFT_FIELDS), value: z.string() })) }),
  savedAt: when,
});
const exportSchema = z.object({ at: when, format: z.enum(SENT_FORMATS), count: z.number().int().min(1) });

/** The outreach board (lib/workspace/board.ts): where a saved lead stands. The first status is the start. */
export const BOARD_STATUSES = ["to_contact", "emailed", "replied", "not_now"] as const;
export const MAX_NOTE = 200;
// PF-36: the kind of the draft last copied for the lead ("ai", "prepared" or "template"). A value we do not know is forgotten, not the mark.
const markSchema = z.object({ status: z.enum(BOARD_STATUSES), nextStep: z.iso.date().optional(), note: z.string().min(1).max(MAX_NOTE).optional(), draftKind: z.enum(DRAFT_SOURCES).optional().catch(undefined) });
export type BoardStatus = (typeof BOARD_STATUSES)[number];
/** Where a draft came from, as the board remembers it: an AI draft, a prepared draft (an AI draft written in advance), or a template. */
export type DraftKind = (typeof DRAFT_SOURCES)[number];
export type BoardMark = z.infer<typeof markSchema>;

export type SavedProfile = { id: string; name: string; description: string; icp: Icp; savedAt: string };
export type ListSource = (typeof LIST_SOURCES)[number];
export type SavedList = { source: ListSource; savedAt: string; total: number; ranked: RankedLead[]; excluded: ExcludedLead[] };
export type SavedDraft = z.infer<typeof draftSchema>;
export type SentFormat = (typeof SENT_FORMATS)[number];
export type ExportEntry = z.infer<typeof exportSchema>;
export type Workspace = {
  version: 1;
  profiles: SavedProfile[];
  lists: Record<string, SavedList>;
  drafts: SavedDraft[];
  exports: ExportEntry[];
  /** By leadKey. Only leads that stand in a saved list, and only those no longer at the start. */
  board: Record<string, BoardMark>;
};

export const emptyWorkspace = (): Workspace => ({ version: 1, profiles: [], lists: {}, drafts: [], exports: [], board: {} });

/** What names a lead in the saved drafts and on the board. */
export const leadKey = (lead: Lead) => `${lead.person.fullName}|${lead.company.name}`;

/** The marks of leads that some saved list still holds: a lead that has left them all leaves the board. */
function keptMarks(marks: Record<string, BoardMark>, lists: Record<string, SavedList>): Record<string, BoardMark> {
  const saved = new Set(Object.values(lists).flatMap((list) => list.ranked.map((r) => leadKey(r.lead))));
  return Object.fromEntries(Object.entries(marks).filter(([key]) => saved.has(key)));
}

/** The items of a list that have the expected shape, holding only the fields of that shape. */
function valid<T>(items: unknown, schema: z.ZodType<T>): T[] {
  if (!Array.isArray(items)) return [];
  return items.flatMap((item) => {
    const read = schema.safeParse(item);
    return read.success ? [read.data] : [];
  });
}

const asRecord = (raw: unknown): Record<string, unknown> => (typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {});

function readList(raw: unknown): SavedList | null {
  const record = asRecord(raw);
  const head = z.object(listShape).safeParse(record);
  if (!head.success) return null;
  return { ...head.data, ranked: valid(record.ranked, rankedSchema) as RankedLead[], excluded: valid(record.excluded, excludedSchema) as ExcludedLead[] };
}

/** A workspace from anything at all. A damaged entry is dropped; the rest stays. */
function cleanWorkspace(raw: unknown): Workspace {
  const record = asRecord(raw);
  if (record.version !== 1) return emptyWorkspace();
  const profiles = valid(record.profiles, profileSchema) as SavedProfile[];
  const raws = asRecord(record.lists);
  const lists = Object.fromEntries(
    profiles.flatMap(({ id }) => {
      const list = readList(raws[id]);
      return list ? [[id, list]] : [];
    }),
  );
  const marks = Object.fromEntries(
    Object.entries(asRecord(record.board)).flatMap(([key, mark]) => {
      const read = markSchema.safeParse(mark);
      return read.success ? [[key, read.data]] : [];
    }),
  );
  return {
    version: 1,
    profiles,
    lists,
    drafts: valid(record.drafts, draftSchema).filter((d) => profiles.some((p) => p.id === d.profileId)),
    exports: valid(record.exports, exportSchema),
    board: keptMarks(marks, lists),
  };
}

export function parseWorkspace(text: string | null): Workspace {
  if (!text) return emptyWorkspace();
  try {
    return cleanWorkspace(JSON.parse(text));
  } catch {
    return emptyWorkspace();
  }
}

export function readRaw(storage: KeyStore | null): { raw: string | null; available: boolean } {
  if (!storage) return { raw: null, available: false };
  try {
    return { raw: storage.getItem(WORKSPACE_KEY), available: true };
  } catch {
    return { raw: null, available: false };
  }
}

export const readWorkspace = (storage: KeyStore | null): Workspace => parseWorkspace(readRaw(storage).raw);

/** False when the browser did not keep it. */
export function writeWorkspace(storage: KeyStore | null, workspace: Workspace): boolean {
  if (!storage) return false;
  try {
    storage.setItem(WORKSPACE_KEY, JSON.stringify(cleanWorkspace(workspace)));
    return true;
  } catch {
    return false;
  }
}

/** Removes everything Pipefinch wrote, and only that. */
export function deleteEverything(storage: KeyStore | null): boolean {
  if (!storage) return false;
  try {
    const own: string[] = [];
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (key?.startsWith(PREFIX)) own.push(key);
    }
    for (const key of own) storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/** The browser's storage, or null where even asking for it fails. */
export function browserStorage(): KeyStore | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** The same profile with the same description is the same entry. A short fingerprint (FNV-1a), not a secret. */
export function profileIdOf(icp: Icp, description: string): string {
  const text = JSON.stringify([icpSchema.parse(icp), description.trim()]);
  let hash = 0x811c9dc5;
  for (let at = 0; at < text.length; at++) hash = Math.imul(hash ^ text.charCodeAt(at), 0x01000193) >>> 0;
  return `${hash.toString(16).padStart(8, "0")}-${text.length}`;
}

const cut = (text: string, length: number) => (text.length <= length ? text : `${text.slice(0, length - 1).trimEnd()}…`);
/** The fewest characters of an industry still worth showing beside the rest of a name. */
const LEAST_INDUSTRY = 8;

/** The name a new list gets: the first industry and the first country, each with "+N" for the others. */
function profileName(icp: Icp): string {
  const others = (all: readonly string[]) => (all.length > 1 ? ` +${all.length - 1}` : "");
  const industry = icp.industries.length ? industryName(icp.industries[0]) : industryName(ANY_INDUSTRY);
  const rest = `${others(icp.industries)} · ${countryName(icp.hqCountries[0])}${others(icp.hqCountries)}`;
  // A long industry is what gets cut, so that the numbers and the country can still be read; with no room for that, the end is.
  const room = MAX_AUTO_NAME - rest.length;
  return room >= LEAST_INDUSTRY ? cut(industry, room) + rest : cut(industry + rest, MAX_AUTO_NAME);
}

/** Where a list is kept when it is not the profile's own search list: an imported file has an entry of its own (PF-35). */
export type ListSlot = { id: string; name: string };

/** The entry of an imported file: the profile it was ranked against, and the file's name. The same file name takes the same entry. */
export function importSlot(icp: Icp, description: string, fileName: string): ListSlot {
  const name = cut(`${IMPORT_NAME_PREFIX}${fileName.trim() || "file"}`, MAX_NAME);
  return { id: `${profileIdOf(icp, description)}+import:${profileIdOf(icp, name)}`, name };
}

/** The saved profiles, without the entries of imported files. */
export const realProfiles = (workspace: Workspace): SavedProfile[] => workspace.profiles.filter((p) => p.id === profileIdOf(p.icp, p.description));

export type RankingToSave = { icp: Icp; description: string; source: ListSource; ranked: readonly RankedLead[]; excluded: readonly ExcludedLead[]; slot?: ListSlot };

/**
 * Saves the profile and its latest ranked list; the newest comes first. Gives the same workspace back when nothing changed.
 * With a `slot` the list is kept under the slot's own entry and never replaces the profile's search list.
 */
export function saveRanking(workspace: Workspace, { icp, description, source, ranked, excluded, slot }: RankingToSave, now: Date): Workspace {
  const id = slot?.id ?? profileIdOf(icp, description);
  const list = readList({
    source,
    savedAt: now.toISOString(),
    total: ranked.length,
    ranked: ranked.slice(0, MAX_SAVED_LEADS),
    excluded: excluded.slice(0, MAX_SAVED_LEADS),
  })!;
  const known = workspace.profiles.find((p) => p.id === id);
  const before = workspace.lists[id];
  if (known && before && JSON.stringify({ ...before, savedAt: "" }) === JSON.stringify({ ...list, savedAt: "" })) return workspace;

  const profile = known ?? { id, name: slot?.name ?? profileName(icp), description: description.trim(), icp: icpSchema.parse(icp), savedAt: now.toISOString() };
  const profiles = [profile, ...workspace.profiles.filter((p) => p.id !== id)].slice(0, MAX_PROFILES);
  const kept = new Set(profiles.map((p) => p.id));
  const lists = Object.fromEntries(Object.entries({ ...workspace.lists, [id]: list }).filter(([key]) => kept.has(key)));
  return {
    ...workspace,
    profiles,
    lists,
    drafts: workspace.drafts.filter((d) => kept.has(d.profileId)),
    board: keptMarks(workspace.board, lists),
  };
}

/**
 * The newest saved list that came from a live search (a real search costs credits, so it must not be lost), with its profile.
 * Imported files and demo lists are not counted. Null when there is none.
 */
export function lastLiveSearch(workspace: Workspace): { profile: SavedProfile; list: SavedList } | null {
  let found: { profile: SavedProfile; list: SavedList } | null = null;
  for (const profile of workspace.profiles) {
    const list = workspace.lists[profile.id];
    if (list?.source === "live" && (!found || list.savedAt > found.list.savedAt)) found = { profile, list };
  }
  return found;
}

export function renameProfile(workspace: Workspace, id: string, name: string): Workspace {
  const clean = name.trim().slice(0, MAX_NAME).trim();
  if (!clean) return workspace;
  return { ...workspace, profiles: workspace.profiles.map((p) => (p.id === id ? { ...p, name: clean } : p)) };
}

export function deleteProfile(workspace: Workspace, id: string): Workspace {
  const lists = Object.fromEntries(Object.entries(workspace.lists).filter(([key]) => key !== id));
  return {
    ...workspace,
    profiles: workspace.profiles.filter((p) => p.id !== id),
    lists,
    drafts: workspace.drafts.filter((d) => d.profileId !== id),
    board: keptMarks(workspace.board, lists),
  };
}

export type DraftToSave = {
  profileId: string;
  lead: Lead;
  language: Language;
  source: (typeof DRAFT_SOURCES)[number];
  draft: Draft;
  /** The template shown because the AI call failed: it never replaces a draft the AI wrote. */
  afterError?: boolean;
};

export function saveDraft(workspace: Workspace, { profileId, lead, language, source, draft, afterError }: DraftToSave, now: Date): Workspace {
  if (!workspace.profiles.some((p) => p.id === profileId)) return workspace;
  const key = leadKey(lead);
  const same = (d: SavedDraft) => d.profileId === profileId && d.leadKey === key && d.language === language;
  if (afterError && workspace.drafts.some((d) => same(d) && d.source !== "template")) return workspace;
  const entry = draftSchema.parse({ profileId, leadKey: key, leadName: lead.person.fullName, companyName: lead.company.name, language, source, draft, savedAt: now.toISOString() });
  return { ...workspace, drafts: [entry, ...workspace.drafts.filter((d) => !same(d))].slice(0, MAX_DRAFTS) };
}

export function logExport(workspace: Workspace, { format, count }: { format: SentFormat; count: number }, now: Date): Workspace {
  const entry = exportSchema.parse({ at: now.toISOString(), format, count });
  return { ...workspace, exports: [entry, ...workspace.exports].slice(0, MAX_EXPORTS) };
}
