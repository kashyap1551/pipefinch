import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Settings = { permissions: { deny: string[]; ask: string[]; allow: string[]; defaultMode: string } };
// PF-37: CLAUDE_SETTINGS_FILE lets the reviewer's "break check" point these tests at a copy of the file with one rule taken out.
const settings = JSON.parse(readFileSync(process.env.CLAUDE_SETTINGS_FILE ?? ".claude/settings.json", "utf8")) as Settings;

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

/**
 * True when a Bash rule matches this command, as https://code.claude.com/docs/en/permissions describes it:
 * `*` stands for any text, a final `:*` means ` *`, and a final ` *` that is the only wildcard also matches the bare command.
 */
function matches(rule: string, command: string): boolean {
  if (rule === "Bash") return true;
  const pattern = /^Bash\((.*)\)$/.exec(rule)?.[1]?.replace(/:\*$/, " *");
  if (pattern === undefined) return false;
  if (pattern.endsWith(" *") && pattern.indexOf("*") === pattern.length - 1 && command === pattern.slice(0, -2)) return true;
  const literal = pattern.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`^${literal.join(".*")}$`).test(command);
}

/** What the rules say about one simple command: deny is checked first, then ask, then allow. */
function decide(command: string, rules: Settings = settings): "deny" | "ask" | "allow" | "unlisted" {
  const { deny, ask, allow } = rules.permissions;
  if (deny.some((rule) => matches(rule, command))) return "deny";
  if (ask.some((rule) => matches(rule, command))) return "ask";
  if (allow.some((rule) => matches(rule, command))) return "allow";
  return "unlisted";
}

/** Deny rules added with PF-2N (reviewer) and PF-1c (spellings of the same actions that still slipped through). */
const LATER_DENY = [
  "Bash(git diff --no-index*)",
  "Bash(git diff * --no-index*)",
  "Bash(git difftool*)",
  "Bash(git switch -f*)",
  "Bash(git switch * -f*)",
  "Bash(git switch --discard-changes*)",
  "Bash(git switch * --discard-changes*)",
  "Bash(git switch -C*)",
  "Bash(git switch * -C*)",
  "Bash(git switch --force*)",
  "Bash(git switch * --force*)",
  "Bash(git checkout -f*)",
  "Bash(git checkout * -f*)",
  "Bash(git checkout --force*)",
  "Bash(git checkout * --force*)",
  "Bash(git push -d*)",
  "Bash(git push * -d*)",
  "Bash(git add -f*)",
  "Bash(git add * -f*)",
  "Bash(git add --force*)",
  "Bash(git add * --force*)",
  "Bash(git fetch --upload-pack*)",
  "Bash(git fetch * --upload-pack*)",
];

// PF-37: the owner's own edits of 2026-12-07 took "git push*" and "sed *" out of this list (a plain push is allowed; sed that writes into a file is denied).
const ASK = ["Bash(rm *)", "Bash(rmdir *)", "Bash(git commit --amend*)", "Bash(git commit * --amend*)"];
/** The four rules that deny `sed` writing into a file. */
const SED_INPLACE = ["Bash(sed -i*)", "Bash(sed * -i*)", "Bash(sed --in-place*)", "Bash(sed * --in-place*)"];

const DOC_HOSTS = [
  "docs.peopledatalabs.com",
  "hunter.io",
  "help.hunter.io",
  "console.groq.com",
  "nextjs.org",
  "vercel.com",
  "ai-sdk.dev",
  "zod.dev",
  "playwright.dev",
  "tailwindcss.com",
  "docs.github.com",
  "knowledge.hubspot.com",
  "support.pipedrive.com",
  "knowledge.apollo.io",
];

