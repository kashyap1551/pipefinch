import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TEST_BUSINESSES as EXAMPLES } from "@/lib/eval/businesses";
import { formToIcp, proposalToForm, type ProfileForm } from "@/lib/icp/form";
import { checkProposal, NO_VALUE, type Proposal } from "@/lib/icp/proposal";
import { icpSchema, type Icp } from "@/lib/icp/types";

const doc = readFileSync("docs/quality/TEST-BUSINESSES.md", "utf8");
const noExclusions = { companyDomains: [], industries: [], titleKeywords: [] };

// The "core" column of docs/quality/TEST-BUSINESSES.md, written out by hand.
const CORE: Record<string, Icp> = {
  T1: {
    industries: ["restaurants", "food & beverages"],
    sizeBands: ["1-10", "11-50"],
    hqCountries: ["germany", "austria"],
    buyers: [{ role: "operations", levels: ["owner"] }],
    exclusions: noExclusions,
  },
  T2: {
    industries: ["logistics and supply chain", "warehousing"],
    sizeBands: ["201-500", "501-1000"],
    hqCountries: ["germany", "austria", "switzerland"],
    buyers: [{ role: "operations", levels: ["director", "manager"] }],
    exclusions: noExclusions,
  },
  T3: {
    industries: ["automotive"],
    sizeBands: ["501-1000", "1001-5000"],
    hqCountries: ["germany", "france", "italy", "spain"],
    buyers: [
      { role: "operations", levels: ["director", "vp"] },
      { role: "engineering", levels: ["director", "vp"] },
    ],
    exclusions: noExclusions,
  },
  T4: {
    industries: [],
    industriesNote: "any industry",
    sizeBands: ["51-200", "201-500", "501-1000"],
    hqCountries: ["germany", "sweden", "norway", "denmark", "finland"],
    buyers: [
      { role: "human_resources", levels: ["director", "vp"] },
      { role: "finance", levels: ["director", "vp"] },
    ],
    exclusions: { companyDomains: [], industries: ["staffing and recruiting", "human resources", "outsourcing/offshoring"], titleKeywords: [] },
  },
  T5: {
    industries: ["transportation/trucking/railroad", "logistics and supply chain"],
    sizeBands: ["1001-5000", "5001-10000", "10001+"],
    hqCountries: ["germany", "united kingdom", "netherlands", "poland", "france"],
    buyers: [
      { role: "operations", levels: ["vp", "cxo"] },
      { role: "engineering", levels: ["vp", "cxo"] },
    ],
    exclusions: noExclusions,
  },
};

/** An example's fixed profile in the shape a model answers in, so the same checks can be run over it. */
const asAnswer = (p: Proposal) => ({ ...p, industries_note: p.industriesNote ?? NO_VALUE });

describe("the five test businesses of the eval", () => {
  it("are T1 to T5", () => {
    expect(EXAMPLES.map((e) => e.id)).toEqual(["T1", "T2", "T3", "T4", "T5"]);
  });

  it.each(EXAMPLES)("$id: the description is the exact input of the document", (example) => {
    expect(doc).toContain(`**Input:** "${example.description}"`);
    expect(doc).toContain(`## ${example.id} — ${example.name}`);
  });

  it.each(EXAMPLES)("$id: the fixed profile is the core of the answer key", (example) => {
    const read = formToIcp(proposalToForm(example.proposal));
    expect(read).toEqual({ ok: true, icp: CORE[example.id] });
    expect(icpSchema.parse(CORE[example.id])).toEqual(CORE[example.id]);
  });

  it.each(EXAMPLES)("$id: every quote of the fixed profile is in its description", (example) => {
    expect(checkProposal(asAnswer(example.proposal), example.description)).toEqual({ proposal: example.proposal, unsupported: [] });
  });
});

describe("from the form to a confirmed profile", () => {
  const form = (change: Partial<ProfileForm> = {}): ProfileForm => ({
    industries: ["automotive"],
    anyIndustry: false,
    sizeBands: ["51-200"],
    hqCountries: ["germany"],
    buyers: [{ role: "sales", levels: [] }],
    excludedIndustries: [],
    ...change,
  });

  it("names every field that is still empty", () => {
    expect(formToIcp(form({ industries: [], sizeBands: [], hqCountries: [], buyers: [] }))).toEqual({ ok: false, missing: ["industries", "sizeBands", "hqCountries", "buyers"] });
  });

  it("needs no industry when any will do, and sends none", () => {
    const read = formToIcp(form({ anyIndustry: true }));
    expect(read.ok && [read.icp.industries, read.icp.industriesNote]).toEqual([[], "any industry"]);
  });

  it("keeps the excluded industries", () => {
    const read = formToIcp(form({ excludedIndustries: ["banking"] }));
    expect(read.ok && read.icp.exclusions.industries).toEqual(["banking"]);
  });
});
