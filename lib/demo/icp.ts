import type { Icp } from "../icp/types";

// The one fixed, invented profile the demo page ranks the invented leads against.
export const DEMO_ICP: Icp = {
  industries: ["computer software", "industrial automation", "logistics and supply chain"],
  sizeBands: ["11-50", "201-500", "501-1000"],
  hqCountries: ["germany", "austria", "switzerland"],
  buyers: [
    { role: "sales", levels: ["director", "vp", "cxo"] },
    { role: "marketing", levels: ["director", "vp", "manager"] },
  ],
  exclusions: { companyDomains: [], industries: [], titleKeywords: ["freelance"] },
};
