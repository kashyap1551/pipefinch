import { describe, expect, it } from "vitest";
import { leadHeadline, leadNumbers, searchSaid } from "@/app/results/numbers";
import { EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { EXAMPLES } from "@/lib/demo/examples";
import { formToIcp, proposalToForm } from "@/lib/icp/form";
import { rankLeads, type RankedLead } from "@/lib/ranking/rank";
import { addToBoard, boardCounts, boardRows } from "@/lib/workspace/board";
import { emptyWorkspace, leadKey, saveRanking } from "@/lib/workspace/store";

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

// PF-97: the sidebar said "Outreach 5" while the Leads page said "0 on the outreach board". Both counted right: the sidebar counts every
// lead on the board (the rows of the Outreach page), the card counts the open list's leads. They differ when the board holds leads of
// another saved list, and the card now says how many there are in all.
describe("the board count of the sidebar and the card of the Leads page agree (PF-97)", () => {
  const now = new Date("2026-12-16T08:00:00Z");
  const listOf = (index: number) => {
    const example = EXAMPLES[index];
    const icp = formToIcp(proposalToForm(example.proposal));
    if (!icp.ok) throw new Error("the example should be complete");
    return { icp: icp.icp, description: example.description, ...rankLeads(EXAMPLE_LEADS[example.id], icp.icp) };
  };
  const first = listOf(0);
  const second = listOf(1);
  const saved = (list: ReturnType<typeof listOf>) => saveRanking(emptyWorkspace(), { ...list, source: "demo" }, now);

  // a saved first list with five leads on the board
  const board = addToBoard(saved(first), first.ranked.slice(0, 5).map((r) => r.lead));

  it("has five leads on the board in all, as the sidebar says", () => {
    expect(boardCounts(board, first.ranked.map((r) => r.lead))).toMatchObject({ total: 5, inList: 5 });
  });

  it("shows five on the card too, with the plain label, for the list that holds them", () => {
    const { keys, total } = boardCounts(board, first.ranked.map((r) => r.lead));
    expect(leadNumbers(first.ranked, keys, total)[3]).toEqual({ icon: "outreach", value: 5, label: "On the outreach board" });
  });

  it("shows none on the card for another list, and says that the board holds five in all", () => {
    const counts = boardCounts(board, second.ranked.map((r) => r.lead));
    expect(counts.total).toBe(5); // the sidebar
    expect(counts.inList).toBe(0);
    const card = leadNumbers(second.ranked, counts.keys, counts.total)[3];
    expect(card.value).toBe(0);
    expect(card.label).toBe("On the outreach board (5 in all lists)");
  });

  it("is the number of rows of the Outreach page", () => {
    expect(boardCounts(board, []).total).toBe(boardRows(board).length);
  });

  it("is none, with no workspace yet", () => {
    expect(boardCounts(undefined, first.ranked.map((r) => r.lead))).toMatchObject({ total: 0, inList: 0 });
  });
});
