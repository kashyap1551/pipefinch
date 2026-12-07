# PF-43 report: the reading of the 32 new example emails, a check on the offer, and the read drafts in the demo

Branch `pf-43-demo-drafts-read`, made from `main` at `f85828b` (PR #31, PF-42, was merged). **No AI call, no provider call, nothing deployed.** `npm run verify` green (exit 0: tsc, lint 0 errors and 2 warnings, 2237 tests, build) and `npm run e2e` green (exit 0: 139 passed, 9 skipped). Pushed, not merged.

## Part B: the check, measured on the saved run

- **It refuses all 9 "No" drafts and none of the 23 the reviewer passed.** For the 23, the whole of today's checks says nothing against any of them.
- It reads the offer part only (the third paragraph of the five-part body). It refuses an offer that names an industry, a country or a company size of the profile, or an audience phrase ("mid-sized", "for / to … companies, firms, businesses", in German "für … Unternehmen / Firmen", "für den Mittelstand"). The reason is the existing one: "It tells the person whom you sell to: “{words}”."
- **What I narrowed, and why** (the 23 held the cases; nothing was widened after measuring):
  1. "built for", "designed for" and "made for" are **not a hit on their own.** You passed Rohan Test's "built for finance teams that handle payments at scale". They count where the audience is a kind of company, or an industry, country or size of the profile.
  2. **A country is no audience in a sentence that says where the seller is** ("based in Gothenburg, Sweden"). You passed Lars Exempel's "Our team is based in Gothenburg, Sweden."
- Known limits: an industry label is also refused where it describes the product ("sensors that monitor machinery"), which falls back to the template; and a plain form that is on no list ("trucking and logistics operations") is not caught alone (you passed Morgan Test's).
- Break check: with the check switched off, the two tests that measure the 9 fail (tests/draftOffer.test.ts and part F of tests/demoDraftsReview.test.ts); switched back on, green.

## One thing I changed that you should look at

The new check refused a saved test answer, `fixtures/groq/email-good-de.json` ("a draft our checks accept"). Its offer said "… mit Bestandsführung für unabhängige Cafés, Bäckereien und kleine Restaurants", which names the profile's industry and breaks rule 19. Five existing tests failed on it. **I took that clause out of the one invented answer. No test expectation was changed.** The other way, making the check blind to it, would let through a draft that rule 19 forbids. Tell me if you want it the other way.

## Part C: what the demo shows now

- **23 of the 33 prepared drafts are shown** (the 23 read ones, `reviewed: true`): US 5, UK 3, IN 3, SE 5, Germany 3 English and 4 German. Of the 33 entries in the file, **10 show the template**: the 9 "No" drafts (refused by part B, still marked `reviewed: false`) and Frankie Sample's old draft of 2026-12-05 (refused by today's checks). Of all 48 demo jobs, 23 show a draft and 25 the template (the 15 never in the file, and those 10).
- The two count tests moved as PF-42 said: "shows this many per example" has the new numbers; "shows the 16 others as before, and the template for the 17" described the old file, and became a check that Frankie's old draft is refused as before. A new part F holds the new drafts letter for letter to the saved run, the marks, the counts and the review list.
- The slow test: tests/helpersRun.ts reads the saved run once. The whole `npm test` ran in about 5 seconds.
- The 32 drafts as printed are in `fixtures/demo/redoRun-2026-12-07.json`, which the tests read, so a later `--redo-refused` run cannot change what the reviewer read.
- Records: docs/DECISIONS.md ("PF-43"), the review list docs/quality/demo-drafts-review-2026-12-07.md (a line for each of the 32), docs/HANDOFF.md. `.vitest/` is now in `.gitignore`.

## Part D: `--redo-refused`

- `npm run demo:drafts -- --redo-refused` (with `--dry`) asks once, and only, for the drafts in the file that today's checks refuse. **On the real file that is 10 calls**: the 9 and Frankie. The dry run printed: likely about $0.0040, at most $0.0220, cap $0.50.
- Same rules as `--redo-all`: a new draft replaces the old one only if it passes, is marked `reviewed: false`, and the old one goes to the side file first.
- **It never pays twice.** A new draft that was refused too leaves the old one in the file with a new mark, `redoneRefused`; the same command started again skips it. A job that got no answer (a 402, a 429) has no mark and is asked again. It needed its own mark: the same request had already put `redone` on these 10 in the `--redo-all` run.
- `--redo-refused` with `--redo-all` or with `--review-file` is refused before anything is asked.
- Four new Terminal lines are DRAFT in docs/WORDING.md ("PF-43").

## The owner's steps, one at a time

1. `DRAFT_PROVIDER=openrouter DRAFT_MODEL=anthropic/claude-haiku-5.5 npm run demo:drafts -- --redo-refused --dry`
   It should say "Refused by today's checks: 10. Calls to make: 10.", the first request hash `7808ad6c85`, and "Dry run: no call was made."
2. `AI_ENABLED=true DEMO_DRAFTS_GO=yes DRAFT_PROVIDER=openrouter DRAFT_MODEL=anthropic/claude-haiku-5.5 npm run demo:drafts -- --redo-refused`
3. Send the output to the reviewer. Do not deploy the changed file before the reviewer has read the new drafts.

## Things you should know

- **One commit.** I could not commit part A's data file on its own: with the drafts unmarked as read the count tests fail, so `verify` is not green. Everything is in one commit, named files.
- `lib/demo/preparedDrafts.json` differs from the run's output in one thing: the 23 read drafts carry `reviewed: true`.
- I wrote the `verify` output to a file in `/tmp` once by mistake; nothing in the repo.

## Files

- New: lib/email/draftOffer.ts, tests/draftOffer.test.ts, tests/demoDraftsRedoRefused.test.ts, tests/helpersRead.ts, fixtures/demo/redoRun-2026-12-07.json, docs/quality/demo-drafts-review-2026-12-07.md.
- Changed: lib/email/draftCheck.ts, lib/email/draftWords.ts, lib/demo/prepared.ts, lib/demo/preparedDrafts.json, lib/eval/demoDraftsArgs.ts, lib/eval/demoDraftsRun.ts, scripts/demo-drafts.ts, tests/demoDraftsReview.test.ts, tests/helpersRun.ts, fixtures/groq/email-good-de.json, .gitignore, docs/DECISIONS.md, docs/WORDING.md, docs/HANDOFF.md.
