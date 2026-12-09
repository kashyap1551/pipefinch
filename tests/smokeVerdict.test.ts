import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { verdictOf, type Finding } from "../smoke/findings";

// PF-64: the verdict of `npm run smoke:live` is a rule, and the rule is tested here without the network.

const check = (over: Partial<Finding>): Finding => ({ project: "desktop", check: "a check", severity: "block", ok: true, evidence: "ok", ...over });

describe("the live smoke test's verdict", () => {
  it("is SHIP when every check passed", () => {
    expect(verdictOf([check({}), check({ severity: "fix" })])).toMatchObject({ verdict: "SHIP" });
  });

  it("is SHIP WITH FIXES when only a check that can wait failed, and names it", () => {
    const result = verdictOf([check({}), check({ check: "same build: privacy", severity: "fix", ok: false })]);
    expect(result.verdict).toBe("SHIP WITH FIXES");
    expect(result.reason).toContain("same build: privacy (desktop)");
  });

  it("is DO NOT SHIP when a check that must pass failed, even if the others passed", () => {
    const result = verdictOf([check({ severity: "fix", ok: false }), check({ check: "core: Confirm", ok: false }), check({})]);
    expect(result.verdict).toBe("DO NOT SHIP");
    expect(result.reason).toContain("core: Confirm (desktop)");
  });

  it("is DO NOT SHIP when nothing ran: nothing is proven", () => {
    expect(verdictOf([]).verdict).toBe("DO NOT SHIP");
  });
});

describe("the live smoke test stays out of the other checks", () => {
  it("is a script of its own, and neither `verify` nor GitHub's checks call it", () => {
    const scripts = (JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> }).scripts;
    expect(scripts["smoke:live"]).toContain("playwright.live.config.ts");
    expect(scripts.verify).not.toMatch(/smoke:live/);
    expect(readFileSync("scripts/verify.ts", "utf8")).not.toMatch(/smoke:live|playwright\.live/);
    expect(readFileSync(".github/workflows/ci.yml", "utf8")).not.toMatch(/smoke:live|playwright\.live/);
  });

  it("is not picked up by the ordinary browser tests, which look only in e2e/", () => {
    const config = readFileSync("playwright.config.ts", "utf8");
    expect(config).toContain('testDir: "./e2e"');
    expect(readFileSync("playwright.live.config.ts", "utf8")).toContain('testDir: "./smoke"');
  });

  it("lets through only one request that is not a read, the demo search, and says why", () => {
    const code = readFileSync("smoke/live.smoke.ts", "utf8");
    expect(code.match(/route\.continue\(\)/g)?.length, "places where a request is let through").toBe(2);
    expect(code).toContain("isDemoSearch(request)");
    expect(code).toMatch(/"POST"[^;]*"\/api\/search"|"\/api\/search"/);
  });
});
