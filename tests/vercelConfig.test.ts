import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// PF-66: only `main` deploys on Vercel. The owner's plan allows 100 deployments a day for all his projects together, and a preview
// for every branch push used the day's allowance up (2026-12-09). Pull requests still get GitHub's checks, not a Vercel preview.

describe("vercel.json", () => {
  const config = JSON.parse(readFileSync("vercel.json", "utf8")) as { git?: { deploymentEnabled?: Record<string, boolean> } };
  const enabled = config.git?.deploymentEnabled;

  it("turns every branch off, and main on", () => {
    expect(enabled?.["**"]).toBe(false);
    expect(enabled?.main).toBe(true);
  });

  it("says nothing else about branches, so that no other branch deploys", () => {
    expect(Object.keys(enabled ?? {}).sort()).toEqual(["**", "main"]);
  });
});
