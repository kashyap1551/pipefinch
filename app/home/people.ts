import type { RankedLead, Reason } from "@/lib/ranking/rank";

// Who the home page shows (PF-55): the three faces in the headline, the two chips on the rings and the lead cards. All of them are
// leads of the example list, picked here by code; the page types no name, role or tag of its own. Pure.

/** "Taylor Example" → "TE": the first letters of the first and the last name. */
export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return `${first}${last}`.toUpperCase();
}

/** The reason that decides a lead's level: the first point not met; with every point met, the buyer role. */
const deciding = (item: RankedLead): Reason => item.reasons.find((r) => r.outcome !== "met") ?? item.reasons.find((r) => r.criterion === "role") ?? item.reasons[0];

export function homePeople(ranked: readonly RankedLead[]) {
  const best = (fit: RankedLead["fit"]) => ranked.find((r) => r.fit === fit);
  const present = (item: RankedLead | undefined): item is RankedLead => item !== undefined;
  return {
    faces: ranked.slice(0, 3),
    chips: [best("high"), best("medium")].filter(present),
    cards: [best("high"), best("medium"), best("low")].filter(present).map((item) => ({ item, reason: deciding(item) })),
  };
}
