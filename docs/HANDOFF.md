# Handoff

## START HERE

- **Branch:** `pf-2r-review` (made from `pf-2n-core`; `main` holds only the clean scaffold).
- **GitHub:** https://github.com/kashyap1551/pipefinch.git, **public**. `main`, `pf-1-foundation` and `pf-2n-core` were pushed in PF-1c. **`pf-2r-review` is not pushed.**
- **Last work commit:** a6d4b32 "PF-2R E". The PF-2R report and this file are committed right after it.
- **State on 2026-12-03:** PF-2R done. `npm run verify` green (tsc, lint 0 errors 0 warnings, 448 tests, build). `npm run e2e` green (1280×800 and 390×844, no accessibility violation). No lead, email or AI provider has ever been called.
- **Next:** PF-3 (docs/rounds/PF-3.md; needs the owner awake). Its fix to read `career-copilot-auto` is in the working tree but **not committed**. Rounds are run with `/next-round`.

## Done

- App scaffold: Next.js 16.5.0, TypeScript strict, Tailwind 4.
- Safety: CLAUDE.md rules, .claude/settings.json rules, `npm run verify`, CI file (runs on GitHub since the PF-1c push; first result not read yet), tests with a cleared environment and blocked network.
- Core: lead record, confirmed profile, PDL search and Hunter modules, daily caps, kill switches, invented fixtures.
- Ranking with checkable reasons (lib/ranking, docs/RANKING.md). Where a record states no role or level, they may be read from the job title.
- Switches: `DATA_ENABLED`, `AI_ENABLED`, `OWN_KEYS_ENABLED`. The access code needs at least 24 characters (instrumentation.ts).
- Live data runs only on the owner's machine; the public deployment is demo only.
- Search: `findLeads` (lib/search) and `POST /api/search`. Email: `unlockEmail` (lib/email) and `POST /api/email`. Both behind `DATA_ENABLED`, the access code and the caps; the only sender is lib/net/send.ts.
- CSV import and export (lib/csv).
- Home page: invented leads ranked against a fixed example profile, each with its reasons.

## Not built yet

- No screen calls the two API routes (there is no email lookup button), and none imports or downloads a CSV.
- A lasting, shared store for the cap counter (it is in memory now).
- No AI, no Apollo, no settings page, no email verifier route.

## Next (docs/PLAN.md)

AI profile proposal, input and confirm screens, results and unlock screens.

## Waiting for the owner

- Add `OWN_KEYS_ENABLED=` to the example env file (the builder may not open it).
- Make sure the access code in `.env.local`, if set, has at least 24 characters.
- Send HubSpot's list of Industry options; until then HubSpot's "Industry" column is almost always empty.
- Look at the first automatic check results (GitHub → Actions).
- Approve or change the DRAFT sentences in docs/WORDING.md and the rules and word table in docs/RANKING.md.
- Points to settle on the first approved live call: docs/DECISIONS.md, "Unclear in the docs". CSV imports are untested in HubSpot, Pipedrive and Apollo.

## Good to know

- First browser test on a new machine: `npm run e2e:install`.
- Test server uses port 3200.
- The deny rules refuse any command that names an env file, even to leave it out.
