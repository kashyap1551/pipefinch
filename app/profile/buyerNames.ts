import { capital, departmentName } from "@/lib/icp/pickers";
import type { Buyer } from "@/lib/icp/types";
import type { JobLevel } from "@/lib/leads/vocab";
import { LEVEL_NAMES, UI } from "../wording";

// A buyer's codes written for people. The profile form and the profile on the Leads page both use these, so they cannot drift
// (PF-50). Pure; safe to load in the browser.

export const buyerName = (role: Buyer["role"]) => (role === null ? capital(UI.openBuyer) : departmentName(role));

export const levelName = (level: JobLevel) => LEVEL_NAMES[level];

/** One buyer in a line, such as "Operations: Director, VP". */
export const buyerLine = ({ role, levels }: Buyer) => `${buyerName(role)}: ${levels.map(levelName).join(", ") || UI.profileBuyersAny}`;
