import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { JOB_LEVELS, JOB_ROLES } from "@/lib/leads/vocab";
import { LEVEL_RULES, listReading, ROLE_RULES, titleKey } from "@/lib/ranking/titleRules";
import { CANNOT_TELL, readTitleSet } from "@/lib/eval/titleSet";

// PF-84: the 50 messy titles of docs/quality/TITLE-SET.md. They were written before any code that reads titles by AI; this test keeps
// the rules of the set true (they are in the file's own words).

const set = readTitleSet(readFileSync("docs/quality/TITLE-SET.md", "utf8"));
const phrases = new Set([...ROLE_RULES, ...LEVEL_RULES].flatMap((rule) => rule.phrases.map((p) => titleKey(p))));

describe("the title set", () => {
  it("holds 50 titles, English and German, none twice", () => {
    expect(set).toHaveLength(50);
    expect(set.filter((t) => t.language === "EN").length).toBeGreaterThanOrEqual(20);
    expect(set.filter((t) => t.language === "DE").length).toBeGreaterThanOrEqual(20);
    expect(new Set(set.map((t) => titleKey(t.title))).size).toBe(50);
  });

  it("has for each title a role and a level of the existing lists, or 'cannot tell'", () => {
    for (const t of set) {
      expect([...JOB_ROLES, CANNOT_TELL], t.title).toContain(t.role);
      expect([...JOB_LEVELS, CANNOT_TELL], t.title).toContain(t.level);
    }
  });

  it("holds no title that is a phrase of the code's word list", () => {
    expect(set.filter((t) => phrases.has(titleKey(t.title))).map((t) => t.title)).toEqual([]);
  });

  it("holds only titles for which the word list reads nothing for the role or for the level", () => {
    const readable = set.filter((t) => {
      const read = listReading(t.title);
      return read.roleRead && read.levelRead;
    });
    expect(readable.map((t) => t.title)).toEqual([]);
  });

  it("has a good number that must be 'cannot tell', and a good number that must not", () => {
    expect(set.filter((t) => t.role === CANNOT_TELL).length).toBeGreaterThanOrEqual(8);
    expect(set.filter((t) => t.role !== CANNOT_TELL).length).toBeGreaterThanOrEqual(30);
    expect(set.filter((t) => t.level !== CANNOT_TELL).length).toBeGreaterThanOrEqual(15);
  });
});
