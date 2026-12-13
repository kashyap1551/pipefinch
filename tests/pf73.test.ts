import { beforeEach, describe, expect, it, vi } from "vitest";
import { createBudget } from "@/lib/ai/budget";
import { runDraftsPart, runProfilePart } from "@/lib/eval/pf73";

// PF-73 Phase B: the real runs of the profile builder and the drafts keep the owner's own switches. The runner never sets them.

const env = { ANTHROPIC_API_KEY: "sk-ant-invented", GROQ_API_KEY: "invented-groq-key" };
let lines: string[];
const log = (line: string) => void lines.push(line);

beforeEach(() => {
  lines = [];
  vi.spyOn(console, "log").mockImplementation(() => {});
});

describe("without the owner's switch", () => {
  // The network guard (tests/setup/networkGuard.ts) fails a test that sends anything.
  it("the profile step makes no call, on either model", async () => {
    await runProfilePart(env, createBudget(2), log);
    expect(lines.filter((line) => line.startsWith("No call was made."))).toHaveLength(2);
  });

  it("the drafts step makes no call", async () => {
    await runDraftsPart(env, createBudget(2), log);
    expect(lines.join("\n")).toContain("No call was made.");
    expect(lines.join("\n")).toContain("EMAIL_EVAL_GO");
  });
});
