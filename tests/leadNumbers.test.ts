import { describe, expect, it } from "vitest";
import { leadHeadline, leadNumbers, searchSaid } from "@/app/results/numbers";
import { EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { EXAMPLES } from "@/lib/demo/examples";
import { formToIcp, proposalToForm } from "@/lib/icp/form";
import { rankLeads, type RankedLead } from "@/lib/ranking/rank";
import { leadKey } from "@/lib/workspace/store";

// PF-50 C.4: the Leads page leads with an answer made from the list itself. Every person here is invented.

const read = formToIcp(proposalToForm(EXAMPLES[0].proposal));
if (!read.ok) throw new Error("the example should be complete");
const { ranked } = rankLeads(EXAMPLE_LEADS[EXAMPLES[0].id], read.icp);
const of = (fit: RankedLead["fit"]) => ranked.filter((r) => r.fit === fit);

describe("the headline of a list", () => {
  it("counts the leads with a high fit, as the strong ones", () => {
    expect(of("high")).toHaveLength(2);
    expect(leadHeadline(ranked)).toBe("2 strong leads for this profile");
  });

  it("says one and none in their own words", () => {
    expect(leadHeadline([...of("high").slice(0, 1), ...of("low")])).toBe("1 strong lead for this profile");
    expect(leadHeadline(of("low"))).toBe("No strong leads for this profile");
    expect(leadHeadline([])).toBe("No strong leads for this profile");
  });
});

describe("the number cards of a list", () => {
  const values = (list: readonly RankedLead[], onBoard: ReadonlySet<string>) => leadNumbers(list, onBoard).map(({ value, label }) => [value, label]);

  it("are four numbers the app already has, strong fits first", () => {
    expect(values(ranked, new Set())).toEqual([
      [2, "Strong fits"],
      [3, "Medium fits"],
      [8, "Leads in this list"],
      [0, "On the outreach board"],
    ]);
  });

  it("count on the board only the leads of this list", () => {
    const onBoard = new Set([leadKey(ranked[0].lead), leadKey(ranked[1].lead), "Nobody Else|Nowhere"]);
    expect(values(ranked, onBoard)[3]).toEqual([2, "On the outreach board"]);
  });

  it("name one as one", () => {
    expect(values([...of("high").slice(0, 1), ...of("medium").slice(0, 1)], new Set()).map(([, label]) => label)).toEqual(["Strong fit", "Medium fit", "Leads in this list", "On the outreach board"]);
    expect(values(of("high").slice(0, 1), new Set())[2]).toEqual([1, "Lead in this list"]);
  });
});

describe("what a screen reader is told when a search ends (PF-56)", () => {
  it("says that it finished and how many leads there are", () => {
    expect(searchSaid(20)).toBe("Search finished: 20 leads.");
    expect(searchSaid(1)).toBe("Search finished: 1 lead.");
    expect(searchSaid(0)).toBe("Search finished: 0 leads.");
  });
});
