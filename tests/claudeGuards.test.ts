import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const settings = JSON.parse(readFileSync(".claude/settings.json", "utf8")) as { permissions: { deny: string[]; ask: string[]; allow: string[] } };

/** The deny list as PF-1 committed it. Rules may be added; none of these may be dropped. */
const PF1_DENY = [
  "Read(./.env)",
  "Read(./.env.*)",
  "Read(.env*)",
  "Read(**/.env*)",
  "Bash(cat *.env*)",
  "Bash(grep *.env*)",
  "Bash(head *.env*)",
  "Bash(tail *.env*)",
  "Bash(less *.env*)",
  "Bash(source *.env*)",
  "Bash(git push --force*)",
  "Bash(git push * --force*)",
  "Bash(git push -f*)",
  "Bash(git push * -f*)",
  "Bash(git push * +*)",
  "Bash(git push --delete*)",
  "Bash(git push * --delete*)",
  "Bash(git reset --hard*)",
  "Bash(git reset * --hard*)",
  "Bash(git stash)",
  "Bash(git stash *)",
  "Bash(git checkout .)",
  "Bash(git checkout -- *)",
  "Bash(git checkout * -- *)",
  "Bash(git branch -d*)",
  "Bash(git branch -D*)",
  "Bash(git branch * -d *)",
  "Bash(git branch * -D *)",
  "Bash(git branch --delete*)",
  "Bash(git clean*)",
  "Bash(rm -rf*)",
  "Bash(rm -fr*)",
  "Bash(rm * -rf*)",
  "Edit(~/Desktop/career-copilot-auto/**)",
  "Edit(~/Desktop/career-copilot/**)",
];

/** True when a Bash allow rule would let this command run without asking (`*` stands for any text). */
function allows(rule: string, command: string): boolean {
  if (rule === "Bash") return true;
  const pattern = /^Bash\((.*)\)$/.exec(rule)?.[1]?.replace(/:\*$/, "*");
  if (pattern === undefined) return false;
  const literal = pattern.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`^${literal.join(".*")}$`).test(command);
}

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

  it("keeps every deny rule from PF-1", () => {
    expect(settings.permissions.deny).toEqual(expect.arrayContaining(PF1_DENY));
  });

  it("never names a push, a delete, a download, an env file or a package install in the allow list", () => {
    const forbidden = [/git push/, /\brm\b/, /\bcurl\b/, /\bwget\b/, /\.env/, /\bnpm (install|i)\b/];
    expect(settings.permissions.allow.length).toBeGreaterThan(0);
    expect(settings.permissions.allow.filter((rule) => forbidden.some((word) => word.test(rule)))).toEqual([]);
  });

  it("has no allow rule wide enough to cover those commands", () => {
    expect(allows("Bash(git *)", "git push origin main")).toBe(true);
    expect(allows("Bash(npm:*)", "npm install left-pad")).toBe(true);
    const commands = ["git push", "git push origin main", "rm notes.txt", "curl https://example.com", "wget https://example.com", "npm install", "npm install left-pad", "npm i left-pad"];
    for (const command of commands) expect(settings.permissions.allow.filter((rule) => allows(rule, command)), command).toEqual([]);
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
