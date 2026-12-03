# Handoff

## START HERE

- **Branch:** `pf-3-icp` (made from `pf-2r-review`).
- **GitHub:** https://github.com/kashyap1551/pipefinch.git, **public**. `pf-2r-review` was pushed in PF-3 for the reviewer's pull request. **`pf-3-icp` is not pushed.**
- **Last work commit:** f40adcf "PF-3". The PF-3 report and this file are committed right after it.
- **State on 2026-12-03:** PF-3 done. `npm run verify` green (tsc, lint 0 errors 0 warnings, 576 tests, build). `npm run e2e` green (1280×800 and 390×844, no accessibility violation). No lead, email or AI provider has ever been called.
- **Next:** the owner reads docs/rounds/PF-3-REPORT.md, approves the instruction text and settles the scoring rules; then the first real AI run, with the owner's go. Rounds are run with `/next-round`.

## Done

- App scaffold: Next.js 16.5.0, TypeScript strict, Tailwind 4.
- Safety: CLAUDE.md rules, .claude/settings.json rules, `npm run verify`, CI file (runs on GitHub since the PF-1c push; first result not read yet), tests with a cleared environment and blocked network.
- Core: lead record, confirmed profile (may say "any industry"), PDL search and Hunter modules, daily caps, kill switches, invented fixtures.
- Ranking with checkable reasons (lib/ranking, docs/RANKING.md). Where a record states no role or level, they may be read from the job title.
- Switches: `DATA_ENABLED`, `AI_ENABLED`, `OWN_KEYS_ENABLED`. The access code needs at least 24 characters (instrumentation.ts).
- Live data runs only on the owner's machine; the public deployment is demo only.
- Search: `findLeads` (lib/search) and `POST /api/search`. Email: `unlockEmail` (lib/email) and `POST /api/email`. Both behind `DATA_ENABLED`, the access code and the caps; the only sender for these two providers is lib/net/send.ts.
- Customer profile: `proposeIcp` (lib/icp/propose.ts) and `POST /api/profile`, behind `AI_ENABLED`; the AI is reached through lib/ai. Instruction text in docs/wording/ICP-INSTRUCTIONS.md (DRAFT, hash pinned in tests/aiModel.test.ts).
- Pages: `/` (invented leads against a fixed profile) and `/profile` (description or example → checked, editable profile → ranked leads).
- Eval: `npm run eval:icp -- --dry` on saved answers (fixtures/groq); a real run needs `ICP_EVAL_GO=yes` from the owner.
- CSV import and export (lib/csv).

## Not built yet

- No email lookup button; no screen imports or downloads a CSV; the profile page sends no access code, so it shows demo leads only.
- The AI route has no access code and no daily limit: keep `AI_ENABLED` off in public.
- A lasting, shared store for the cap counter (it is in memory now).
- No email drafts, no Apollo, no settings page, no email verifier route.

## Next (docs/PLAN.md)

Results and unlock screens, email drafts.

## Waiting for the owner

- Approve or change the AI instruction text, and decide the open scoring points (docs/rounds/PF-3-REPORT.md, "Needs you").
- Check that the example env file names `AI_ENABLED`, `GROQ_API_KEY` and optionally `GROQ_MODEL` (the builder may not open it).
- Make sure the access code in `.env.local`, if set, has at least 24 characters.
- Send HubSpot's list of Industry options; until then HubSpot's "Industry" column is almost always empty.
- Look at the first automatic check results (GitHub → Actions).
- Approve or change the DRAFT sentences in docs/WORDING.md, the rules and word table in docs/RANKING.md, and docs/quality/TEST-BUSINESSES.md.
- Points to settle on the first approved live call: docs/DECISIONS.md, "Unclear in the docs". CSV imports are untested in HubSpot, Pipedrive and Apollo.

## Good to know

- First browser test on a new machine: `npm run e2e:install`.
- Test server uses port 3200.
- The deny rules refuse any command that names an env file, even to leave it out.
