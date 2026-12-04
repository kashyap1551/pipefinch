import { describe, expect, it } from "vitest";
import { checkProposal, NOT_ENOUGH } from "@/lib/icp/proposal";
import { MAX_INDUSTRIES } from "@/lib/icp/types";
import { INDUSTRIES } from "@/lib/leads/vocab";

// Code adds the industries the customer's own words name (PF-6b): a name on our list that stands word for word in the AI's own
// industries quote, a plain plural "s" allowed. No synonyms.

const nothing = { values: [], evidence: NOT_ENOUGH };

type Said = { values?: string[]; quote: string; note?: string; exclusions?: { values: string[]; evidence: string } };

/** The checked industries of an invented answer to `description`. */
function industriesOf(description: string, { values = [], quote, note = "none", exclusions = nothing }: Said) {
  return checkProposal(
    { industries: { values, evidence: quote }, industries_note: note, sizeBands: nothing, hqCountries: nothing, buyers: nothing, exclusions, notes: "" },
    description,
  );
}

const TILLS = "We sell an invented till app to independent cafés, bakeries and small restaurants in Germany.";
const CUSTOMERS = "independent cafés, bakeries and small restaurants";

describe("an industry the customer's own words name", () => {
  it("is added after the AI's own, with the quote unchanged", () => {
    const { proposal, unsupported } = industriesOf(TILLS, { values: ["hospitality"], quote: CUSTOMERS });
    expect(proposal.industries).toEqual({ values: ["hospitality", "restaurants"], evidence: CUSTOMERS });
    expect(unsupported).toEqual([]);
  });

  it("is not added a second time", () => {
    expect(industriesOf(TILLS, { values: ["Restaurants", "hospitality"], quote: CUSTOMERS }).proposal.industries.values).toEqual(["restaurants", "hospitality"]);
  });

  it("is found whatever the capitals and white space", () => {
    const description = "Our invented buyers are Logistics  and Supply\nChain firms.";
    expect(industriesOf(description, { quote: "logistics and supply chain firms" }).proposal.industries.values).toEqual(["logistics and supply chain"]);
  });

  it("may carry a plain plural s", () => {
    const description = "We sell invented booking software to private dental and medical practices.";
    expect(industriesOf(description, { values: ["hospital & health care"], quote: "dental and medical practices" }).proposal.industries.values).toEqual(["hospital & health care", "medical practice"]);
  });

  it("is taken from the quote even when the AI named nothing we could place", () => {
    const { proposal } = industriesOf(TILLS, { values: ["cafés"], quote: CUSTOMERS });
    expect(proposal.industries).toEqual({ values: ["restaurants"], evidence: CUSTOMERS });
    expect(proposal.notes).toContain('industry "cafés"');
  });

  it("is taken from each piece of a quote with several pieces, never across two of them", () => {
    const description = "We sell invented labels to makers of wine and spirits for farming and dairy.";
    expect(industriesOf(description, { quote: '"farming" and "dairy"' }).proposal.industries.values).toEqual(["farming", "dairy"]);
    const apart = "We sell invented labels: wine for some, spirits for others.";
    expect(industriesOf(apart, { quote: '"wine" and "spirits"' }).proposal.industries.values).toEqual([]);
  });

  it("comes in the order of the quote", () => {
    const description = "We sell invented meters to utilities, farming and banking.";
    expect(industriesOf(description, { quote: "utilities, farming and banking" }).proposal.industries.values).toEqual(["utilities", "farming", "banking"]);
  });

  it("stops at five, the AI's own first", () => {
    const description = "We sell invented meters to utilities, farming, banking, insurance, retail and dairy.";
    const { values } = industriesOf(description, { values: ["warehousing", "automotive"], quote: "utilities, farming, banking, insurance, retail and dairy" }).proposal.industries;
    expect(values).toHaveLength(MAX_INDUSTRIES);
    expect(values).toEqual(["warehousing", "automotive", "utilities", "farming", "banking"]);
  });

  it.each([
    ["part of a longer word", "invented tools for retailers and the nonbanking world"],
    ["part of a hyphenated word", "invented tools for non-banking and retail-like firms"],
    ["another form of the word", "invented tools for a restaurant, a farm and a bank"],
    ["a synonym", "invented tools for eateries, lenders and software houses"],
    ["a plural other than a plain s", "invented tools for dairyes and automotivees"],
  ])("is not added for %s", (_, description) => {
    expect(industriesOf(description, { quote: description }).proposal.industries).toEqual(nothing);
  });

  it("is the longer name alone where a shorter one stands inside it", () => {
    const description = "We sell invented desks to investment banking and commercial real estate firms.";
    expect(industriesOf(description, { quote: "investment banking and commercial real estate firms" }).proposal.industries.values).toEqual(["investment banking", "commercial real estate"]);
  });

  it("finds every name on our list, written as the list writes it", () => {
    for (const industry of INDUSTRIES) {
      const description = `Our invented buyers work in ${industry} today.`;
      expect(industriesOf(description, { quote: description }).proposal.industries.values, industry).toEqual([industry]);
    }
  });
});

describe("nothing is added", () => {
  it("from words outside the industries quote", () => {
    expect(industriesOf(TILLS, { values: ["hospitality"], quote: "independent cafés" }).proposal.industries.values).toEqual(["hospitality"]);
  });

  it("from the exclusions quote", () => {
    const description = "We sell invented software to bakeries, never to restaurants.";
    const { proposal } = industriesOf(description, { values: ["food & beverages"], quote: "to bakeries", exclusions: { values: [], evidence: "never to restaurants" } });
    expect(proposal.industries.values).toEqual(["food & beverages"]);
  });

  it("that the AI says never to sell to, even when the industries quote names it", () => {
    const description = "We sell invented payroll to banking and insurance firms, but never to insurance firms in Austria.";
    const { proposal } = industriesOf(description, {
      values: ["banking"],
      quote: "banking and insurance firms",
      exclusions: { values: ["insurance"], evidence: "never to insurance firms" },
    });
    expect(proposal.industries.values).toEqual(["banking"]);
    expect(proposal.exclusions.values).toEqual(["insurance"]);
  });

  it('when the answer says "any industry"', () => {
    const description = "We sell invented payroll to companies of any industry, retail included.";
    const { proposal } = industriesOf(description, { quote: "companies of any industry, retail included", note: "any industry" });
    expect(proposal.industries.values).toEqual([]);
    expect(proposal.industriesNote).toBe("any industry");
  });

  it("when the quote is not in the description", () => {
    const refused = industriesOf(TILLS, { values: ["hospitality"], quote: "small retail restaurants" });
    expect(refused.proposal.industries).toEqual(nothing);
    expect(refused.unsupported).toEqual(["industries"]);
    // Without a value of its own there was nothing to refuse, and a made-up quote still adds nothing.
    const empty = industriesOf(TILLS, { quote: "small retail restaurants" });
    expect(empty.proposal.industries).toEqual(nothing);
    expect(empty.unsupported).toEqual([]);
  });

  it("without a quote", () => {
    expect(industriesOf("Our invented buyers: not enough information services here.", { quote: NOT_ENOUGH }).proposal.industries).toEqual(nothing);
  });
});
