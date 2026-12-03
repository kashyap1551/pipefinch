import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { runEmailEval } from "@/lib/eval/emailRun";
import { REAL_CASES } from "@/lib/eval/emailCases";
import { fixture } from "./helpers";

const collect = () => {
  const lines: string[] = [];
  return { lines, log: (line: string) => void lines.push(line), text: () => lines.join("\n") };
};

describe("the email eval command", () => {
  it("--dry scores the saved answers without any call", async () => {
    const out = collect();
    const pause = vi.fn();
    await expect(runEmailEval(["--dry"], {}, { log: out.log, pause })).resolves.toBe(0); // the network guard fails this test if anything is sent
    expect(pause).not.toHaveBeenCalled();
    expect(out.text()).toContain("Saved answers only");
    expect(out.text()).toMatch(/\| email-good-en \| en \| accept \| accepted \| yes \|/);
    expect(out.text()).toMatch(/\| email-good-de \| de \| accept \| accepted \| yes \|/);
    expect(out.text()).toMatch(/\| email-made-up-fact \| en \| reject \| rejected \| yes \|/);
    expect(out.text()).toMatch(/\| email-banned-phrase \| de \| reject \| rejected \| yes \|/);
    expect(out.text()).toContain("4 of 4 as expected");
  });

  it("--dry fails when a saved answer is judged otherwise", async () => {
    const out = collect();
    const model = () => new MockLanguageModelV4({ doGenerate: async () => fixture("groq/email-good-en.json") as never });
    await expect(runEmailEval(["--dry"], {}, { log: out.log, model })).resolves.toBe(1);
  });

  it.each([{}, { EMAIL_EVAL_GO: "YES" }, { ICP_EVAL_GO: "yes" }, { AI_ENABLED: "true", GROQ_API_KEY: "invented-not-a-key" }])("without EMAIL_EVAL_GO=yes (%o) calls nothing", async (env) => {
    const out = collect();
    const model = vi.fn();
    await expect(runEmailEval([], env, { log: out.log, model })).resolves.toBe(1);
    expect(model).not.toHaveBeenCalled();
    expect(out.lines[0]).toMatch(/^Request hash: [0-9a-f]{10}/);
    expect(out.text()).toContain("EMAIL_EVAL_GO=yes");
  });

  it("with the go but AI switched off calls nothing", async () => {
    const out = collect();
    const model = vi.fn();
    await expect(runEmailEval([], { EMAIL_EVAL_GO: "yes" }, { log: out.log, model })).resolves.toBe(1);
    expect(model).not.toHaveBeenCalled();
    expect(out.text()).toContain("AI_ENABLED");
  });

  it("with the go asks once per case, waiting between two calls, and says what was rejected", async () => {
    const events: string[] = [];
    const model = () =>
      new MockLanguageModelV4({
        doGenerate: async () => {
          events.push("call");
          return fixture("groq/email-good-en.json") as never;
        },
      });
    const pause = async (ms: number) => void events.push(`wait ${ms}`);
    await expect(runEmailEval([], { EMAIL_EVAL_GO: "yes", AI_ENABLED: "true" }, { log: (line) => void events.push(line), model, pause })).resolves.toBe(0);
    expect(events[0]).toMatch(/^Request hash: [0-9a-f]{10}/);
    expect(events.filter((e) => e === "call" || e.startsWith("wait "))).toEqual(["call", "wait 60000", "call", "wait 60000", "call", "wait 60000", "call"]);
    expect(events.join("\n")).toContain(`of ${REAL_CASES.length} accepted by our checks`);
    // The English answer for the other cases names another person and company.
    expect(events.join("\n")).toMatch(/\| bakery-de \| de \| rejected \|/);
  });
});
