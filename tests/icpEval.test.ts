import { readFileSync } from "node:fs";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { TEST_BUSINESSES as EXAMPLES } from "@/lib/eval/businesses";
import { EVAL_CASES, HELD_OUT } from "@/lib/eval/cases";
import { ANSWER_KEYS } from "@/lib/eval/keys";
import { runEval } from "@/lib/eval/run";
import { scoreProposal } from "@/lib/eval/score";
import { checkProposal, type Proposal } from "@/lib/icp/proposal";
import { icpRequestHash } from "@/lib/icp/requestHash";
import { COUNTRIES, INDUSTRIES, JOB_LEVELS, JOB_ROLES, SIZE_BANDS } from "@/lib/leads/vocab";
import { fixture } from "./helpers";

const doc = readFileSync("docs/quality/TEST-BUSINESSES.md", "utf8");

/** The cells of one table row of one business, as the document has them: field, core, acceptable, must not. */
function row(id: string, field: string): string[] {
  const section = doc.split(`## ${id} — `)[1].split("\n---")[0];
  const line = section.split("\n").find((l) => l.startsWith(`| ${field} |`))!;
  return line.split("|").slice(1, -1).map((cell) => cell.trim());
}

/** The values of a cell. A remark in brackets is not one. */
const listed = (cell: string, allowed: readonly string[]) => cell.replace(/\([^)]*\)/g, "").trim().split(", ").filter((v) => allowed.includes(v));

describe("the answer keys are the document's", () => {
  const tables = [
    ["industries", "Industries", INDUSTRIES],
    ["sizeBands", "Size bands", SIZE_BANDS],
    ["hqCountries", "HQ countries", COUNTRIES],
    ["roles", "Buyer roles", JOB_ROLES],
    ["levels", "Levels", JOB_LEVELS],
  ] as const;

  it.each(["T1", "T2", "T3", "T5", "H1", "H2", "H3"])("%s: core and acceptable values", (id) => {
    for (const [name, label, allowed] of tables) {
      const [, core, acceptable] = row(id, label);
      expect(ANSWER_KEYS[id][name].core, `${id} ${label} core`).toEqual(listed(core, allowed));
      expect(ANSWER_KEYS[id][name].acceptable, `${id} ${label} acceptable`).toEqual(listed(acceptable, allowed));
    }
  });

  it.each(["T2", "T3", "T5", "H2", "H3"])("%s: values that must not appear", (id) => {
    for (const [name, label, allowed] of tables.filter(([n]) => n === "industries" || n === "sizeBands")) {
      expect(ANSWER_KEYS[id][name].mustNot, `${id} ${label}`).toEqual(listed(row(id, label)[3], allowed));
    }
  });

  it.each(["T1", "T2", "T3", "T4", "T5", "H1", "H2", "H3"])("%s: roles that must not appear", (id) => {
    expect(ANSWER_KEYS[id].roles.mustNot).toEqual(listed(row(id, "Buyer roles")[3], JOB_ROLES));
  });

  it("only T1, H1 and H3 let a buyer without a role count, and only as an owner", () => {
    const counting = Object.entries(ANSWER_KEYS).filter(([, key]) => key.noRoleCountsAt);
    expect(counting.map(([id, key]) => [id, key.noRoleCountsAt])).toEqual([["T1", ["owner"]], ["H1", ["owner"]], ["H3", ["owner"]]]);
    for (const id of ["H1", "H3"]) expect(row(id, "Buyer roles")[1]).toContain("a buyer with no role counts as core when its levels include owner");
  });

  it.each(["H1", "H2", "H3"])("%s: levels that must not appear, and no required exclusions", (id) => {
    expect(ANSWER_KEYS[id].levels.mustNot).toEqual(listed(row(id, "Levels")[3], JOB_LEVELS));
    expect(ANSWER_KEYS[id].hqCountries.mustNot).toEqual([]); // "anything outside Europe": rule 3 allows only core and acceptable
    expect(ANSWER_KEYS[id].mustExclude).toBeUndefined();
  });

  it("H1: the must-not values written as a sentence", () => {
    expect(ANSWER_KEYS.H1.industries.mustNot).toEqual(listed(row("H1", "Industries")[3], INDUSTRIES));
    expect(row("H1", "Size bands")[3]).toBe("1001-5000 and larger");
    expect(ANSWER_KEYS.H1.sizeBands.mustNot).toEqual(["1001-5000", "5001-10000", "10001+"]);
  });

  it("the document states the three scoring rules, dated", () => {
    const scoring = doc.split("## How a proposed profile is scored against a key")[1].split("\n---")[0];
    expect(scoring).toContain("2026-12-03");
    expect(scoring).toContain("at least one \"core\" role proposed, and none from \"must not\"");
    expect(scoring).toContain("A buyer may have no role only when its levels include owner or cxo");
    expect(scoring).toContain("A buyer with no levels fails this rule");
  });

  it("T1: the must-not values written as a sentence", () => {
    expect(ANSWER_KEYS.T1.industries.mustNot).toEqual(["computer software"]);
    expect(ANSWER_KEYS.T1.sizeBands.mustNot).toEqual(["1001-5000", "5001-10000", "10001+"]); // "1001-5000 and larger"
  });

  it("T4: the exclusions that are required, and its other values", () => {
    expect(ANSWER_KEYS.T4.mustExclude).toEqual(["staffing and recruiting", "human resources", "outsourcing/offshoring"]);
    expect(row("T4", "Industries")[3]).toContain("staffing and recruiting, human resources, outsourcing/offshoring must be EXCLUDED");
    for (const [name, label, allowed] of tables.filter(([n]) => n !== "industries")) {
      const [, core, acceptable] = row("T4", label);
      expect(ANSWER_KEYS.T4[name].core, label).toEqual(listed(core, allowed));
      expect(ANSWER_KEYS.T4[name].acceptable, label).toEqual(listed(acceptable, allowed));
    }
  });
});

