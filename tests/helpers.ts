import { readFileSync } from "node:fs";
import type { Icp } from "@/lib/icp/types";
import type { Lead } from "@/lib/leads/types";

export function fixture(path: string): unknown {
  return JSON.parse(readFileSync(`fixtures/${path}`, "utf8"));
}

export function exampleIcp(change: Partial<Icp> = {}): Icp {
  return {
    industries: ["industrial automation", "logistics and supply chain"],
    sizeBands: ["51-200", "201-500"],
    hqCountries: ["germany"],
    buyers: [{ role: "sales", levels: ["director", "vp"] }],
    exclusions: { companyDomains: [], industries: [], titleKeywords: [] },
    ...change,
  };
}

export function exampleLead(change: Partial<Lead> = {}): Lead {
  return {
    person: { fullName: "Jane Sample", firstName: "Jane", lastName: "Sample", jobTitle: "Head of Sales", role: "sales", levels: ["director"] },
    company: { name: "Kestrel Sample Robotics", domain: "kestrel.example.com", sizeRange: "201-500", industry: "industrial automation", hqCountry: "germany" },
    source: "demo",
    ...change,
  };
}