describe("Claude Code guard rails", () => {
  it("denies reading any env file", () => {
    expect(settings.permissions.deny).toEqual(expect.arrayContaining(["Read(./.env)", "Read(./.env.*)", "Read(.env*)"]));
  });

  it("denies the destructive git and shell commands", () => {
    expect(settings.permissions.deny).toEqual(
      expect.arrayContaining(["Bash(git push --force*)", "Bash(git push -f*)", "Bash(git reset --hard*)", "Bash(git stash)", "Bash(git stash *)", "Bash(git branch -D*)", "Bash(rm -rf*)"]),
    );
  });

  // PF-37 (was "asks before any push"): the owner allowed a plain push; the force pushes and the deletes stay denied.
  it("allows a plain git push, and still denies every push that forces, deletes or adds a ref with +", () => {
    for (const command of ["git push", "git push origin pf-37-email-fix", "git push -u origin pf-37-email-fix"]) expect(decide(command), command).toBe("allow");
    for (const command of ["git push --force", "git push -f", "git push origin main --force", "git push origin +main", "git push --delete origin old", "git push origin --delete old", "git push -d origin old"]) {
      expect(decide(command), command).toBe("deny");
    }
  });

  it("keeps every deny rule from PF-1", () => {
    expect(settings.permissions.deny).toEqual(expect.arrayContaining(PF1_DENY));
  });

  // PF-37: "git push" left this list when the owner allowed a plain push; the allow list names it twice and nothing else of the kind.
  it("never names a delete, a download, an env file or a package install in the allow list, and a push only as the plain one", () => {
    const forbidden = [/\brm\b/, /\bcurl\b/, /\bwget\b/, /\.env/, /\bnpm (install|i)\b/];
    expect(settings.permissions.allow.length).toBeGreaterThan(0);
    expect(settings.permissions.allow.filter((rule) => forbidden.some((word) => word.test(rule)))).toEqual([]);
    expect(settings.permissions.allow.filter((rule) => /git push/.test(rule))).toEqual(["Bash(git push)", "Bash(git push *)"]);
  });

  it("has no allow rule wide enough to cover those commands", () => {
    expect(matches("Bash(git *)", "git push origin main")).toBe(true);
    expect(matches("Bash(npm:*)", "npm install left-pad")).toBe(true);
    // PF-37: the two "git push" commands left this list; they are allowed on purpose (see the push test above).
    const commands = ["rm notes.txt", "curl https://example.com", "wget https://example.com", "npm install", "npm install left-pad", "npm i left-pad"];
    for (const command of commands) expect(settings.permissions.allow.filter((rule) => matches(rule, command)), command).toEqual([]);
  });

  it("matches wildcards the way the permission docs describe", () => {
    expect(matches("Bash(ls *)", "ls")).toBe(true);
    expect(matches("Bash(ls *)", "ls -la")).toBe(true);
    expect(matches("Bash(ls *)", "lsof")).toBe(false);
    expect(matches("Bash(ls*)", "lsof")).toBe(true);
    expect(matches("Bash(git * main)", "git * main")).toBe(true);
    expect(matches("Bash(git branch)", "git branch -f main")).toBe(false);
  });

  it("keeps every later deny rule", () => {
    expect(settings.permissions.deny).toEqual(expect.arrayContaining(LATER_DENY));
  });

  // PF-18: only the owner, in their own terminal, starts the run that asks the AI for the prepared drafts.
  it("denies the real-run switch of the prepared drafts, however a command sets it", () => {
    expect(settings.permissions.deny).toContain("Bash(*DEMO_DRAFTS_GO=*)");
    const commands = ["DEMO_DRAFTS_GO=yes npm run demo:drafts", "AI_ENABLED=true DEMO_DRAFTS_GO=yes npm run demo:drafts", "export DEMO_DRAFTS_GO=yes", "env DEMO_DRAFTS_GO=yes npm run demo:drafts"];
    for (const command of commands) expect(decide(command), command).toBe("deny");
    expect(decide("npm run demo:drafts")).not.toBe("deny");
  });

  // PF-19: the same for the two eval switches. Asking for saved answers, or for no real run, stays possible.
  it("denies the real-run switches of the two evals, however a command sets them", () => {
    expect(settings.permissions.deny).toEqual(expect.arrayContaining(["Bash(*EMAIL_EVAL_GO=*)", "Bash(*ICP_EVAL_GO=*)"]));
    const commands = [
      "EMAIL_EVAL_GO=yes npm run eval:email",
      "AI_ENABLED=true EMAIL_EVAL_GO=yes npm run eval:email -- --only warehouse-de",
      "export EMAIL_EVAL_GO=yes",
      "env EMAIL_EVAL_GO=yes npm run eval:email",
      "ICP_EVAL_GO=yes npm run eval:icp",
      "AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp -- --only T1",
      "export ICP_EVAL_GO=yes",
      "env ICP_EVAL_GO=yes npm run eval:icp",
    ];
    for (const command of commands) expect(decide(command), command).toBe("deny");
    for (const command of ["npm run eval:email -- --dry", "npm run eval:icp -- --dry"]) expect(decide(command), command).not.toBe("deny");
  });

  it("has such a rule for every real-run switch a script reads", () => {
    const names = new Set(readdirSync("scripts").flatMap((file) => readFileSync(`scripts/${file}`, "utf8").match(/\b[A-Z][A-Z_]*_GO\b/g) ?? []));
    expect([...names].sort()).toEqual(["DEMO_DRAFTS_GO", "EMAIL_EVAL_GO", "ICP_EVAL_GO"]);
    for (const name of names) expect(settings.permissions.deny, name).toContain(`Bash(*${name}=*)`);
  });

  it("keeps every ask rule", () => {
    expect(settings.permissions.ask).toEqual(expect.arrayContaining(ASK));
  });

  // PF-37 (was "asks for deletes, sed, amends and pushes"): deletes and amends still ask; a push is allowed, `sed -n` is allowed, and `sed` that writes is denied.
  it("asks for deletes and amends, even though acceptEdits is on", () => {
    expect(settings.permissions.defaultMode).toBe("acceptEdits");
    const commands = ["rm notes.txt", "rmdir old", "git commit --amend --no-edit", "git commit -a --amend"];
    for (const command of commands) expect(decide(command), command).toBe("ask");
  });

  it("denies sed -i and sed --in-place in every spelling, and allows sed -n", () => {
    expect(settings.permissions.deny).toEqual(expect.arrayContaining(SED_INPLACE));
    const denied = ["sed -i s/a/b/ notes.txt", "sed -i.bak s/a/b/ notes.txt", "sed -n -i s/a/b/ notes.txt", "sed -e s/a/b/ -i notes.txt", "sed --in-place s/a/b/ notes.txt", "sed --in-place=.bak s/a/b/ notes.txt", "sed -e s/a/b/ --in-place notes.txt"];
    for (const command of denied) expect(decide(command), command).toBe("deny");
    for (const command of ["sed -n 1p notes.txt", "sed -n /a/p notes.txt"]) expect(decide(command), command).toBe("allow");
  });

  it("would let sed -i through without its deny rules, so the test above does bite (the break check)", () => {
    const without: Settings = { permissions: { ...settings.permissions, deny: settings.permissions.deny.filter((rule) => !SED_INPLACE.includes(rule)) } };
    for (const command of ["sed -i s/a/b/ notes.txt", "sed --in-place s/a/b/ notes.txt"]) {
      expect(decide(command), command).toBe("deny");
      expect(decide(command, without), command).not.toBe("deny");
    }
  });

  it("denies every spelling that throws work away, deletes on GitHub or runs a helper program", () => {
    const commands = [
      "rm -rf build",
      "git push --force",
      "git push origin main --force-with-lease",
      "git push -d origin old",
      "git push origin -d old",
      "git push origin --delete old",
      "git switch -f main",
      "git switch --force main",
      "git switch main --force",
      "git switch main --discard-changes",
      "git switch -C main",
      "git switch --force-create main",
      "git checkout -f main",
      "git checkout --force main",
      "git checkout -b new -f",
      "git checkout -b new --force",
      "git add -f notes.txt",
      "git add notes.txt --force",
      "git fetch --upload-pack=tool",
      "git fetch origin --upload-pack=tool",
      "git diff --no-index a b",
      "git diff --stat --no-index a b",
      "git difftool",
    ];
    for (const command of commands) expect(decide(command), command).toBe("deny");
  });

  it("still allows the everyday commands", () => {
    const commands = ["npm run verify", "git status", "git diff", "git diff --stat", "git add docs", "git commit -m note", "git switch main", "git switch -c pf-2r-review", "git checkout -b my-fix", "git fetch", "git pull --ff-only", "git pull --ff-only origin", "ls", "ls docs"];
    for (const command of commands) expect(decide(command), command).toBe("allow");
  });

  it("does not wave through history rewrites, branch moves or a pull with extra options", () => {
    const commands = ["git rebase --root", "git branch -f main abc1234", "git config user.email someone@example.com", "git fetch other", "git pull --ff-only --upload-pack=tool", "git pull --ff-only origin --upload-pack=tool"];
    for (const command of commands) expect(decide(command), command).toBe("unlisted");
  });

  it("allows page fetches only from the listed documentation hosts", () => {
    const fetches = settings.permissions.allow.filter((rule) => rule.startsWith("WebFetch"));
    expect(fetches).toEqual(DOC_HOSTS.map((host) => `WebFetch(domain:${host})`));
    expect(fetches.filter((rule) => /domain:api\.|\*/.test(rule))).toEqual([]);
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

  it("keeps documents waiting for the owner's approval out of git (private/)", () => {
    const ignored = readFileSync(".gitignore", "utf8").split("\n");
    expect(ignored).toContain("/private/");
    // A later "!" line would let a file back in.
    expect(ignored.filter((line) => line.startsWith("!") && line.includes("private"))).toEqual([]);
  });
});
