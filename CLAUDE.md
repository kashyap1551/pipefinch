@AGENTS.md

# Pipefinch

**Read docs/HANDOFF.md first.** Decisions: docs/DECISIONS.md. Plan: docs/PLAN.md. Draft wording: docs/WORDING.md.

## What it is

A B2B sales workspace. The user describes their business in two sentences → AI proposes an ideal-customer profile (ICP) → the user confirms → the app searches a lead database, ranks leads with a rule written in code, and shows a checkable reason per lead (each reason names a field of the lead record) → the user picks leads → work email found → AI drafts a role-specific first email (EN/DE) → CSV export (HubSpot/Pipedrive columns). Emails are never sent automatically. AI does only two jobs (profile, email drafts); everything else is plain code.

The owner (Chinmay) is a product management student, not a coder: plain words, short reports, no code dumps. Claude in chat reviews each report and writes the next prompt. Build one round at a time and stop when it is done.

## The rules

1. Never read, print, cat, grep or open `.env`, `.env.local` or any `.env*` file. Never ask the owner to paste a key. Keys live only in `.env.local` (the owner writes it) and later in Vercel.
2. No real network calls to `api.peopledatalabs.com`, `api.hunter.io`, `api.apollo.io` or `api.groq.com` — not in code you run, not in tests, not in scripts — unless the owner types an explicit go in chat for that exact run. Tests run offline; `tests/setup/networkGuard.ts` fails any test that calls global `fetch` without a mock.
3. No real personal data anywhere in the repo. Fixtures and demo data are invented, using reserved example domains (example.com, example.org, example.net) and the reserved fakes jane.sample@example.com, recruiter@example.org, +49 30 0000000.
4. Verify every external fact (endpoint URL, auth header, parameter names, response field names, error codes, enum values) against the provider's official docs before coding it. Write each source URL into docs/DECISIONS.md next to what you took from it. If the docs are unclear, say so in the report; do not guess.
5. Tests first for logic. Never change a test's expectation to make code pass.
6. Git: no force-push, no branch deletion, no `git reset --hard`, no `git stash`, no `git checkout -- .`. Commit only when tsc, lint (0 errors), tests and build are green (`npm run verify`). Commit messages start with the round name (for example `PF-1:`) and end with the attribution lines from your system instructions.
7. Edit files with the Edit tool or a short Python script; never `sed -i`. Chain shell commands with `&&` only.
8. Career Co-pilot is a separate project. You may read files in `~/Desktop/career-copilot-auto` to copy patterns. Never write there, never run git or npm commands there, never touch `~/Desktop/career-copilot`.
9. Every scope change or decision gets a dated line in docs/DECISIONS.md.
10. User-facing sentences and AI instruction texts are drafts until the owner approves them; mark them DRAFT in docs/WORDING.md.
11. A document waiting for the owner's approval lives in `private/` (git ignores it) until he approves it in chat; only then may a round move it into `docs/`.

## Folders

- `app/` pages. `lib/leads/` the Lead record. `lib/icp/` the confirmed profile. `lib/providers/` PDL and Hunter request builders and response parsers (pure: no env, no network). `lib/limits/` daily caps. `lib/config/` kill switches. `lib/demo/` invented demo leads.
- `fixtures/` invented provider responses in the documented shapes. `tests/` Vitest. `e2e/` Playwright + axe. `scripts/` the verify command.

## Commands

- `npm run dev` · `npm run verify` (tsc, lint, test, build) · `npm test` · `npm run e2e` (first time: `npm run e2e:install`)

## Stack

- Next.js 16 (App Router), TypeScript strict, Tailwind 4, zod, Vitest, Playwright. Read `node_modules/next/dist/docs/` before writing Next code (AGENTS.md).
- Provider modules take the API key as a parameter. Nothing inside `lib/providers/` reads the environment.
- `DATA_ENABLED` and `AI_ENABLED` are off unless set to exactly `true`. With data off, the app uses demo data only.
