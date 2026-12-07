import { UI } from "../wording";
import type { OpenList } from "../session";
import type { SavedList, SavedProfile } from "@/lib/workspace/store";

/** A saved profile and its latest list, as the leads page shows it. Used by "Saved lists" and by the offer after a reload. */
export function savedOpenList(profile: SavedProfile, list: SavedList | undefined): OpenList {
  return {
    key: `saved-${profile.id}-${list?.savedAt ?? ""}`,
    from: "saved",
    ranked: list?.ranked ?? [],
    excluded: list?.excluded ?? [],
    icp: profile.icp,
    description: profile.description,
    listName: UI.savedListName,
    excludedName: UI.excludedByYours,
    profileHeading: `${UI.openedHeading}: ${profile.name}`,
    notes: [UI.openedNote, ...(list?.source === "demo" ? [UI.savedDemo] : []), ...(list && list.total > list.ranked.length ? [UI.savedListCut] : [])],
    slot: { id: profile.id, name: profile.name },
    live: list?.source === "live",
  };
}
