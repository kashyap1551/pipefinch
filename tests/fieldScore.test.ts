import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { EVAL_CASES } from "@/lib/eval/cases";
import { runEval } from "@/lib/eval/run";
import { fixture } from "./helpers";

// The second, finer score (PF-6b): how many of the checks passed, one for each rule of each business.
// The owner's run of 2026-12-04 (hash 4aee38700a) would have been 43 of 48. Its answers are not in the repo: the ones here are the
// INVENTED saved answers of fixtures/groq, altered to fail as many checks of the same businesses. T1 and H1 are altered as the run
// is reported; which one check T3 and T4 failed in it is not recorded here, so the two used are invented.

type Quoted = { values: unknown[]; evidence: string };
type Answer = { industries: Quoted; sizeBands: Quoted; buyers: Quoted };

function altered(id: string, change: (answer: Answer) => void) {
  const saved = fixture(`groq/${id}.json`) as { content: { text: string }[] };
  const answer = JSON.parse(saved.content[0].text) as Answer;
  change(answer);
  return { ...saved, content: [{ ...saved.content[0], text: JSON.stringify(answer) }] };
}

type Changes = Record<string, (answer: Answer) => void>;

/** One failed check each in T3 and T4. */
const OTHERS: Changes = {
  T3: (a) => (a.sizeBands.values = ["201-500"]), // sizes
  T4: (a) => (a.buyers.values = [{ role: "human_resources", levels: [] }]), // levels
};

async function evalWith(changes: Changes, argv: string[] = []) {
  const ids = argv.length ? [argv[1]] : EVAL_CASES.map((c) => c.id);
  let asked = 0;
  const model = () => {
    const id = ids[asked++];
    return new MockLanguageModelV4({ doGenerate: async () => altered(id, changes[id] ?? (() => {})) as never });
  };
  const lines: string[] = [];
  await runEval(argv, { ICP_EVAL_GO: "yes", AI_ENABLED: "true" }, { log: (line) => void lines.push(line), model, pause: async () => {} });
  return lines;
}

/** The lines from the first count under the table to the last. */
const counts = (lines: string[]) => {
  const first = lines.findIndex((l) => l.startsWith("T1 to T5:"));
  return lines.slice(first, first + 5);
};

describe("the field score", () => {
  it("is printed under the two match lines, T1 to T5 and H1 to H3 apart: 43 of 48", async () => {
    const lines = await evalWith({
      ...OTHERS,
      // Only "hospitality", from a quote that does not name restaurants.
      T1: (a) => (a.industries = { values: ["hospitality"], evidence: "independent cafés, bakeries" }),
      // A buyer quote that is refused: the quotes check and the roles check fail.
      H1: (a) => (a.buyers.evidence = '"practice owners" and "clinic managers"'),
    });
    expect(counts(lines)).toEqual([
      "T1 to T5: 2 of 5 match (target 4 of 5)",
      "Held-out H1 to H3: 2 of 3 match (reported, not tuned)",
      "Field score, T1 to T5: 27 of 30 checks passed",
      "Field score, held-out H1 to H3: 16 of 18 checks passed",
      "Field score, all 8: 43 of 48 checks passed",
    ]);
  });

  it("is 46 of 48 when T1 and H1 quote the words the run is reported to have quoted", async () => {
    const lines = await evalWith({
      ...OTHERS,
      T1: (a) => (a.industries = { values: ["hospitality"], evidence: "independent cafés, bakeries and small restaurants" }),
      H1: (a) => (a.buyers.evidence = '"practice owners" and "practice managers"'),
    });
    expect(counts(lines)).toEqual([
      "T1 to T5: 3 of 5 match (target 4 of 5)",
      "Held-out H1 to H3: 3 of 3 match (reported, not tuned)",
      "Field score, T1 to T5: 28 of 30 checks passed",
      "Field score, held-out H1 to H3: 18 of 18 checks passed",
      "Field score, all 8: 46 of 48 checks passed",
    ]);
  });

  it("counts a business without an answer as no check passed", async () => {
    const out: string[] = [];
    const model = () => new MockLanguageModelV4({ doGenerate: async () => fixture("groq/bad-answer.json") as never });
    await runEval([], { ICP_EVAL_GO: "yes", AI_ENABLED: "true" }, { log: (line) => void out.push(line), model, pause: async () => {} });
    expect(out).toContain("Field score, T1 to T5: 0 of 30 checks passed");
    expect(out).toContain("Field score, held-out H1 to H3: 0 of 18 checks passed");
    expect(out).toContain("Field score, all 8: 0 of 48 checks passed");
  });

  it("is one line for one business", async () => {
    const lines = await evalWith(OTHERS, ["--only", "T3"]);
    expect(lines[lines.indexOf("0 of 1 match") + 1]).toBe("Field score: 5 of 6 checks passed");
    expect(lines.filter((l) => l.startsWith("Field score"))).toHaveLength(1);
  });

  it("is printed by a dry run too", async () => {
    const out: string[] = [];
    await runEval(["--dry"], {}, { log: (line) => void out.push(line) });
    expect(out).toContain("Field score, all 8: 48 of 48 checks passed");
  });
});
