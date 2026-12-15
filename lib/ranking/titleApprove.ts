import { z } from "zod";
import { JOB_LEVELS, JOB_ROLES } from "../leads/vocab";
import { listReading, titleKey, type ApprovedTitle } from "./titleRules";

// PF-84: the owner's approved readings. Pure: scripts/titles-approve.ts reads and writes the files. What it adds is checked again
// here, whatever the downloaded file says: the owner may have edited it by hand.

const entrySchema = z.object({
  title: z.string().trim().min(1).max(200),
  role: z.union([z.enum(JOB_ROLES), z.null()]),
  level: z.union([z.enum(JOB_LEVELS), z.null()]),
  approved: z.boolean(),
});

export type Skipped = { title: string; why: "not approved" | "already approved" | "word list reads it" | "says nothing" | "not valid" };
export type Approval = { next: ApprovedTitle[]; added: ApprovedTitle[]; skipped: Skipped[]; error?: string };

/** `fileText`: the downloaded list. `current`: what approvedTitles.json holds. Only entries with `"approved": true` are added. */
export function approveTitles(fileText: string, current: readonly ApprovedTitle[]): Approval {
  let raw: unknown;
  try {
    raw = JSON.parse(fileText);
  } catch {
    return { next: [...current], added: [], skipped: [], error: "The file is not a list that can be read." };
  }
  if (!Array.isArray(raw)) return { next: [...current], added: [], skipped: [], error: "The file is not a list that can be read." };

  const taken = new Set(current.map((entry) => titleKey(entry.title)));
  const added: ApprovedTitle[] = [];
  const skipped: Skipped[] = [];
  for (const item of raw) {
    const read = entrySchema.safeParse(item);
    if (!read.success) {
      skipped.push({ title: typeof (item as { title?: unknown })?.title === "string" ? (item as { title: string }).title : "?", why: "not valid" });
      continue;
    }
    const { title, role, level, approved } = read.data;
    if (!approved) skipped.push({ title, why: "not approved" });
    else if (!role && !level) skipped.push({ title, why: "says nothing" });
    else if (taken.has(titleKey(title))) skipped.push({ title, why: "already approved" });
    else {
      // The word list comes first; an approved title is kept only for a part the list reads nothing for.
      const list = listReading(title, []);
      const entry: ApprovedTitle = { title, role: list.roleRead ? null : role, level: list.levelRead ? null : level };
      if (!entry.role && !entry.level) skipped.push({ title, why: "word list reads it" });
      else {
        taken.add(titleKey(title));
        added.push(entry);
      }
    }
  }
  return { next: [...current, ...added], added, skipped };
}
