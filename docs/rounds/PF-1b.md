# PF-1b — Publish to GitHub (small round, one lane)

Branch: stay on `pf-1-foundation`. Do not start PF-2.

## Tasks

1. The reviewer added three things to the working tree. Check them, keep them, and commit them as `PF-1b: round files and builder permissions`:
   - `.claude/commands/next-round.md` (the `/next-round` command),
   - `docs/rounds/` (this file and README.md),
   - `.claude/settings.json`: an `allow` list for routine, safe commands and `defaultMode: acceptEdits`. The deny and ask lists are unchanged.
   Add a test in `tests/claudeGuards.test.ts` that the allow list never contains `git push`, `rm`, `curl`, `wget`, any `.env` path, or `npm install`/`npm i`, and that every deny rule from PF-1 is still present. Run `npm run verify` before committing.
2. Add the remote: `git remote add origin https://github.com/kashyap1551/pipefinch.git` (the repo exists, private, empty).
3. Push `main`, then `pf-1-foundation`, each with `-u`. Pushing asks the owner for permission; that is expected. If GitHub refuses because of the token's `workflow` permission (it happened in Career Co-pilot), do not retry and do not change the workflow file: stop and put the exact error line in the report.
4. Update docs/HANDOFF.md (START HERE: remote added, what was pushed) and add a dated line to docs/DECISIONS.md ("2026-12-03 — Rounds run from docs/rounds via /next-round; builder allow list added").

## Report → docs/rounds/PF-1b-REPORT.md

- Status line: branch, HEAD, verify summary.
- Push result for each branch (pushed / refused + exact error line).
- Anything in the allow list you think is too broad (say which entry and why).
Then stop.
