# Handoff

## START HERE

- **Branch:** `pf-2n-core` (made from `pf-1-foundation`; `main` holds only the clean scaffold).
- **GitHub:** remote `origin` = https://github.com/kashyap1551/pipefinch.git. **Nothing is pushed.**
- **Last code commit:** b8ec584 "PF-2N F". The PF-2N report and this file are committed right after it.
- **State on 2026-12-03:** night round PF-2N done, parts A–F. `npm run verify` green (tsc, lint 0 errors 0 warnings, 299 tests, build). `npm run e2e` green (1280×800 and 390×844, no accessibility violation). No provider API has ever been called.
- **Next:** the reviewer reads docs/rounds/PF-2N-REPORT.md. **PF-1c (re-sign and push) is still open and must be adjusted first:** it predates `pf-2n-core`, which sits on the old commits. Rounds are run with `/next-round`.

## Done

- App scaffold: Next.js 16.5.0, TypeScript strict, Tailwind 4.
- Safety: CLAUDE.md rules, .claude/settings.json rules, `npm run verify`, CI file (not running anywhere yet), tests with a cleared environment and blocked network.
- Core: lead record, confirmed profile, PDL search and Hunter modules, daily caps, kill switches, invented fixtures.
- Ranking with checkable reasons (lib/ranking, docs/RANKING.md).
- Search: `findLeads` (lib/search) and `POST /api/search`. Email: `unlockEmail` (lib/email) and `POST /api/email`. Both behind `DATA_ENABLED`, the access code and the caps; the only sender is lib/net/send.ts.
- CSV import and export (lib/csv).
- Home page: invented leads ranked against a fixed example profile, each with its reasons.

## Not built yet

- No screen calls the two API routes, and none imports or downloads a CSV.
- A lasting, shared store for the cap counter (it is in memory now).
- No AI, no Apollo, no settings page, no email verifier route.

## Next (docs/PLAN.md)

AI profile proposal, input and confirm screens, results and unlock screens.

## Waiting for the owner

- The "Needs the owner" list in docs/rounds/PF-2N-REPORT.md.
- Approve or change the DRAFT sentences in docs/WORDING.md and the rule in docs/RANKING.md.
- Points to settle on the first approved live call: docs/DECISIONS.md, "Unclear in the docs".

## Good to know

- First browser test on a new machine: `npm run e2e:install`.
- Test server uses port 3200.
- The deny rules refuse any command that names an env file, even to leave it out.
