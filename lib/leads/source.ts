import type { Switches } from "../config/switches";
import { EXAMPLE_LEADS } from "../demo/exampleLeads";
import type { ExampleId } from "../demo/examples";
import { DEMO_LEADS } from "../demo/leads";
import type { Lead } from "./types";

// The one place that decides where leads come from. With data switched off, a live search is never even called.

export type LeadList = { mode: "demo" | "live"; leads: Lead[] };

/** `demoSet` names the example whose invented leads to show instead of the general ones. It never replaces a live search. */
export async function loadLeads(switches: Switches, liveSearch?: () => Promise<Lead[]>, demoSet?: ExampleId): Promise<LeadList> {
  if (!switches.dataEnabled || !liveSearch) return { mode: "demo", leads: demoSet ? EXAMPLE_LEADS[demoSet] : DEMO_LEADS };
  return { mode: "live", leads: await liveSearch() };
}
