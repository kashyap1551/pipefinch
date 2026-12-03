# PF-1c — Private commit email, tighter permissions, push (small round, one lane)

Decided by the reviewer with the owner's privacy preference (2026-12-03): **option A**, sign with GitHub's private noreply address. Nothing is on GitHub yet, so rewriting local history needs no force-push.

## Tasks

1. **Commit email (this repo only):** `git config user.email "257561071+kashyap1551@users.noreply.github.com"` (keep user.name "Chinmay"). Do not change the global git config.
2. **Re-sign every existing commit** on both branches with that address, keeping messages unchanged:
   - On `pf-1-foundation`: `git rebase --root --exec "git commit --amend --no-edit --reset-author"` (asks the owner; that is expected).
   - Point `main` at the new root commit (the new scaffold commit) with `git branch -f main <new root hash>`.
   - Check with `git log --format='%h %ae %s' --all` that no commit carries any other address. Put that check's output (hash, address, subject) in the report.
3. **Permissions:** the reviewer tightened `.claude/settings.json` from your PF-1b list (narrower `git diff`, `git fetch`, `ls`; denied `git diff --no-index`, `git difftool`, `git switch -f/--discard-changes/-C`, `git add -f/--force`, `git fetch --upload-pack`; ask for `rm`, `rmdir`, `sed`, `git commit --amend`). Check it against https://code.claude.com/docs/en/permissions (precedence deny > ask > allow, and whether `acceptEdits` still prompts for an `ask` rule). Extend `tests/claudeGuards.test.ts` to pin these. Fix anything that doesn't do what it says; report what you changed.
4. Update the commit hashes quoted in docs/HANDOFF.md and docs/DECISIONS.md; add a dated decision line: "2026-12-03 — Commits use GitHub's noreply address (owner's privacy); history re-signed before the first push."
5. `npm run verify` green → commit as `PF-1c: noreply email, tighter permissions`.
6. **Push** `main`, then `pf-1-foundation`, each with `-u` (asks the owner). If GitHub refuses, stop and paste the exact error lines in the report; do not retry another way.

## Report → docs/rounds/PF-1c-REPORT.md

Status line (branch, HEAD, verify), the author-address check, the permission changes and doc findings, push result per branch. Then stop.
