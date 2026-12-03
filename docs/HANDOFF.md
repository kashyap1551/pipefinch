# Handoff

## START HERE

- **Branch:** `pf-1-foundation` (`main` holds only the clean scaffold, f216a1b). No GitHub remote. Nothing pushed.
- **Last code commit:** 70a14f4 "PF-1: foundation". This file was committed right after it.
- **State on 2026-12-03:** round PF-1 done. `npm run verify` green (tsc, lint 0 errors 0 warnings, 140 tests, build). `npm run e2e` green at 1280×800 and 390×844. No provider API has ever been called.
- **Next:** the owner and the reviewer check the PF-1 report. Do not start PF-2 without a new prompt.

## Done

- App scaffold: Next.js 16.5.0, TypeScript strict, Tailwind 4.
- Safety: CLAUDE.md rules, .claude/settings.json deny rules, `npm run verify`, CI file (not running anywhere yet), tests with a cleared environment and blocked network, browser smoke test with accessibility scan.
- Core: lead record (lib/leads), confirmed profile (lib/icp), PDL search request and parser, Hunter finder and verifier (lib/providers), daily caps (lib/limits), kill switches (lib/config), invented fixtures.
- Demo mode: 20 invented leads at 5 invented companies; placeholder home page.

## Not built yet

- Nothing sends a request to a provider. Builders and parsers exist; the sender does not. When it does, it must sit behind `loadLeads` (lib/leads/source.ts) and reserve from the caps first.
- No storage for the cap counter (`UsageStore` is only an interface).
- No AI, no Apollo, no ranking, no CSV, no settings page.

## Next (docs/PLAN.md, Day 2)

ICP builder and search.

## Waiting for the owner

- Approve or change the DRAFT sentences in docs/WORDING.md.
- Points to settle on the first approved live call: docs/DECISIONS.md, "Unclear in the docs".

## Good to know

- First browser test on a new machine: `npm run e2e:install`.
- Test server uses port 3200.
- The deny rules refuse any command that names an env file, even to leave it out.
