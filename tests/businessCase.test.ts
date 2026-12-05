import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// docs/BUSINESS-CASE.md (PF-25): one page, with the reviewer's prices and sources as given.

const read = () => readFileSync("docs/BUSINESS-CASE.md", "utf8");
/** Words as a reader counts them: table lines and list marks are not words. */
const words = (text: string) => text.split(/\s+/).filter((word) => /[\p{L}0-9]/u.test(word)).length;
const section = (text: string, heading: string) => text.split(/^## /m).find((part) => part.startsWith(heading)) ?? "";

describe("the business case", () => {
  it("is one page: at most about 900 words, in eight sections", () => {
    const text = read();
    expect(words(text)).toBeLessThanOrEqual(900);
    expect([...text.matchAll(/^## (\d)\. /gm)].map((m) => m[1])).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);
  });

  it("is marked as approved by the owner", () => {
    expect(read().split("\n")[0]).toContain("approved by the owner, 2026-12-05");
    expect(read().split("\n")[0]).not.toContain("DRAFT");
  });

  it("gives the competitors' prices and the AI price as the round file gave them, each with its source", () => {
    const text = read();
    for (const given of [
      "Basic $49 billed yearly or $65 monthly; Professional $79 or $99; Organization $119 or $149, at least 3 users",
      "Starter $49 monthly or $34 billed yearly (2,000 credits); Growth $149 or $104 (10,000); Scale $299 or $209 (25,000); a free plan with 50 credits",
      "Launch from $185 (2,500 data credits); Growth from $495 (6,000); a free plan",
      "$0.33 per million input tokens",
      "$0.71 per million output tokens",
      "https://www.eesel.ai/blog/apollo-pricing",
      "https://hunter.io/pricing",
      "https://www.clay.com/blog/introducing-clays-new-pricing",
      "https://pricingsaas.com/news/article/groq-raised-gpt-oss-120b-and-20b-token-prices",
      "last edited 6 October 2026",
      "seen 2026-12-05",
      "11 March 2026",
    ])
      expect(text, given).toContain(given);
  });

  it("rests the cost of an email on the measured run, and says what is not measured", () => {
    const costs = section(read(), "4.");
    const run = readFileSync("docs/quality/demo-drafts-run-2026-12-05.txt", "utf8");
    expect(run).toContain("Requests sent: 48. Tokens counted: 92253.");
    expect(costs).toContain("92,253");
    expect(costs).toContain("docs/quality/demo-drafts-run-2026-12-05.txt");
    // The sums, worked out by hand: 92,253 / 48 = 1,921.9 tokens; times $0.33 and $0.71 a million.
    for (const sum of ["1,922", "$0.0006", "$0.0014"]) expect(costs).toContain(sum);
    expect(costs).toMatch(/profile proposal[^\n]*not measured/i);
    expect(costs).toMatch(/People Data Labs[^\n]*not measured/i);
  });

  it("shows the margin as an estimate before the lead search", () => {
    const price = section(read(), "5.");
    expect(price).toContain("€29 per user per month (planned)");
    expect(price).toMatch(/estimate/i);
    // By hand: 29 − (100 × 0.0245) − (100 × 0.0014) = 26.41; 26.41 / 150 = 0.176.
    for (const sum of ["€2.45", "€0.14", "€26.41", "€0.17"]) expect(price).toContain(sum);
  });

  it("states the cold-email caution and the rule for stopping", () => {
    const risks = section(read(), "8.");
    expect(risks).toContain("not legal advice");
    expect(risks).toContain("Pipefinch never sends email");
    expect(risks).toContain("1 in 20");
  });

  it("is linked from the README, with the plans page, and from the case study's 'What is left'", () => {
    const readme = readFileSync("README.md", "utf8");
    const line = readme.split("\n").find((l) => l.includes("(docs/BUSINESS-CASE.md)"));
    expect(line).toContain("(https://pipefinch.vercel.app/plans)");
    expect(section(readFileSync("docs/CASE-STUDY.md", "utf8"), "What is left")).toContain("(BUSINESS-CASE.md)");
  });
});
