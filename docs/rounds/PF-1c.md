# PF-1c — Private commit email, tighter permissions, push (owner present)

Decided 2026-12-03 (reviewer, with the owner's privacy preference): **option A**, every commit signed with GitHub's noreply address `257561071+kashyap1551@users.noreply.github.com`. Nothing is on GitHub yet, so rewriting local history needs no force-push. The repo is now **public**.

Rewritten after PF-2N: three local branches share the same 5 old commits (main ← pf-1-foundation ← pf-2n-core). Only those 5 carry the personal address; everything from ad97aac on already uses the noreply address (set in .git/config).

## Tasks

0. The working tree holds reviewer files (settings.json, round files, docs/drafts/). `git rebase` needs a clean tree, so first run `npm run verify`, then commit them on `pf-2n-core` as `PF-1c: reviewer files` (plain commit; it gets re-signed in step 2 like the rest).
1. Check `git config user.email` is the noreply address (do not change global config).
2. **Re-sign the whole history once, on the longest branch:** on `pf-2n-core` run `git rebase --root --exec "git commit --amend --no-edit --reset-author"` (asks the owner; expected). Messages stay unchanged.
3. **Move the two shorter branches** to the rewritten equivalents (match by commit subject, print old → new):
   - `git branch -f pf-1-foundation <new hash of "PF-2N: reviewer files (permissions, PF-1c round)">`
   - `git branch -f main <new hash of "PF-1: clean Next.js 16.5.0 scaffold (create-next-app)">`
4. Check with `git log --format='%h %ae %s' --all` that **no commit on any branch** carries another address. Put the output in the report.
5. **Permissions:** the reviewer tightened `.claude/settings.json` earlier (already committed in ad97aac) and has now added three documentation domains for CSV column checks (knowledge.hubspot.com, support.pipedrive.com, knowledge.apollo.io). Check the rules against https://code.claude.com/docs/en/permissions (precedence deny > ask > allow; whether `acceptEdits` still prompts for an `ask` rule). Pin them in `tests/claudeGuards.test.ts`. Fix anything that doesn't do what it says; report changes.
6. Update commit hashes quoted in docs/HANDOFF.md, docs/DECISIONS.md and the round reports; add dated lines: "2026-12-03 — Commits use GitHub's noreply address; history re-signed before the first push." and "2026-12-03 — Repository is public."
7. `npm run verify` green → commit `PF-1c: noreply email, tighter permissions` on `pf-2n-core`.
8. **Push** `main`, `pf-1-foundation`, `pf-2n-core`, each with `-u` (asks the owner). If GitHub refuses, stop and paste the exact error lines; do not retry another way.

## Report → docs/rounds/PF-1c-REPORT.md
Status line (branch, HEAD, verify), old → new hashes for the three branch tips, the author check, permission changes and doc findings, push result per branch. Then stop.
