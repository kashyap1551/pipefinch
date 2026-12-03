import type { Switches } from "../config/switches";
import { DEMO_LEADS } from "../demo/leads";
import type { Lead } from "./types";

// The one place that decides where leads come from. With data switched off, a live search is never even called.

export type LeadList = { mode: "demo" | "live"; leads: Lead[] };

export async function loadLeads(switches: Switches, liveSearch?: () => Promise<Lead[]>): Promise<LeadList> {
  if (!switches.dataEnabled || !liveSearch) return { mode: "demo", leads: DEMO_LEADS };
  return { mode: "live", leads: await liveSearch() };
}