describe("the held-out businesses", () => {
  const round = readFileSync("docs/rounds/PF-5d.md", "utf8");

  it("are in the document under their own heading, with the reviewer's note", () => {
    const section = doc.split("## Held-out businesses (H1 to H3)")[1];
    expect(section).toContain("Keys fixed by the reviewer on 2026-12-04, before any run. Never used to tune the instructions. Reported separately from T1 to T5.");
    expect(section).toContain("Same scoring rules 1 to 6.");
  });

  it("have the descriptions and keys of the round file, word for word", () => {
    const fixed = round.slice(round.indexOf("### H1 — "), round.indexOf("## E. Eval output")).trim();
    expect(doc.slice(doc.indexOf("### H1 — ")).trim()).toBe(fixed);
  });

  it("are asked with the exact input of the document", () => {
    expect(HELD_OUT.map((c) => c.id)).toEqual(["H1", "H2", "H3"]);
    for (const business of HELD_OUT) {
      expect(doc).toContain(`\nInput: "${business.description}"\n`);
      expect(doc).toContain(`### ${business.id} — ${business.name}`);
    }
  });

  it("follow T1 to T5 in the eval, each with a key, and are no examples on the page", () => {
    expect(EVAL_CASES.map((c) => c.id)).toEqual(["T1", "T2", "T3", "T4", "T5", "H1", "H2", "H3"]);
    expect(Object.keys(ANSWER_KEYS)).toEqual(EVAL_CASES.map((c) => c.id));
    expect(EXAMPLES.map((e) => e.id)).not.toContain("H1");
  });
});

const field = <T,>(values: T[]) => ({ values, evidence: "quoted" });

