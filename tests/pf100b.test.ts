import { describe, expect, it } from "vitest";
import { namedBuyers } from "@/lib/icp/ownBuyers";
import { namedIndustriesIn } from "@/lib/icp/ownWords";
import { PROFILE_NOTES } from "@/lib/icp/messages";
import { checkProposal, NOT_ENOUGH } from "@/lib/icp/proposal";
import type { Lead } from "@/lib/leads/types";
import { rankLeads } from "@/lib/ranking/rank";
import { namesOtherFunction } from "@/lib/ranking/titleRules";
import { exampleIcp, exampleLead } from "./helpers";

// PF-100b: what a real run of the profile and the ranking got wrong (FrostLog, an invented cold-chain tool). Four faults:
// 1. industries came back empty although the description names restaurants and food distributors;
// 2. "5 to 50 locations" was read as a company size of 1-10 and 11-50 people;
// 3. the second buyer, the head of food safety, was dropped;
// 4. two leads whose job titles name other work (corporate development, administration) were Strong for an operations buyer.
// Every company and person here is invented.

const FROSTLOG =
  "FrostLog is an invented cold-chain monitoring tool. We sell to US restaurant groups with 5 to 50 locations and regional food distributors. The buyer is usually the director of operations or the head of food safety.";
const nothing = { values: [], evidence: NOT_ENOUGH };

/** What the real run gave: no industries, a size read from the locations, and only the first buyer. */
const REAL_RUN = {
  industries: nothing,
  industries_note: "none",
  sizeBands: { values: ["1-10", "11-50"], evidence: "5 to 50 locations" },
  hqCountries: { values: ["united states"], evidence: "US" },
  buyers: { values: [{ role: "operations", levels: ["director"] }], evidence: "director of operations" },
  exclusions: nothing,
  notes: "",
};
const ON = { ownBuyers: true };

/** The pieces of a quote: one exact piece of the description, or several in quotation marks. Each is an exact piece of the description. */
const piecesOf = (evidence: string) => (evidence.includes("“") ? [...evidence.matchAll(/“([^”]*)”/g)].map((m) => m[1]) : [evidence]);
const allInDescription = (evidence: string) => piecesOf(evidence).every((piece) => FROSTLOG.includes(piece));

describe("1. industries the description names, when the model left them empty", () => {
  it("restaurants and food & beverages for the FrostLog description, each quoted from the description", () => {
    const { proposal, unsupported } = checkProposal(REAL_RUN, FROSTLOG, ON);
    expect(proposal.industries.values).toEqual(["restaurants", "food & beverages"]);
    expect(allInDescription(proposal.industries.evidence)).toBe(true);
    expect(proposal.industries.evidence).toContain("restaurant");
    expect(proposal.industries.evidence).toContain("food distributors");
    expect(unsupported).toEqual([]);
  });

  it("reads plain words only: restaurant, restaurants, food distributor(s), food distribution, wholesalers, food and beverage", () => {
    expect(namedIndustriesIn("We sell to a restaurant chain.")?.industries).toEqual(["restaurants"]);
    expect(namedIndustriesIn("Our customers are restaurants and wholesalers.")?.industries).toEqual(["restaurants", "wholesale"]);
    expect(namedIndustriesIn("Our customers run food distribution.")?.industries).toEqual(["food & beverages"]);
    expect(namedIndustriesIn("We serve a food distributor.")?.industries).toEqual(["food & beverages"]);
    expect(namedIndustriesIn("We serve the food and beverage trade.")?.industries).toEqual(["food & beverages"]);
    // A name on the list stands as it is, as before.
    expect(namedIndustriesIn("We sell to hospitality and supermarkets.")?.industries).toEqual(["hospitality", "supermarkets"]);
  });

  it("names nothing it was not told: no synonyms, no part of a longer word, nothing when no industry is named", () => {
    expect(namedIndustriesIn("We sell invented cold-chain software to anyone with a freezer.")).toBeNull();
    expect(namedIndustriesIn("Our restaurantish tone is friendly.")).toBeNull();
    expect(namedIndustriesIn("We sell to cafés.")).toBeNull();
  });

  it("changes nothing when the model named industries: the model's own stand", () => {
    const given = { ...REAL_RUN, industries: { values: ["hospitality"], evidence: "restaurant groups" } };
    expect(checkProposal(given, FROSTLOG, ON).proposal.industries.values).toEqual(["hospitality"]);
  });

  it("is off unless the page's own reading is on (the evals count the model and the checks alone)", () => {
    expect(checkProposal(REAL_RUN, FROSTLOG).proposal.industries).toEqual(nothing);
  });

  it("leaves 'any industry' alone, and never adds an industry the seller never sells to", () => {
    const any = checkProposal({ ...REAL_RUN, industries_note: "any industry", industries: { values: [], evidence: "any industry" } }, "We sell to any industry, restaurants included. Not restaurants, in fact.", ON);
    expect(any.proposal.industries.values).toEqual([]);
    const never = checkProposal(
      { ...REAL_RUN, exclusions: { values: ["restaurants"], evidence: "restaurant" } },
      "We sell to wholesalers. We never sell to a restaurant.",
      ON,
    );
    expect(never.proposal.industries.values).toEqual(["wholesale"]);
  });
});

