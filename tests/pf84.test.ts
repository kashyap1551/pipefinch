import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { createBudget } from "@/lib/ai/budget";
import { describeRun, LIMIT_USD, rescore, runTitleSet, thrownAway } from "@/lib/eval/pf84";
import { readTitleSet } from "@/lib/eval/titleSet";

// PF-84, Phase B: the runner and the scoring, offline, with a saved model. The real run is scripts/pf84-titles.ts (needs PF84_GO=yes).

const set = readTitleSet(readFileSync("docs/quality/TITLE-SET.md", "utf8"));
const folder = () => mkdtempSync(join(tmpdir(), "pf84-"));
const answer = (body: object) => ({ content: [{ type: "text", text: JSON.stringify(body) }], finishReason: { unified: "stop", raw: "stop" }, usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } }, warnings: [] });
const perfect = () => ({ titles: set.map((t) => ({ title: t.title, role: t.role, level: t.level })) });

async function run(body: object, change: Parameters<typeof runTitleSet>[0]["override"] = {}) {
  const model = new MockLanguageModelV4({ doGenerate: async () => answer(body) as never });
  const logged: string[] = [];
  const result = await runTitleSet({
    env: {},
    budget: createBudget(LIMIT_USD),
    log: (line) => logged.push(line),
    set,
    choice: "haiku",
    folder: folder(),
    override: { model: () => model, maxRetries: 0, ...change },
  });
  return { result, model, logged };
}

describe("the run of the 50 titles", () => {
  it("has the limit written in the round file", () => {
    expect(LIMIT_USD).toBe(0.2);
    expect(readFileSync("docs/rounds/PF-84.md", "utf8")).toContain("US$0.20");
  });

  it("asks once, with all 50 titles, and passes both bars when every answer is the expected one", async () => {
    const { result, model } = await run(perfect());
    expect(model.doGenerateCalls).toHaveLength(1);
    const sent = JSON.stringify(model.doGenerateCalls[0].prompt);
    for (const t of set) expect(sent).toContain(JSON.stringify(t.title).slice(1, -1));
    expect(result.score).toMatchObject({ total: 50, right: 50, wrongRoles: 0, pass: { both: true } });
    expect(result.thrownAway).toBe(0);
  });

  it("fails bar 2 for one wrong role even when 49 are right, and names the miss", async () => {
    const body = perfect();
    const target = set.find((t) => t.role !== "sales")!;
    body.titles.find((t) => t.title === target.title)!.role = "sales";
    const { result } = await run(body);
    expect(result.score).toMatchObject({ right: 49, wrongRoles: 1, pass: { right: true, noWrongRole: false, both: false } });
    expect(describeRun(result).join("\n")).toContain(`"${target.title}"`);
    expect(describeRun(result).join("\n")).toContain("WRONG ROLE");
  });

  it("counts 'cannot tell' for an expected role as a miss, not a wrong role; fails bar 1 below 45 right", async () => {
    const body = perfect();
    for (const t of body.titles.slice(0, 6)) t.role = "cannot tell";
    const { result } = await run(body);
    const missed = set.slice(0, 6).filter((t) => t.role !== "cannot tell").length;
    expect(result.score?.right).toBe(50 - missed);
    expect(result.score?.wrongRoles).toBe(0);
  });

  it("counts what our code threw away: values off the lists, titles nobody asked about, a second answer", async () => {
    const body = perfect();
    body.titles[0].role = "wizard";
    body.titles.push({ title: "Never Asked", role: "sales", level: "vp" }, { ...body.titles[1] });
    const { result } = await run(body);
    expect(result.thrownAway).toBe(3);
    expect(thrownAway({ titles: "nope" }, ["a"])).toBe(0);
  });

  it("writes its result to the folder it was given, and says NOT RUN when no answer came", async () => {
    const failing = new MockLanguageModelV4({ doGenerate: async () => Promise.reject(new Error("invented")) });
    const { result, logged } = await run({}, { model: () => failing });
    expect(result.ran).toBe(false);
    expect(result.score).toBeUndefined();
    expect(logged.join("\n")).toContain("NOT RUN");
    expect(describeRun(result).join("\n")).toContain("NOT RUN");
  });

  it("scores saved answers again on a corrected set, with no call", async () => {
    const body = perfect();
    const target = set.find((t) => t.role === "cannot tell")!;
    body.titles.find((t) => t.title === target.title)!.role = "operations";
    const { result } = await run(body);
    expect(result.score).toMatchObject({ wrongRoles: 1, pass: { both: false } });
    const corrected = set.map((t) => (t.n === target.n ? { ...t, role: "operations" } : t));
    expect(rescore(corrected, result).score).toMatchObject({ right: 50, wrongRoles: 0, pass: { both: true } });
  });
});
