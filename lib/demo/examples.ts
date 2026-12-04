import { NOT_ENOUGH, type Proposal, type Quoted } from "../icp/proposal";
import type { Buyer } from "../icp/types";

// INVENTED BUSINESSES. The five test businesses of docs/quality/TEST-BUSINESSES.md, used as the examples on the profile page.
// Each fixed profile is the "core" column of that business's answer key. It is written by hand: no AI made it, and the page says so.

export const EXAMPLE_IDS = ["T1", "T2", "T3", "T4", "T5"] as const;
export type ExampleId = (typeof EXAMPLE_IDS)[number];

export type Example = { id: ExampleId; name: string; description: string; proposal: Proposal };

const from = <T>(evidence: string, ...values: T[]): Quoted<T> => ({ values, evidence });
const unstated = <T>(): Quoted<T> => ({ values: [], evidence: NOT_ENOUGH });
const buyers = (evidence: string, levels: Buyer["levels"], ...roles: Buyer["role"][]) => from<Buyer>(evidence, ...roles.map((role) => ({ role, levels })));

export const EXAMPLES: readonly Example[] = [
  {
    id: "T1",
    name: "Kassenwerk (10 people)",
    description:
      "Kassenwerk is a 10-person team in Berlin. We sell a tablet till app with stock tracking to independent cafés, bakeries and small restaurants in Germany and Austria.",
    proposal: {
      industries: from("independent cafés, bakeries and small restaurants", "restaurants", "food & beverages"),
      sizeBands: from("small restaurants", "1-10", "11-50"),
      hqCountries: from("in Germany and Austria", "germany", "austria"),
      buyers: buyers("independent cafés, bakeries and small restaurants", ["owner"], "operations"),
      exclusions: unstated(),
      notes: "",
    },
  },
  {
    id: "T2",
    name: "Lagerlicht (60 people)",
    description:
      "Lagerlicht has 60 people and retrofits warehouses with motion-sensing LED lighting that cuts energy bills. Our customers are logistics firms and manufacturers with large halls in Germany, Austria and Switzerland.",
    proposal: {
      industries: from("logistics firms and manufacturers", "logistics and supply chain", "warehousing"),
      sizeBands: from("manufacturers with large halls", "201-500", "501-1000"),
      hqCountries: from("in Germany, Austria and Switzerland", "germany", "austria", "switzerland"),
      buyers: buyers("retrofits warehouses with motion-sensing LED lighting that cuts energy bills", ["director", "manager"], "operations"),
      exclusions: unstated(),
      notes: "",
    },
  },
  {
    id: "T3",
    name: "Prüfwerk Analytics (300 people)",
    description:
      "Prüfwerk Analytics (300 people) sells camera-based quality inspection software to automotive suppliers. We win deals with heads of quality and production at plants in Germany, France, Italy and Spain.",
    proposal: {
      industries: from("automotive suppliers", "automotive"),
      sizeBands: from("plants", "501-1000", "1001-5000"),
      hqCountries: from("in Germany, France, Italy and Spain", "germany", "france", "italy", "spain"),
      buyers: buyers("heads of quality and production", ["director", "vp"], "operations", "engineering"),
      exclusions: unstated(),
      notes: "",
    },
  },
  {
    id: "T4",
    name: "Nordlohn (1,200 people)",
    description:
      "Nordlohn employs 1,200 people and runs payroll and HR administration for mid-sized companies of any industry. We sell to HR directors and finance heads in Germany, Sweden, Norway, Denmark and Finland, but never to staffing agencies or other HR firms.",
    proposal: {
      industries: { values: [], evidence: "companies of any industry" },
      industriesNote: "any industry",
      sizeBands: from("mid-sized companies", "51-200", "201-500", "501-1000"),
      hqCountries: from("in Germany, Sweden, Norway, Denmark and Finland", "germany", "sweden", "norway", "denmark", "finland"),
      buyers: buyers("HR directors and finance heads", ["director", "vp"], "human_resources", "finance"),
      exclusions: from("never to staffing agencies or other HR firms", "staffing and recruiting", "human resources", "outsourcing/offshoring"),
      notes: "",
    },
  },
  {
    id: "T5",
    name: "Atlas Freight Systems (5,000 people)",
    description:
      "Atlas Freight Systems is a 5,000-person company selling fleet telematics and route optimisation to large road-freight carriers and logistics groups. Our buyers are VPs of fleet operations and CIOs in Germany, the UK, the Netherlands, Poland and France.",
    proposal: {
      industries: from("road-freight carriers and logistics groups", "transportation/trucking/railroad", "logistics and supply chain"),
      sizeBands: from("large road-freight carriers and logistics groups", "1001-5000", "5001-10000", "10001+"),
      hqCountries: from("in Germany, the UK, the Netherlands, Poland and France", "germany", "united kingdom", "netherlands", "poland", "france"),
      buyers: buyers("VPs of fleet operations and CIOs", ["vp", "cxo"], "operations", "engineering"),
      exclusions: unstated(),
      notes: "",
    },
  },
];
