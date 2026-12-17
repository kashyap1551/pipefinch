# Handoff

Rewritten 17 December 2026 (PF-99). Older text: docs/HANDOFF-HISTORY.md. Read CLAUDE.md first.

## Where things are

- **`main` (d418201) holds everything up to PF-97** (PR #62). The live site deploys from `main` only.
- **`pf-98-polish`** (PF-98, pushed, no pull request yet): the "Still being built" line in every footer and under "Try the demo"; one access-code sentence wherever the code is asked for or mentioned; the first page's two paths (Try the demo, Find leads with "Needs the access code").
- **`pf-99-docs`** = `pf-98-polish` + this file, the README brought up to date, new README pictures. Open the pull requests in order (PF-98, then PF-99); the owner merges. Old `pf-*` branches are history; do not delete.
- Ignore modified `screenshots/pf-64/*`; do not commit.
- Last checks (17 December): verify green (137 files, 3,211 tests); browser 467 passed, 23 skipped; one webkit test timed out under load and passed alone.

## Done (since the last handoff)

- PF-95: the meaning check was run once (19 of 20 right, no false "supports"); it stays **off** until the owner sets `MEANING_CHECK_ENABLED` in Vercel (steps in docs/MORNING.md).
- PF-96: HubSpot and Pipedrive import notes fixed after the owner's real imports.
- PF-97: first email greets by first name and starts from a found reason (when there is one); plain names for record fields on screen; the outreach count says what it counts; footer line and the access-code line; the paid check of the new instructions is **prepared, not run**.
- PF-98: see above. PF-99: README, this file, private/INTERVIEW-NOTES.md (git ignores it).

## Waiting

- **Owner:** (1) the paid PF-97 check: `npm run pf97` (free dry run), then `PF97_GO=yes npm run pf97` (about US$0.004, cap US$0.20); rate `private/pf97/SHEET-to-rate.md` blind, then open KEY.md. It decides whether the new instruction text is kept and whether the 33 prepared demo drafts are regenerated. (2) Approve or change the DRAFT words: docs/WORDS-TO-APPROVE.md. (3) Turn on `MEANING_CHECK_ENABLED` if wanted. (4) Import the CSV files again into HubSpot and Pipedrive (the two renamed columns). (5) Read private/INTERVIEW-NOTES.md before interviews.
- **Builder, only after the paid check:** regenerate the prepared drafts if the owner chooses the new ones (the old "Dear Taylor Example" draft still shows until then).
- **Open issues:** docs/rounds/PF-86-issues.md. Nobody outside the project has used the app; the user test kit is in private/ and has not been run.

**Next round: the owner decides** after the paid check and the word approvals.

## Standing rules

- No paid or real provider call without the owner's go word for that exact run (`PF97_GO=yes` and the like are the owner's to type). Tests run offline.
- Never open any `.env*` file, ask for a key, or type the access code.
- Commit as `257561071+kashyap1551@users.noreply.github.com`, message starts with the round name, only when `npm run verify` is green.
- No force-push, branch deletion, `git reset --hard`, `git stash`, `git clean` or `sed -i`. Chain with `&&`.
- Words stay DRAFT until approved (the owner, or the reviewer at his request); rows in docs/WORDING.md.
- Each round: docs/rounds/ file with pass bars first, tests first, never change a test to pass, a line in docs/DECISIONS.md, an honest report.
- Not verify during a browser run (`npm run e2e`). If port 3200 is taken, `PF_E2E_PORT=3201 npm run e2e`.
- Never write in Career Co-pilot. Owner is not a coder: plain words, short reports.
