import type { ExportRow } from "../csv/export";
import type { LeadEmail } from "../leads/types";
import type { RankedLead } from "../ranking/rank";

// The picked leads of a ranked list, as rows of a download. Safe to load in the browser.

/** Names one lead of one list: the position keeps two identical records apart. */
export const leadId = ({ lead }: RankedLead, index: number) => `${index}|${lead.person.fullName}|${lead.company.name}`;

export function exportRows(ranked: readonly RankedLead[], picked: ReadonlySet<string>, found: Readonly<Record<string, LeadEmail>>): ExportRow[] {
  return ranked.flatMap((item, index) => {
    const id = leadId(item, index);
    if (!picked.has(id)) return [];
    const email = found[id];
    return [{ lead: email ? { ...item.lead, email } : item.lead, fit: item.fit, reasons: item.reasons, ...(item.notes ? { notes: item.notes } : {}) }];
  });
}

/** How many of the rows have no email address (PF-87): HubSpot's page says a contact needs one, Pipedrive's suggests one. */
export const withoutEmail = (rows: readonly ExportRow[]): number => rows.filter(({ lead }) => !lead.email?.address).length;
