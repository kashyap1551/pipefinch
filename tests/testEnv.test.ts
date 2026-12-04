import { beforeAll, describe, expect, it, vi } from "vitest";
import { CLEARED_VARIABLES } from "./setup/cleanEnv";
import { blockedFetch, takeBlockedAttempts } from "./setup/networkGuard";

describe("a clean environment for every test", () => {
  beforeAll(() => {
    process.env.DATA_ENABLED = "true"; // as if the shell had it
    process.env.PDL_API_KEY = "invented-not-a-key";
  });

  it("clears the switches and keys before the test starts", () => {
    for (const name of CLEARED_VARIABLES) expect(process.env[name]).toBeUndefined();
  });

  it("clears them again before the next test", () => {
    process.env.AI_ENABLED = "true";
  });

  it("does not see what the test before set", () => {
    expect(process.env.AI_ENABLED).toBeUndefined();
  });

  it("covers every variable name Pipefinch reads", () => {
    expect([...CLEARED_VARIABLES]).toEqual(
      expect.arrayContaining(["DATA_ENABLED", "AI_ENABLED", "PDL_API_KEY", "HUNTER_API_KEY", "GROQ_API_KEY", "GROQ_MODEL", "ICP_EVAL_GO", "PIPEFINCH_ACCESS_CODE", "OWN_KEYS_ENABLED", "AI_DAILY_CALL_CAP", "EMAIL_EVAL_GO"]),
    );
  });
});

describe("the network guard", () => {
  it("rejects a fetch nobody mocked and records it", async () => {
    expect(globalThis.fetch).toBe(blockedFetch);
    await expect(fetch("https://example.com/anything?key=secret")).rejects.toThrow("Network blocked in tests");
    // Taking the record is what lets THIS test pass; left in place it would fail the test.
    expect(takeBlockedAttempts()).toEqual(["example.com"]);
  });

  it("lets a mocked fetch through", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("ok")));
    await expect((await fetch("https://example.com")).text()).resolves.toBe("ok");
  });

  it("is back in place after a mock", () => {
    expect(globalThis.fetch).toBe(blockedFetch);
  });
});