describe("2. locations are not employees", () => {
  it("leaves the size open and says why when the quote counts locations", () => {
    const { proposal } = checkProposal(REAL_RUN, FROSTLOG);
    expect(proposal.sizeBands).toEqual(nothing);
    expect(proposal.notes).toContain(PROFILE_NOTES.sizeOpen.replace("{words}", "5 to 50 locations"));
  });

  it("does so when the quote is only the numbers and the description goes on with the places", () => {
    const given = { ...REAL_RUN, sizeBands: { values: ["11-50"], evidence: "5 to 50" } };
    expect(checkProposal(given, FROSTLOG).proposal.sizeBands).toEqual(nothing);
  });

  it("does so for stores, outlets, branches and sites as well", () => {
    for (const place of ["stores", "outlets", "branches", "sites", "shops"]) {
      const description = `We sell to chains with 20 ${place} in Germany.`;
      const given = { ...REAL_RUN, sizeBands: { values: ["51-200"], evidence: `20 ${place}` } };
      expect(checkProposal(given, description).proposal.sizeBands, place).toEqual(nothing);
    }
  });

  it("keeps a size that counts people, and a size said in words", () => {
    const people = "We sell to companies with 50 to 200 employees and 5 locations.";
    const kept = checkProposal({ ...REAL_RUN, sizeBands: { values: ["51-200"], evidence: "50 to 200 employees" } }, people);
    expect(kept.proposal.sizeBands).toEqual({ values: ["51-200"], evidence: "50 to 200 employees" });
    const words = checkProposal({ ...REAL_RUN, sizeBands: { values: ["1-10", "11-50"], evidence: "small" } }, "We sell to small restaurants.");
    expect(words.proposal.sizeBands.values).toEqual(["1-10", "11-50"]);
  });

  it("does not say it when nothing was dropped", () => {
    expect(checkProposal({ ...REAL_RUN, sizeBands: nothing }, FROSTLOG).proposal.notes).not.toContain("left open");
  });
});

describe("3. both buyers are kept", () => {
  it("the head of food safety is a buyer of its own: role manufacturing, as People Data Labs files health and safety and quality assurance", () => {
    expect(namedBuyers("the head of food safety")?.buyers).toEqual([{ role: "manufacturing", levels: ["director"] }]);
    expect(namedBuyers("a food safety manager")?.buyers).toEqual([{ role: "manufacturing", levels: ["manager"] }]);
    expect(namedBuyers("the quality assurance directors")?.buyers).toEqual([{ role: "manufacturing", levels: ["director"] }]);
  });

  it("adds the buyer the model left out, after its own, and quotes both from the description", () => {
    const { proposal } = checkProposal(REAL_RUN, FROSTLOG, ON);
    expect(proposal.buyers.values).toEqual([
      { role: "operations", levels: ["director"] },
      { role: "manufacturing", levels: ["director"] },
    ]);
    expect(piecesOf(proposal.buyers.evidence)).toEqual(["director of operations", "head of food safety"]);
    expect(allInDescription(proposal.buyers.evidence)).toBe(true);
  });

  it("does not change a buyer the model gave, and adds no second one for the same role", () => {
    const given = { ...REAL_RUN, buyers: { values: [{ role: "operations", levels: ["director", "manager"] }], evidence: "director of operations" } };
    const { proposal } = checkProposal(given, "The buyer is the director of operations or an operations manager.", ON);
    expect(proposal.buyers).toEqual({ values: [{ role: "operations", levels: ["director", "manager"] }], evidence: "director of operations" });
  });

  it("keeps at most three buyers", () => {
    const description = "We sell to the head of marketing, the head of finance, the head of sales and the head of food safety.";
    const given = { ...REAL_RUN, buyers: { values: [{ role: "marketing", levels: ["director"] }], evidence: "head of marketing" } };
    expect(checkProposal(given, description, ON).proposal.buyers.values).toHaveLength(3);
  });

  it("is off unless the page's own reading is on", () => {
    expect(checkProposal(REAL_RUN, FROSTLOG).proposal.buyers.values).toEqual([{ role: "operations", levels: ["director"] }]);
  });
});

