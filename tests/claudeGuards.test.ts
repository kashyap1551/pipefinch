import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const settings = JSON.parse(readFileSync(".claude/settings.json", "utf8")) as { permissions: { deny: string[]; ask: string[] } };

describe("Claude Code guard rails", () => {
  it("denies reading any env file", () => {
    expect(settings.permissions.deny).toEqual(expect.arrayContaining(["Read(./.env)", "Read(./.env.*)", "Read(.env*)"]));
  });

  it("denies the destructive git and shell commands", () => {
    expect(settings.permissions.deny).toEqual(
      expect.arrayContaining(["Bash(git push --force*)", "Bash(git push -f*)", "Bash(git reset --hard*)", "Bash(git stash)", "Bash(git stash *)", "Bash(git branch -D*)", "Bash(rm -rf*)"]),
    );
  });

  it("asks before any push", () => {
    expect(settings.permissions.ask).toContain("Bash(git push*)");
  });

  it("keeps the rules in CLAUDE.md, starting with the handoff", () => {
    const rules = readFileSync("CLAUDE.md", "utf8");
    expect(rules).toContain("Read docs/HANDOFF.md first");
    for (let n = 1; n <= 10; n++) expect(rules).toMatch(new RegExp(`^${n}\\. `, "m"));
    for (const host of ["api.peopledatalabs.com", "api.hunter.io", "api.apollo.io", "api.groq.com"]) expect(rules).toContain(host);
  });

  it("keeps env files out of git", () => {
    const ignored = readFileSync(".gitignore", "utf8").split("\n");
    expect(ignored).toEqual(expect.arrayContaining([".env*", "/node_modules", "/.next/", "/playwright-report/", "/test-results/", "/data/"]));
  });
});
