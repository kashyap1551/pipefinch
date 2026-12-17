import type { ExportTarget } from "@/lib/csv/export";
import { fill } from "../fill";
import { UI } from "../wording";

// PF-86: what the Leads page says after a download (the browser saves the file without a word of its own, most of all on a phone).

/** The name the file is saved under. */
export const exportFileName = (to: ExportTarget): string => `pipefinch-${to}.csv`;

/**
 * "Downloaded pipefinch-hubspot.csv. Leads in it: 8." PF-87: with leads that have no email address, a second sentence says how many,
 * and what that means in the CRM (HubSpot: imported, but a second import makes duplicates, PF-96; Pipedrive: an email or phone is recommended).
 */
export function exportSaid(to: ExportTarget, count: number, noEmail = 0): string {
  const first = fill(UI.exported, { file: exportFileName(to), count });
  if (noEmail <= 0) return first;
  return `${first} ${fill(to === "hubspot" ? UI.exportNoEmailHubspot : UI.exportNoEmailPipedrive, { count: noEmail })}`;
}
