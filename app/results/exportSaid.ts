import type { ExportTarget } from "@/lib/csv/export";
import { fill } from "../fill";
import { UI } from "../wording";

// PF-86: what the Leads page says after a download (the browser saves the file without a word of its own, most of all on a phone).

/** The name the file is saved under. */
export const exportFileName = (to: ExportTarget): string => `pipefinch-${to}.csv`;

/** "Downloaded pipefinch-hubspot.csv. Leads in it: 8." */
export const exportSaid = (to: ExportTarget, count: number): string => fill(UI.exported, { file: exportFileName(to), count });