/** A profile that matches T3, to be spoiled one rule at a time. */
const good: Proposal = {
  industries: field(["automotive"]),
  sizeBands: field(["501-1000"]),
  hqCountries: field(["germany", "france", "italy", "spain"]),
  buyers: field([{ role: "operations", levels: ["director"] }]),
  exclusions: field([]),
  notes: "",
};

const failed = (change: Partial<Proposal>, id = "T3", unsupported: never[] | ["industries"] = []) =>
  Object.entries(scoreProposal({ ...good, ...change }, unsupported, ANSWER_KEYS[id]).rules)
    .filter(([, ok]) => !ok)
    .map(([rule]) => rule);

describe("scoring a proposal against a key", () => {
  it("matches when every rule holds", () => {
    expect(scoreProposal(good, [], ANSWER_KEYS.T3)).toEqual({ matches: true, rules: { industries: true, sizes: true, countries: true, roles: true, levels: true, quotes: true } });
  });

  it.each<[string, Partial<Proposal>, string]>([
    ["no core industry", { industries: field(["machinery"]) }, "industries"],
    ["a forbidden industry", { industries: field(["automotive", "retail"]) }, "industries"],
    ["'any industry' where industries are expected", { industries: field([]), industriesNote: "any industry" }, "industries"],
    ["no core size", { sizeBands: field(["201-500"]) }, "sizes"],
    ["a forbidden size", { sizeBands: field(["501-1000", "11-50"]) }, "sizes"],
    ["a missing core country", { hqCountries: field(["germany", "france", "italy"]) }, "countries"],
    ["an extra country that is not acceptable", { hqCountries: field(["germany", "france", "italy", "spain", "poland"]) }, "countries"],
    ["no core role", { buyers: field([{ role: "manufacturing", levels: ["director"] }]) }, "roles"],
    ["a forbidden role beside a core one", { buyers: field([{ role: "operations", levels: ["director"] }, { role: "sales", levels: ["director"] }]) }, "roles"],
    ["a level that is not acceptable", { buyers: field([{ role: "operations", levels: ["director", "entry"] }]) }, "levels"],
    ["a buyer with no levels", { buyers: field([{ role: "operations", levels: [] }]) }, "levels"],
    ["one buyer of two with no levels", { buyers: field([{ role: "operations", levels: ["director"] }, { role: "manufacturing", levels: [] }]) }, "levels"],
  ])("fails on %s", (_, change, rule) => {
    expect(failed(change)).toEqual([rule]);
  });

  describe("a buyer without a role", () => {
    const t1 = (buyers: Proposal["buyers"]["values"]) => scoreProposal({ ...EXAMPLES[0].proposal, buyers: field(buyers) }, [], ANSWER_KEYS.T1).rules;

    it("T1: counts as the core role when its level is owner", () => {
      expect(t1([{ role: null, levels: ["owner"] }])).toMatchObject({ roles: true, levels: true });
    });

    it("T1: does not count with cxo alone", () => {
      expect(t1([{ role: null, levels: ["cxo"] }]).roles).toBe(false);
    });

    it("T1: does not excuse a forbidden role", () => {
      expect(t1([{ role: null, levels: ["owner"] }, { role: "engineering", levels: ["owner"] }]).roles).toBe(false);
    });

    it("is not enough for another business", () => {
      expect(failed({ buyers: field([{ role: null, levels: ["cxo"] }]) })).toEqual(["roles"]);
    });

    it("beside a core role changes nothing", () => {
      expect(failed({ buyers: field([{ role: "operations", levels: ["director"] }, { role: null, levels: ["cxo"] }]) })).toEqual([]);
    });
  });

  it("allows an acceptable extra country", () => {
    expect(failed({ hqCountries: field(["germany", "france", "italy", "spain", "czechia"]) })).toEqual([]);
  });

  it("fails on a value that was not supported by a quote", () => {
    expect(failed({}, "T3", ["industries"])).toEqual(["quotes"]);
  });

  it("T4: asks for the three exclusions instead of an industry", () => {
    const t4 = EXAMPLES[3].proposal;
    expect(scoreProposal(t4, [], ANSWER_KEYS.T4).matches).toBe(true);
    expect(scoreProposal({ ...t4, exclusions: field(["staffing and recruiting", "human resources"]) }, [], ANSWER_KEYS.T4).rules.industries).toBe(false);
  });

  it("matches every fixed example profile against its own key", () => {
    for (const example of EXAMPLES) expect(scoreProposal(example.proposal, [], ANSWER_KEYS[example.id]).matches, example.id).toBe(true);
  });

  it("does not match the answer with a made-up quote", () => {
    const answer = JSON.parse((fixture("groq/bad-quote.json") as { content: { text: string }[] }).content[0].text);
    const { proposal, unsupported } = checkProposal(answer, EXAMPLES[1].description);
    expect(scoreProposal(proposal, unsupported, ANSWER_KEYS.T2)).toMatchObject({ matches: false, rules: { industries: false, quotes: false, countries: true } });
  });
});

