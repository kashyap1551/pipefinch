import type { Proposal } from "../icp/proposal";
import { buyers, from, unstated } from "../icp/quoted";

// INVENTED BUSINESSES. The five examples of the screens, one market each; the United States comes first. Each fixed profile is
// written by hand: no AI made it, and the page says so. The eval's test businesses are another list (lib/eval/businesses.ts).

export const EXAMPLE_IDS = ["US", "UK", "IN", "SE", "DE"] as const;
export type ExampleId = (typeof EXAMPLE_IDS)[number];

export type Example = { id: ExampleId; name: string; description: string; proposal: Proposal };

export const EXAMPLES: readonly Example[] = [
  {
    id: "US",
    name: "Sample Dispatch (United States)",
    description:
      "Sample Dispatch is a 40-person company in Chicago. We sell route-planning software to mid-sized trucking and logistics companies in the United States. Our buyers are operations directors and vice presidents of operations.",
    proposal: {
      industries: from("trucking and logistics companies", "transportation/trucking/railroad", "logistics and supply chain"),
      sizeBands: from("mid-sized trucking and logistics companies", "201-500", "501-1000"),
      hqCountries: from("in the United States", "united states"),
      buyers: buyers("operations directors and vice presidents of operations", ["director", "vp"], "operations"),
      exclusions: unstated(),
      notes: "",
    },
  },
  {
    id: "UK",
    name: "Example Chill (United Kingdom)",
    description:
      "Example Chill is a 60-person company in Leeds. We sell cold-room temperature monitoring to food producers and drink makers with 50 to 500 staff in the United Kingdom and Ireland. Our buyers are operations directors and operations managers.",
    proposal: {
      industries: from("food producers and drink makers", "food production", "food & beverages"),
      sizeBands: from("with 50 to 500 staff", "51-200", "201-500"),
      hqCountries: from("in the United Kingdom and Ireland", "united kingdom", "ireland"),
      buyers: buyers("operations directors and operations managers", ["director", "manager"], "operations"),
      exclusions: unstated(),
      notes: "",
    },
  },
  {
    id: "IN",
    name: "Demo Ledger (India)",
    description:
      "Demo Ledger is a 120-person company in Bengaluru. We sell payment reconciliation software to fintech firms and lenders with a few hundred to a few thousand employees in India. We sell to finance directors and CFOs.",
    proposal: {
      industries: from("fintech firms and lenders", "financial services", "banking"),
      sizeBands: from("a few hundred to a few thousand employees", "201-500", "501-1000", "1001-5000"),
      hqCountries: from("in India", "india"),
      buyers: buyers("finance directors and CFOs", ["director", "cxo"], "finance"),
      exclusions: unstated(),
      notes: "",
    },
  },
  {
    id: "SE",
    name: "Exempel Mätning (Sweden)",
    description:
      "Exempel Mätning is a 25-person company in Gothenburg. We sell energy metering software to utilities and renewable energy companies with 50 to 1,000 people in Sweden and Norway. Our buyers are engineering directors and operations directors.",
    proposal: {
      industries: from("utilities and renewable energy companies", "utilities", "renewables & environment"),
      sizeBands: from("with 50 to 1,000 people", "51-200", "201-500", "501-1000"),
      hqCountries: from("in Sweden and Norway", "sweden", "norway"),
      buyers: buyers("engineering directors and operations directors", ["director"], "engineering", "operations"),
      exclusions: unstated(),
      notes: "",
    },
  },
  {
    id: "DE",
    name: "Muster Sensorik (Germany)",
    description:
      "Muster Sensorik is an 80-person company in Stuttgart. We sell vibration sensors that warn of breakdowns early to machinery and industrial automation companies with 200 to 5,000 employees in Germany and Austria. Our buyers are heads of operations and engineering.",
    proposal: {
      industries: from("machinery and industrial automation companies", "machinery", "industrial automation"),
      sizeBands: from("with 200 to 5,000 employees", "201-500", "501-1000", "1001-5000"),
      hqCountries: from("in Germany and Austria", "germany", "austria"),
      buyers: buyers("heads of operations and engineering", ["director"], "operations", "engineering"),
      exclusions: unstated(),
      notes: "",
    },
  },
];
