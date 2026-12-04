import { describe, expect, it } from "vitest";
import { EXAMPLE_IDS, EXAMPLES } from "@/lib/demo/examples";
import { formToIcp, proposalToForm } from "@/lib/icp/form";
import { checkProposal, DESCRIPTION_MAX, DESCRIPTION_MIN, NO_VALUE, type Proposal } from "@/lib/icp/proposal";
import { TEST_BUSINESSES } from "@/lib/eval/businesses";

// The five demo examples of the screens, one market each. They are demo data: the eval's test businesses are another list
// (lib/eval/businesses.ts, checked against their document in tests/examples.test.ts).

const MARKETS: Record<(typeof EXAMPLE_IDS)[number], string[]> = {
  US: ["united states"],
  UK: ["united kingdom", "ireland"],
  IN: ["india"],
  SE: ["sweden", "norway"],
  DE: ["germany", "austria"],
};

/** A fixed profile in the shape a model answers in, so the same checks can be run over it. */
const asAnswer = (p: Proposal) => ({ ...p, industries_note: p.industriesNote ?? NO_VALUE });

describe("the demo examples", () => {
  it("are five markets, the United States first", () => {
    expect([...EXAMPLE_IDS]).toEqual(["US", "UK", "IN", "SE", "DE"]);
    expect(EXAMPLES.map((e) => e.id)).toEqual([...EXAMPLE_IDS]);
  });

  it.each(EXAMPLES)("$id: a short description and a complete profile for its market", (example) => {
    expect(example.description.length).toBeGreaterThanOrEqual(DESCRIPTION_MIN);
    expect(example.description.length).toBeLessThanOrEqual(Math.min(DESCRIPTION_MAX, 400));
    const read = formToIcp(proposalToForm(example.proposal));
    expect(read.ok && read.icp.hqCountries).toEqual(MARKETS[example.id]);
  });

  it.each(EXAMPLES)("$id: every quote of the fixed profile is in its description", (example) => {
    expect(checkProposal(asAnswer(example.proposal), example.description)).toEqual({ proposal: example.proposal, unsupported: [] });
  });

  it("share no description and no name with the eval's test businesses", () => {
    for (const business of TEST_BUSINESSES) {
      expect(EXAMPLES.map((e) => e.description)).not.toContain(business.description);
      expect(EXAMPLES.map((e) => e.name)).not.toContain(business.name);
    }
  });
});