describe("the eval command", () => {
  const collect = () => {
    const lines: string[] = [];
    return { lines, log: (line: string) => void lines.push(line), text: () => lines.join("\n") };
  };

  it("--dry scores the saved answers without any call", async () => {
    const out = collect();
    const pause = vi.fn();
    await expect(runEval(["--dry"], {}, { log: out.log, pause })).resolves.toBe(0); // the network guard fails this test if anything is sent
    expect(pause).not.toHaveBeenCalled();
    expect(out.text()).toContain("Saved answers only");
    for (const business of EVAL_CASES) expect(out.text()).toMatch(new RegExp(`\\| ${business.id} .*\\| yes \\|$`, "m"));
    expect(out.lines).toContain("T1 to T5: 5 of 5 match (target 4 of 5)");
    expect(out.lines).toContain("Held-out H1 to H3: 3 of 3 match (reported, not tuned)");
  });

  it("has a request hash for the whole run: all eight descriptions", async () => {
    const out = collect();
    await runEval(["--dry"], {}, { log: out.log });
    expect(out.lines[0]).toContain(icpRequestHash(EVAL_CASES.map((c) => c.description), "openai/gpt-oss-120b"));
    expect(out.lines[0]).toContain("8 descriptions)");
  });

  it.each([{}, { ICP_EVAL_GO: "YES" }, { ICP_EVAL_GO: "true" }, { AI_ENABLED: "true", GROQ_API_KEY: "invented-not-a-key" }])("without ICP_EVAL_GO=yes (%o) calls nothing", async (env) => {
    const out = collect();
    const model = vi.fn();
    await expect(runEval([], env, { log: out.log, model })).resolves.toBe(1);
    expect(model).not.toHaveBeenCalled();
    expect(out.lines[0]).toMatch(/^Request hash: [0-9a-f]{10}/);
    expect(out.text()).toContain("ICP_EVAL_GO=yes");
  });

  it("with the go but AI switched off calls nothing", async () => {
    const out = collect();
    const model = vi.fn();
    await expect(runEval([], { ICP_EVAL_GO: "yes" }, { log: out.log, model })).resolves.toBe(1);
    expect(model).not.toHaveBeenCalled();
    expect(out.text()).toContain("AI_ENABLED");
  });

  it("with the go prints the request hash before the first call", async () => {
    const events: string[] = [];
    let asked = 0;
    const model = () => {
      const name = EVAL_CASES[asked++].id;
      return new MockLanguageModelV4({
        doGenerate: async () => {
          events.push(`call ${name}`);
          return fixture(`groq/${name}.json`) as never;
        },
      });
    };
    const pause = async (ms: number) => void events.push(`wait ${ms}`);
    await expect(runEval([], { ICP_EVAL_GO: "yes", AI_ENABLED: "true" }, { log: (line) => void events.push(line), model, pause })).resolves.toBe(0);
    expect(events[0]).toMatch(/^Request hash: [0-9a-f]{10}/);
    // A minute between two calls, because of the tokens-per-minute limit; none before the first or after the last.
    expect(events.filter((e) => /^(call|wait) /.test(e))).toEqual(EVAL_CASES.flatMap((c, i) => (i ? ["wait 60000", `call ${c.id}`] : [`call ${c.id}`])));
    expect(events).toContain("A real run takes about eight minutes: it waits a minute between two calls.");
    expect(events).toContain("T1 to T5: 5 of 5 match (target 4 of 5)");
    expect(events).toContain("Held-out H1 to H3: 3 of 3 match (reported, not tuned)");
  });

  it("counts a failed call as no match and carries on", async () => {
    const out = collect();
    const model = () =>
      new MockLanguageModelV4({
        doGenerate: async () => fixture("groq/bad-answer.json") as never,
      });
    await runEval([], { ICP_EVAL_GO: "yes", AI_ENABLED: "true" }, { log: out.log, model, pause: async () => {} });
    expect(out.lines).toContain("T1 to T5: 0 of 5 match (target 4 of 5)");
    expect(out.lines).toContain("Held-out H1 to H3: 0 of 3 match (reported, not tuned)");
    expect(out.text()).toContain("bad_response");
  });

  it("counts the held-out businesses apart from T1 to T5", async () => {
    const out = collect();
    let asked = 0;
    const model = () => {
      const { id } = EVAL_CASES[asked++];
      return new MockLanguageModelV4({ doGenerate: async () => fixture(`groq/${id.startsWith("T") ? id : "bad-answer"}.json`) as never });
    };
    await runEval([], { ICP_EVAL_GO: "yes", AI_ENABLED: "true" }, { log: out.log, model, pause: async () => {} });
    expect(out.lines).toContain("T1 to T5: 5 of 5 match (target 4 of 5)");
    expect(out.lines).toContain("Held-out H1 to H3: 0 of 3 match (reported, not tuned)");
  });

  describe("--only", () => {
    const answering = (events: string[], file: string) => () =>
      new MockLanguageModelV4({
        doGenerate: async () => {
          events.push("call");
          return fixture(`groq/${file}.json`) as never;
        },
      });

    it("asks about one business, once, without waiting", async () => {
      const events: string[] = [];
      const pause = vi.fn();
      await expect(runEval(["--only", "T2"], { ICP_EVAL_GO: "yes", AI_ENABLED: "true" }, { log: (line) => void events.push(line), model: answering(events, "T2"), pause })).resolves.toBe(0);
      expect(events.filter((e) => e === "call")).toHaveLength(1);
      expect(pause).not.toHaveBeenCalled();
      expect(events.join("\n")).toMatch(/^\| T2 .*\| yes \|$/m);
      expect(events.join("\n")).not.toContain("| T1 |");
      expect(events.join("\n")).toContain("1 of 1 match");
      expect(events.join("\n")).toContain("1 description)");
    });

    it.each(["H1", "H2", "H3"])("takes the held-out business %s too", async (id) => {
      const events: string[] = [];
      await expect(runEval(["--only", id], { ICP_EVAL_GO: "yes", AI_ENABLED: "true" }, { log: (line) => void events.push(line), model: answering(events, id) })).resolves.toBe(0);
      expect(events.filter((e) => e === "call")).toHaveLength(1);
      expect(events).toContain("1 of 1 match");
    });

    it("sends exactly one request, even when the service says to try again", async () => {
      const out = collect();
      const fetch = vi.fn(async () => Response.json({ error: { message: "Invented: busy.", type: "api_error" } }, { status: 503 }));
      vi.stubGlobal("fetch", fetch);
      await runEval(["--only", "T1"], { ICP_EVAL_GO: "yes", AI_ENABLED: "true", GROQ_API_KEY: "invented-not-a-key" }, { log: out.log });
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(out.text()).toContain("T1: no answer (unreachable)");
      expect(out.text()).toContain("T1: AI call failed: error AI_APICallError | HTTP 503 | type api_error | code none | finish reason none | message: Invented: busy.");
    });

    it("has its own request hash: that one request", async () => {
      const out = collect();
      await runEval(["--dry", "--only", "T1"], {}, { log: out.log });
      expect(out.lines[0]).toContain(icpRequestHash([EXAMPLES[0].description], "openai/gpt-oss-120b"));
      expect(out.text()).toContain("1 of 1 match");
    });

    it.each([["--only"], ["--only", "T9"], ["--only", "t1"]])("refuses %s %s without a call", async (...argv) => {
      const out = collect();
      const model = vi.fn();
      await expect(runEval(argv, { ICP_EVAL_GO: "yes", AI_ENABLED: "true" }, { log: out.log, model })).resolves.toBe(1);
      expect(model).not.toHaveBeenCalled();
      expect(out.text()).toContain("--only needs one of: T1, T2, T3, T4, T5, H1, H2, H3, O1.");
    });
  });

  it("says why a call failed, under the table", async () => {
    const out = collect();
    const model = () => new MockLanguageModelV4({ doGenerate: async () => ({ ...(fixture("groq/T1.json") as object), content: [], finishReason: { unified: "length", raw: "length" } }) as never });
    await runEval(["--only", "T1"], { ICP_EVAL_GO: "yes", AI_ENABLED: "true" }, { log: out.log, model });
    expect(out.text()).toContain("T1: AI call failed: error AI_NoOutputGeneratedError");
    expect(out.text()).toContain("finish reason length");
  });

  describe("a refused answer", () => {
    const KEY = "invented-not-a-key";
    const go = { ICP_EVAL_GO: "yes", AI_ENABLED: "true", GROQ_API_KEY: KEY };
    const refused = (more: object) => vi.fn(async () => Response.json({ error: { message: "Invented: no match.", type: "invalid_request_error", code: "json_validate_failed", ...more } }, { status: 400 }));
    const label = "T1: failed_generation (first 300 characters): ";

    it("shows the first 300 characters of what the model generated, without the key or the prompt", async () => {
      const out = collect();
      const generated = `{"industries_note": null, "key": "${KEY}", "echo": "<description>\n${EXAMPLES[0].description}\n</description>", "rest": "${"x".repeat(600)}"}`;
      vi.stubGlobal("fetch", refused({ failed_generation: generated }));
      await runEval(["--only", "T1"], go, { log: out.log });
      const line = out.lines.find((l) => l.startsWith(label))!;
      expect(line.slice(label.length)).toHaveLength(300);
      expect(line).toContain('{"industries_note": null');
      expect(line).not.toContain(KEY);
      expect(line).not.toContain("tablet till app");
      expect(line).not.toContain("\n");
      expect(out.text()).toContain("T1: AI call failed: error AI_APICallError | HTTP 400");
    });

    it("adds no line when Groq sent none", async () => {
      const out = collect();
      vi.stubGlobal("fetch", refused({}));
      await runEval(["--only", "T1"], go, { log: out.log });
      expect(out.text()).toContain("T1: AI call failed");
      expect(out.text()).not.toContain("failed_generation");
    });
  });

  it("changes the request hash when a description or the model changes", () => {
    const descriptions = EXAMPLES.map((e) => e.description);
    const hash = icpRequestHash(descriptions, "openai/gpt-oss-20b");
    expect(icpRequestHash(descriptions, "openai/gpt-oss-20b")).toBe(hash);
    expect(icpRequestHash(descriptions, "openai/gpt-oss-120b")).not.toBe(hash);
    expect(icpRequestHash([...descriptions.slice(1)], "openai/gpt-oss-20b")).not.toBe(hash);
  });
});
