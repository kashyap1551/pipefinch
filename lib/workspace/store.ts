import { z } from "zod";
import { EXPORT_TARGETS } from "../csv/export";
import { DRAFT_FIELDS, LANGUAGES, type Draft, type Language } from "../email/draftTypes";
import { ANY_INDUSTRY, icpSchema, type Icp } from "../icp/types";
import { countryName, plainName } from "../leads/display";
import { LEAD_FIELD_PATHS, leadSchema, type Lead } from "../leads/types";
import { CRITERIA, FITS, OUTCOMES, type ExcludedLead, type RankedLead } from "../ranking/rank";

// What Pipefinch keeps in THIS BROWSER and nowhere else: confirmed profiles, the last ranked list of each, email drafts and a log of
// downloads. Safe to load in the browser. Every touch of the storage is inside try/catch: a browser may block it, or be full.
// Only the fields named below are ever written, so an access code or a key cannot ride along.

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
  anyIndustry: z.literal(true).optional(),
  anyRole: z.literal(true).optional(),
});
const rankedSchema = z.object({ lead: leadSchema, fit: z.enum(FITS), metCount: z.number().int().min(0), reasons: z.array(reasonSchema) });
const excludedSchema = z.object({ lead: leadSchema, field: z.enum(LEAD_FIELD_PATHS), value, matched: z.string() });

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

export type SavedProfile = { id: string; name: string; description: string; icp: Icp; savedAt: string };
export type ListSource = (typeof LIST_SOURCES)[number];
export type SavedList = { source: ListSource; savedAt: string; total: number; ranked: RankedLead[]; excluded: ExcludedLead[] };
export type SavedDraft = z.infer<typeof draftSchema>;
export type SentFormat = (typeof SENT_FORMATS)[number];
export type ExportEntry = z.infer<typeof exportSchema>;
export type Workspace = { version: 1; profiles: SavedProfile[]; lists: Record<string, SavedList>; drafts: SavedDraft[]; exports: ExportEntry[] };

export const emptyWorkspace = (): Workspace => ({ version: 1, profiles: [], lists: {}, drafts: [], exports: [] });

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
  const lists = asRecord(record.lists);
  return {
    version: 1,
    profiles,
    lists: Object.fromEntries(
      profiles.flatMap(({ id }) => {
        const list = readList(lists[id]);
        return list ? [[id, list]] : [];
      }),
    ),
    drafts: valid(record.drafts, draftSchema).filter((d) => profiles.some((p) => p.id === d.profileId)),
    exports: valid(record.exports, exportSchema),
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
  const industry = icp.industries.length ? plainName(icp.industries[0]) : ANY_INDUSTRY;
  const rest = `${others(icp.industries)} · ${countryName(icp.hqCountries[0])}${others(icp.hqCountries)}`;
  // A long industry is what gets cut, so that the numbers and the country can still be read; with no room for that, the end is.
  const room = MAX_AUTO_NAME - rest.length;
  return room >= LEAST_INDUSTRY ? cut(industry, room) + rest : cut(industry + rest, MAX_AUTO_NAME);
}

export type RankingToSave = { icp: Icp; description: string; source: ListSource; ranked: readonly RankedLead[]; excluded: readonly ExcludedLead[] };

/** Saves the profile and its latest ranked list; the newest comes first. Gives the same workspace back when nothing changed. */
export function saveRanking(workspace: Workspace, { icp, description, source, ranked, excluded }: RankingToSave, now: Date): Workspace {
  const id = profileIdOf(icp, description);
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

  const profile = known ?? { id, name: profileName(icp), description: description.trim(), icp: icpSchema.parse(icp), savedAt: now.toISOString() };
  const profiles = [profile, ...workspace.profiles.filter((p) => p.id !== id)].slice(0, MAX_PROFILES);
  const kept = new Set(profiles.map((p) => p.id));
  return {
    ...workspace,
    profiles,
    lists: Object.fromEntries(Object.entries({ ...workspace.lists, [id]: list }).filter(([key]) => kept.has(key))),
    drafts: workspace.drafts.filter((d) => kept.has(d.profileId)),
  };
}

export function renameProfile(workspace: Workspace, id: string, name: string): Workspace {
  const clean = name.trim().slice(0, MAX_NAME).trim();
  if (!clean) return workspace;
  return { ...workspace, profiles: workspace.profiles.map((p) => (p.id === id ? { ...p, name: clean } : p)) };
}

export function deleteProfile(workspace: Workspace, id: string): Workspace {
  return {
    ...workspace,
    profiles: workspace.profiles.filter((p) => p.id !== id),
    lists: Object.fromEntries(Object.entries(workspace.lists).filter(([key]) => key !== id)),
    drafts: workspace.drafts.filter((d) => d.profileId !== id),
  };
}

/** What names a lead in the saved drafts. */
export const leadKey = (lead: Lead) => `${lead.person.fullName}|${lead.company.name}`;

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
