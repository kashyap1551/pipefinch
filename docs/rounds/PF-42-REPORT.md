# PF-42 report: better example emails in the public demo

Branch `pf-42-demo-drafts`, made from `main` at `31deb73`. **No AI call, no provider call, nothing deployed.** `npm run verify` green (tsc, lint 0 errors and 2 warnings, 2186 tests, build) and `npm run e2e` green (139 passed, 9 skipped, exit 0). Pushed, not merged.

## What was built

**A. Records** (docs/DECISIONS.md, dated 2026-12-07)
- Pull request #30 (PF-41) merged as `31deb73`.
- PF-41's three DRAFT sentences are marked APPROVED in docs/WORDING.md.

**B. `npm run demo:drafts -- --redo-all`**
- It asks once more for each job that has an entry in the file, with the provider the settings name.
- A new draft replaces the old one only if today's checks pass it. Every replaced entry records the provider, the model, the request hash, today's date and `reviewed: false`.
- A refused new draft is printed with its reasons. The old draft stays and is marked.
- The demo never shows an entry marked `reviewed: false` (lib/demo/prepared.ts). It still needs today's checks to pass, as before.
- Resuming: each entry carries `redone`, the hash of the request it was redone with. A second start with the same request skips those jobs, so nothing is paid twice. A job that got no answer (429, 503) has no mark and is asked again. A changed model or changed instructions is a new request, so it asks all again.
- Money: the estimate is printed first, for the jobs still to ask, with the $0.50 cap. A 402 or 403 stops it cleanly (the PF-38/PF-40 code, unchanged).
- Without `--redo-all` the run behaves as before. A test checks this.
- `--dry` prints the plan, the estimate and the hash, and makes no call and no write.
- An option the command does not know stops it before anything is asked, so a mistyped `--redo` cannot become a plain run.

**C. `npm run demo:drafts -- --review-file`**
- It writes `local-data/demo-drafts-review.md`, with one section per job:
  - the invented lead's facts and the seller's description;
  - the old draft and the new draft;
  - our checks' verdict on both;
  - a line "Mark: [ ] send as written [ ] small flaw [ ] no".
- It makes no call.
- `git check-ignore -v` confirms both `local-data/demo-drafts-review.md` and `local-data/demo-drafts-redo.json` are ignored (`.gitignore:23: /local-data/`). I ran it on the real file to see it work, then deleted the file I had made.

## Things you should know

1. **"33 jobs" means the 33 entries in the file.**
   - There are 48 demo jobs: 40 English and 8 German.
   - The file holds 33. The other 15 were left out in PF-18.
   - `--redo-all` asks for the 33 and not for the 15.
   - A plain run (no `--redo-all`) would still ask for the 15. The round file says a plain run "would ask for nothing"; that is true of the 33, not of the 15. I did not change the plain run.
2. **A side file I added: `local-data/demo-drafts-redo.json` (git-ignored).**
   - Without it, the reading file could not show the old draft (the committed file holds only the current one) or a refused new draft.
   - The old draft is written there before the committed file changes. The first old draft is kept, even if a job is redone again.
3. **The estimate differs from the round file's "2 to 3 cents".** The dry run on the real file printed:
   - 33 calls, about 49,588 input tokens;
   - likely about **$0.0132**, at most **$0.0725**, hard cap $0.5000.
   - These are the estimator's numbers (Haiku's prices as read on 2026-12-07). Nothing was changed there. Please check them in step 1 below.
4. **A guard test changed, as the round file asks.** In tests/demoDraftsReview.test.ts, the "letter for letter" comparison now skips entries marked `reviewed: false`. Every unmarked entry is still held to the run you read. Nothing else in that file changed.
   - After the live run, the counts in the same file's "shows this many per example" and part E will no longer match. They count what the demo shows, and the new drafts are hidden until read. The round that lists the read drafts moves them. I did not guess those numbers.
5. **One slow existing test, not changed.** In `npm run verify`, tests/demoDraftsReview.test.ts part E, "shows the 16 others as before, and the template for the 17", timed out at its 5-second limit on 2 of my 4 full runs (it is green alone in 1 to 3 seconds, in `npm test` twice, and in the last `verify`, which is the one this commit rests on). It re-reads the saved run 33 times. I did not touch it or its limit; a longer limit (or reading the run once) is a small fix for a later round if it keeps happening.
6. **New wording is DRAFT.** The Terminal lines are listed in docs/WORDING.md, section PF-42.

## Request hashes (from the dry run, openrouter, `anthropic/claude-haiku-5.5`)
- First job (the first of the 33): `7808ad6c85`.
- All 33 requests together: `bd714eb00b`.
- Each draft keeps the hash of its own request.

## The owner's steps, one at a time

1. **Check the estimate (no call):**
   `DRAFT_PROVIDER=openrouter DRAFT_MODEL=anthropic/claude-haiku-5.5 npm run demo:drafts -- --redo-all --dry`
   It should say "Calls to make: 33", the cost estimate, the cap $0.5000 and "Dry run: no call was made."
2. **The real run:**
   `AI_ENABLED=true DEMO_DRAFTS_GO=yes DRAFT_PROVIDER=openrouter DRAFT_MODEL=anthropic/claude-haiku-5.5 npm run demo:drafts -- --redo-all`
   If it stops (a 402/403 or a limit), run the same command again: finished jobs are not asked again. Paste the whole output to the reviewer.
3. **The reading file:** `npm run demo:drafts -- --review-file`, then tell the reviewer. The file is `local-data/demo-drafts-review.md`.

After step 2, `lib/demo/preparedDrafts.json` changes. The demo shows the template for the new drafts until the reviewer has read them and a round lists them. Do not commit the file before that round, and do not deploy it.

## Files
- New: lib/eval/demoDraftsArgs.ts, lib/eval/demoDraftsRedo.ts, lib/eval/demoDraftsReviewFile.ts, tests/demoDraftsRedo.test.ts.
- Changed: lib/demo/prepared.ts, lib/eval/demoDraftsRun.ts, scripts/demo-drafts.ts, tests/demoDraftsReview.test.ts, docs/DECISIONS.md, docs/WORDING.md, docs/HANDOFF.md.
