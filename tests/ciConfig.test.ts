import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ci = readFileSync(".github/workflows/ci.yml", "utf8");

describe("the CI workflow", () => {
  it("switches data and AI off", () => {
    expect(ci).toContain('DATA_ENABLED: "false"');
    expect(ci).toContain('AI_ENABLED: "false"');
    expect(ci).toContain('OWN_KEYS_ENABLED: "false"');
  });

  it("is given no secret", () => {
    expect(ci).not.toMatch(/secrets\./);
    expect(ci).not.toMatch(/API_KEY|ACCESS_CODE/);
  });

  it("installs the two other engines and runs the smoke set on them (PF-56)", () => {
    expect(ci).toContain("npx playwright install --with-deps webkit firefox");
    expect(ci).toContain("npm run e2e:engines");
    expect(JSON.parse(readFileSync("package.json", "utf8")).scripts["e2e:engines"]).toBe("playwright test --project=webkit --project=firefox");
  });

  it("runs the dead-click sweep in a job of its own, and everything else without it (PF-61)", () => {
    expect(ci).toContain("npm run e2e -- --grep-invert @sweep");
    expect(ci).toContain("npm run e2e:sweep");
    expect(JSON.parse(readFileSync("package.json", "utf8")).scripts["e2e:sweep"]).toBe("playwright test --grep @sweep");
  });

  it("runs the verify gates and the browser test", () => {
    expect(ci).toContain("npm run verify");
    expect(ci).toContain("npm run e2e");
  });
});
