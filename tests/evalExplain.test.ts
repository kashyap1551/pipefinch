import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { TEST_BUSINESSES as EXAMPLES } from "@/lib/eval/businesses";
import { explainFailures } from "@/lib/eval/explain";
import { ANSWER_KEYS } from "@/lib/eval/keys";
import { runEval } from "@/lib/eval/run";
import { NOT_ENOUGH, type Checked, type Proposal } from "@/lib/icp/proposal";
import { fixture } from "./helpers";

// Under the eval's table: one line in plain words for each rule a business failed (PF-5c).

const field = <T,>(values: T[]) => ({ values, evidence: "quoted" });

const proposed = (id: string, change: Partial<Proposal> = {}): Proposal => ({ ...EXAMPLES.find((e) => e.id === id)!.proposal, ...change });
const lines = (id: string, change: Partial<Proposal> = {}, more: Omit<Checked, "proposal"> = { unsupported: [] }) => explainFailures(id, { proposal: proposed(id, change), ...more }, ANSWER_KEYS[id]);

describe("the failed rules in plain words", () => {
  it("says nothing about a profile that matches", () => {
    for (const example of EXAMPLES) expect(lines(example.id), example.id).toEqual([]);
  });

  it.each<[string, Partial<Proposal>, string]>([
    ["T2", { sizeBands: field([]) }, "T2 sizes: none proposed; key core 201-500, 501-1000"],
    ["T2", { sizeBands: field(["11-50"]) }, "T2 sizes: proposed 11-50; key core 201-500, 501-1000"],
    ["T2", { sizeBands: field(["201-500", "1-10"]) }, "T2 sizes: proposed 201-500, 1-10; must not 1-10"],
    ["T2", { industries: field([]) }, "T2 industries: none proposed; key core logistics and supply chain, warehousing"],
    ["T1", { industries: field(["hospitality"]) }, "T1 industries: proposed hospitality; key core restaurants, food & beverages"],
    ["T3", { industries: field(["automotive", "retail"]) }, "T3 industries: proposed automotive, retail; must not retail"],
    ["T5", { industries: field([]), industriesNote: "any industry" }, "T5 industries: \"any industry\" proposed; key core transportation/trucking/railroad, logistics and supply chain"],
    ["T4", { exclusions: field([]) }, "T4 industries: none left out; the key also wants left out staffing and recruiting, human resources, outsourcing/offshoring"],
    ["T4", { exclusions: field(["staffing and recruiting"]) }, "T4 industries: left out staffing and recruiting; the key also wants left out human resources, outsourcing/offshoring"],
    ["T3", { hqCountries: field(["germany", "france"]) }, "T3 countries: proposed germany, france; missing italy, spain"],
    ["T3", { hqCountries: field(["germany", "france", "italy", "spain", "poland"]) }, "T3 countries: proposed germany, france, italy, spain, poland; not in the key: poland"],
    ["T3", { hqCountries: field([]) }, "T3 countries: none proposed; missing germany, france, italy, spain"],
    ["T3", { buyers: field([]) }, "T3 roles: none proposed; key core operations, engineering"],
    ["T3", { buyers: field([{ role: "manufacturing", levels: ["director"] }]) }, "T3 roles: proposed manufacturing; key core operations, engineering"],
    ["T3", { buyers: field([{ role: "operations", levels: ["director"] }, { role: "sales", levels: ["director"] }]) }, "T3 roles: proposed operations, sales; must not sales"],
    ["T1", { buyers: field([{ role: null, levels: ["cxo"] }]) }, "T1 roles: proposed no role (cxo); key core operations, or no role at level owner"],
    ["T3", { buyers: field([{ role: "operations", levels: [] }]) }, "T3 levels: buyer operations has no level"],
    ["T3", { buyers: field([{ role: "operations", levels: ["director", "entry"] }]) }, "T3 levels: proposed entry; the key allows director, vp, manager, cxo"],
  ])("%s %j", (id, change, line) => {
    expect(lines(id, change)).toContain(line);
  });

  it("gives one line for each failed rule, in the table's order", () => {
    expect(lines("T3", { industries: field([]), sizeBands: field([]), buyers: field([]) }).map((l) => l.split(":")[0])).toEqual(["T3 industries", "T3 sizes", "T3 roles"]);
  });

  it("joins two reasons of one rule into one line", () => {
    expect(lines("T3", { buyers: field([{ role: "operations", levels: ["entry"] }, { role: "engineering", levels: [] }]) })).toEqual([
      "T3 levels: buyer engineering has no level; proposed entry; the key allows director, vp, manager, cxo",
    ]);
  });

  it("names the field a quote failed in, and the quote", () => {
    const more: Omit<Checked, "proposal"> = {
      unsupported: ["buyers", "sizeBands"],
      refused: [
        { field: "sizeBands", quote: NOT_ENOUGH },
        { field: "buyers", quote: "heads of everything" },
      ],
    };
    expect(lines("T3", {}, more)).toEqual(["T3 quotes: sizes emptied, values came without a quote; buyers emptied, its quote is not in the description: \"heads of everything\""]);
  });
});

describe("the eval command, after the table", () => {
  const go = { ICP_EVAL_GO: "yes", AI_ENABLED: "true" };

  it("prints the failed rules before the profile", async () => {
    const out: string[] = [];
    const model = () => new MockLanguageModelV4({ doGenerate: async () => fixture("groq/bad-quote.json") as never });
    await runEval(["--only", "T2"], go, { log: (line) => void out.push(line), model });
    const total = out.indexOf("0 of 1 match") + 1; // the field score stands between the count and the reasons (PF-6b)
    expect(out[total]).toBe("Field score: 4 of 6 checks passed");
    expect(out.slice(total + 1, total + 3)).toEqual([
      "T2 industries: none proposed; key core logistics and supply chain, warehousing",
      "T2 quotes: industries emptied, its quote is not in the description: \"warehouses all over Europe\"",
    ]);
    expect(out.slice(total + 3).some((l) => l.startsWith("T2: {"))).toBe(true);
  });

  it("prints none when every business matches", async () => {
    const out: string[] = [];
    await runEval(["--dry"], {}, { log: (line) => void out.push(line) });
    expect(out.slice(-5)).toEqual([
      "T1 to T5: 5 of 5 match (target 4 of 5)",
      "Held-out H1 to H3: 3 of 3 match (reported, not tuned)",
      "Field score, T1 to T5: 30 of 30 checks passed",
      "Field score, held-out H1 to H3: 18 of 18 checks passed",
      "Field score, all 8: 48 of 48 checks passed",
    ]);
  });
});
