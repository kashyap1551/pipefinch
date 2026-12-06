import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { barsOf, part2Lead, renderBars, renderScore, scoreRankingSet, sizeBandOf } from "@/lib/eval/rankingSet";
import { leadSchema } from "@/lib/leads/types";
import file from "../fixtures/ranking/ranking-set.json";

describe("the ranking set", () => {
  it("holds 40 example leads and 16 invented leads", () => {
    const scored = scoreRankingSet();
    expect(scored.part1).toHaveLength(40);
    expect(scored.part2).toHaveLength(16);
    expect(scored.part2.map((r) => r.where)).toEqual(Array.from({ length: 16 }, (_, i) => `UK ${i + 1}`));
  });

  it("builds valid leads on reserved example domains, with a job title only", () => {
    for (const row of file.part2.leads) {
      const lead = part2Lead(row as Parameters<typeof part2Lead>[0]);
      expect(leadSchema.safeParse(lead).success, row.name).toBe(true);
      expect(lead.company.domain).toMatch(/\.example\.com$/);
      expect(lead.person.role).toBeNull();
      expect(lead.person.levels).toEqual([]);
    }
  });

  it("reads head counts as PDL's size bands", () => {
    expect([sizeBandOf(null), sizeBandOf(51), sizeBandOf(120), sizeBandOf(200), sizeBandOf(201), sizeBandOf(250), sizeBandOf(500), sizeBandOf(10001), sizeBandOf(50000)]).toEqual([
      null, "51-200", "51-200", "51-200", "201-500", "201-500", "201-500", "10001+", "10001+",
    ]);
  });

  it("passes all four bars after the changes of PF-35", () => {
    const scored = scoreRankingSet();
    expect(barsOf(scored).map((bar) => [bar.id, bar.pass, bar.pass ? "" : bar.detail])).toEqual([[1, true, ""], [2, true, ""], [3, true, ""], [4, true, ""]]);
  });

  it("puts every Part 2 row in its expected band, and row 16 first among the Highs", () => {
    const wrong = scoreRankingSet().part2.filter((r) => r.got !== r.expected || !r.firstOk);
    expect(wrong.map((r) => `${r.where} ${r.name}: ${r.got}`)).toEqual([]);
  });

  it("keeps all 40 example leads in the band they had", () => {
    const moved = scoreRankingSet().part1.filter((r) => r.got !== r.expected);
    expect(moved.map((r) => `${r.where} ${r.name}: ${r.expected} -> ${r.got}`)).toEqual([]);
  });

  it("is printed, score for score, in docs/quality/RANKING-SET-AFTER.md", () => {
    const scored = scoreRankingSet();
    const doc = readFileSync("docs/quality/RANKING-SET-AFTER.md", "utf8");
    expect(doc).toContain(renderScore(scored));
    expect(doc).toContain(renderBars(barsOf(scored)));
  });

  it("takes the expected band of Part 1 from the 40 leads the reviewer checked, and of Part 2 from the table", () => {
    const { part1, part2 } = scoreRankingSet();
    expect(part1.map((r) => r.expected).filter((fit) => fit === "high")).toHaveLength(10);
    expect(part2.map((r) => r.expected.charAt(0)).join("")).toBe("hhhhhmmlmlhhhllh");
  });
});
