# Handoff

## START HERE

- **Branch:** `pf-2n-core` (made from `pf-1-foundation`; `main` holds only the clean scaffold).
- **GitHub:** https://github.com/kashyap1551/pipefinch.git, **public**. All three branches are pushed (PF-1c). Commits use GitHub's noreply address.
- **Last work commit:** 483a0d7 "PF-1c". The PF-1c report and this file are committed right after it.
- **State on 2026-12-03:** PF-1c done. `npm run verify` green (tsc, lint 0 errors 0 warnings, 307 tests, build). `npm run e2e` last green in PF-2N (1280×800 and 390×844, no accessibility violation). No provider API has ever been called.
- **Next:** PF-2R (docs/rounds/PF-2R.md). **PF-3 needs a fix first:** it reads `~/Desktop/career-copilot`, which CLAUDE.md rule 8 forbids. Rounds are run with `/next-round`.

## Done

- App scaffold: Next.js 16.5.0, TypeScript strict, Tailwind 4.
- Safety: CLAUDE.md rules, .claude/settings.json rules, `npm run verify`, CI file (runs on GitHub since the PF-1c push; first result not read yet), tests with a cleared environment and blocked network.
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

- Look at the first automatic check results (GitHub → Actions).
- Approve or change the DRAFT sentences in docs/WORDING.md and the rule in docs/RANKING.md.
- Points to settle on the first approved live call: docs/DECISIONS.md, "Unclear in the docs".

## Good to know

- First browser test on a new machine: `npm run e2e:install`.
- Test server uses port 3200.
- The deny rules refuse any command that names an env file, even to leave it out.
