# Handoff

Rewritten 16 December 2026. Older text: docs/HANDOFF-HISTORY.md. Read CLAUDE.md first.

## Where things are

- **`main` (6462247) holds everything up to PF-93** (PR #58). The live site deploys from `main` only.
- **Current branch: `pf-94-handoff`** = `main` + this file. Open a pull request; the owner merges. Old `pf-*` branches are history; do not delete.
- Ignore modified `screenshots/pf-64/*`; do not commit.
- Last checks: verify green; browser 448 passed, 0 failed.

## Done (15 to 16 December)

- PF-85: more reasons to call count; paid run 6 of 6.
- PF-86: seller's walk, 16 issues, top 5 fixed.
- PF-87: CSV vs HubSpot and Pipedrive rules, 2 faults fixed.
- PF-88: meaning check built, **off**, never run on a real model.
- PF-89: every number traced, 4 fixed.
- PF-90: user test kit (private/). PF-91: quality sweep.
- PF-92: main merged into the night branch.
- PF-93: words approved by the reviewer (an AI) at the owner's request; nothing DRAFT.
- PF-94: private case study updated (DRAFT), private/DEMO-SCRIPT.md, this handoff.

## Waiting

- **Owner:** (1) import the demo's HubSpot and Pipedrive CSV into free accounts (docs/MORNING.md); (2) the paid meaning-check run: `npm run pf88` (free dry run), then `PF88_GO=yes npm run pf88` (about US$0.001, cap US$0.05), typed only by him; (3) user test with real sellers (private/USER-TEST-*.md).
- **Reviewer:** read private/CASE-STUDY-SITE.md and private/DEMO-SCRIPT.md; rule on the PF-88 result.
- **Builder:** if PF-88 gets 18 of 20 right with no false "supports", a round to turn on `MEANING_CHECK_ENABLED` (the owner sets it). Open issues: docs/rounds/PF-86-issues.md.

**Next round: PF-95.**

## Standing rules

- No paid or real provider call without the owner's go word for that exact run. Tests run offline.
- Never open any `.env*` file, ask for a key, or type the access code.
- Commit as `257561071+kashyap1551@users.noreply.github.com`, message starts `PF-95:`, only when `npm run verify` is green.
- No force-push, branch deletion, `git reset --hard`, `git stash`, `git clean` or `sed -i`. Chain with `&&`.
- Words stay DRAFT until approved (the owner, or the reviewer at his request); rows in docs/WORDING.md.
- Each round: docs/rounds/ file with pass bars first, tests first, never change a test to pass, a line in docs/DECISIONS.md, an honest report.
- Not verify during a browser run (`npm run e2e`).
- Never write in Career Co-pilot. Owner is not a coder: plain words, short reports.
