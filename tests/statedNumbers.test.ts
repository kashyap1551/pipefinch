import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LIVE_SEARCH_MAX, PDL_RESERVE } from "@/lib/limits/monthly";
import { MOST } from "@/lib/research/brief";
import { MOST_LABEL_WORDS } from "@/lib/research/quote";
import { MAX_SIGNAL_POINTS, PROFILE_POINTS, SIGNAL_POINTS } from "@/lib/research/score";
import { MAX_PAGES, MAX_PAGE_BYTES, MIN_TEXT } from "@/lib/research/site";

// PF-89: the numbers that README.md and docs/RESEARCH.md state about the limits of the product are the numbers of the code.
// Test counts and the results of runs are not guarded here: they change every round and are traced in docs/rounds/PF-89-report.md.

const readme = readFileSync("README.md", "utf8");
const research = readFileSync("docs/RESEARCH.md", "utf8");

describe("numbers stated in README.md and docs/RESEARCH.md", () => {
  it("pages read: up to five", () => {
    expect(MAX_PAGES).toBe(5);
    expect(readme).toContain("up to five public pages");
    expect(readme).toContain("up to 5 public pages");
    expect(research).toContain("reads up to five public pages");
    expect(research).toContain(`at most four pages linked from it`); // the home page is the fifth
  });

  it("the brief: five questions, two openers", () => {
    expect(MOST.questions).toBe(5);
    expect(MOST.openers).toBe(2);
    expect(readme).toContain("five questions and two ways to open");
    expect(research).toContain("five questions to ask and two ways to open");
  });

  it("the fit score runs from 1 to 10 and the table of points is the code's", () => {
    const profile = Object.values(PROFILE_POINTS).reduce((a, b) => a + b, 0);
    expect(profile).toBe(7);
    expect(profile + MAX_SIGNAL_POINTS).toBe(10);
    expect(readme).toContain("from 1 to 10");
    expect(research).toContain("The profile counts 7 at most, so the total is 10");
    expect(research).toContain("The reasons from the website count 3 at most");
    const row = (points: number, text: string) => expect(research, text).toContain(`| ${points} | ${text} |`);
    row(PROFILE_POINTS.industry, "The industry matches the profile");
    row(PROFILE_POINTS.size, "The company size matches");
    row(PROFILE_POINTS.hqCountry, "The headquarters country matches");
    row(PROFILE_POINTS.role, "The role matches");
    expect(research).toContain(`| ${PROFILE_POINTS.level} | The level matches`);
    expect(research).toContain(`| ${SIGNAL_POINTS[0][1]} | A verified reason: they are hiring for sales |`);
    expect(SIGNAL_POINTS.slice(1).every(([, points]) => points === 1)).toBe(true);
    expect(research).toContain("| 1 each | A verified reason: new product, expansion, funding, new leader, partnership |");
  });

  it("a real search: at most 5 records, and about 18 searches a month from 100 credits less a reserve of 10", () => {
    expect(LIVE_SEARCH_MAX).toBe(5);
    expect(Math.floor((100 - PDL_RESERVE) / LIVE_SEARCH_MAX)).toBe(18);
    expect(readme).toContain("at most 5 records");
    expect(readme).toContain("about 18 real searches a month");
  });

  it("the page reader: 1.5 MB a page, 200 characters of text, menu labels of 8 words", () => {
    expect(MAX_PAGE_BYTES).toBe(1_500_000);
    expect(MIN_TEXT).toBe(200);
    expect(MOST_LABEL_WORDS).toBe(8);
    expect(research).toContain("1.5 MB per page");
    expect(research).toContain("Under 200 characters of text");
    expect(research).toContain("of 8 words or fewer");
  });
});