describe("4. a job title that names other work is not the operations buyer", () => {
  const icp = exampleIcp({
    industries: ["restaurants"],
    sizeBands: ["51-200"],
    hqCountries: ["germany"],
    buyers: [{ role: "operations", levels: ["director", "manager"] }],
  });
  const lead = (jobTitle: string | null, levels: Lead["person"]["levels"] = ["director"], role: Lead["person"]["role"] = "operations") =>
    exampleLead({
      person: { fullName: "Jane Sample", firstName: "Jane", lastName: "Sample", jobTitle, role, levels },
      company: { name: "Kestrel Sample Foods", domain: "kestrel.example.com", sizeRange: "51-200", industry: "restaurants", hqCountry: "germany" },
    });
  const ranked = (l: Lead) => rankLeads([l], icp, { now: new Date("2026-12-06T12:00:00Z") }).ranked[0];
  const role = (l: Lead) => ranked(l).reasons.find((r) => r.criterion === "role")!;

  it("the two leads of the real run were Strong; they are not now", () => {
    for (const [title, levels] of [
      ["Senior Vice President of Corporate Development", ["vp"]],
      ["Administrative Director", ["director"]],
    ] as const) {
      const l = lead(title, [...levels]);
      expect(role(l), title).toMatchObject({ outcome: "not met", fieldPath: "person.jobTitle", value: title, inferred: true });
      expect(ranked(l).fit, title).toBe("low");
    }
  });

  it("an operations title stays Strong, also with other words around it", () => {
    for (const title of ["Director of Operations", "Operations Manager", "Chief Operating Officer", "Director, Strategy & Operations", "Director of Sales Operations", "Head of Food Safety", "Regional Director"]) {
      const l = lead(title, title.startsWith("Operations Manager") ? ["manager"] : ["director"]);
      expect(role(l), title).toMatchObject({ outcome: "met", fieldPath: "person.role" });
      expect(ranked(l).fit, title).toBe("high");
    }
  });

  it("a title with no job title, or one that names no function, changes nothing", () => {
    expect(role(lead(null)).outcome).toBe("met");
    expect(role(lead("Director")).outcome).toBe("met");
  });

  it("a title that names another role of the word list is not met either, whatever the record says", () => {
    for (const title of ["Marketing Director", "Director of Finance", "VP Sales", "Head of HR"]) expect(role(lead(title)).outcome, title).toBe("not met");
  });

  it("an owner or a chief is judged by its level where the profile has a buyer without a role", () => {
    const open = exampleIcp({ ...icp, buyers: [{ role: null, levels: ["owner", "cxo"] }] });
    const l = lead("Administrative Director", ["director"], null);
    expect(rankLeads([l], open).ranked[0].reasons.find((r) => r.criterion === "role")!.outcome).not.toBe("met");
  });

  it("names the words: those People Data Labs files under operations, and other functions", () => {
    for (const title of ["Corporate Development", "Business Development Director", "Head of Strategy", "Administrative Assistant", "Investor Relations", "Head of Communications", "Treasury Manager"]) {
      expect(namesOtherFunction(title, ["operations"]), title).toBe(true);
    }
    for (const title of ["Director of Operations", "Strategy and Operations", "COO", "Food Safety Director", null, ""]) {
      expect(namesOtherFunction(title, ["operations"]), String(title)).toBe(false);
    }
    // A word of the role asked is not another function, whichever role is asked.
    expect(namesOtherFunction("Head of Marketing", ["marketing"])).toBe(false);
    expect(namesOtherFunction("Head of Marketing", ["operations"])).toBe(true);
  });
});
