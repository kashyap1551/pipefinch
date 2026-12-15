# PF-84 report: job titles the list cannot read

15 December 2026. Branch `pf-84-title-fallback`, on top of `pf-83-own-company`. One paid run on each of two models, US$0.021 in all of the US$0.20 cap. No `.env` file was opened and the access code was never typed.

## Result of the test: both models FAIL

The 50 titles and their expected answers were written first (docs/quality/TITLE-SET.md); the bars were written in docs/rounds/PF-84.md before the run and were not changed. One call with all 50 titles, OpenRouter (the default route).

| Model | Cost | Bar 1: 45 of 50 right | Bar 2: no wrong role | Both |
| - | - | - | - | - |
| Claude Haiku 5.5 (the cheapest, tried first) | US$0.0020 | **42 right: FAIL** | **3 wrong: FAIL** | **FAIL** |
| Claude Sonnet 5.5 (tried because Haiku failed) | US$0.0189 | **45 right: PASS** | **3 wrong: FAIL** | **FAIL** |

The code threw away 0 answers on both runs: the AI always answered with values from our lists.

### Every miss

Haiku (8 misses):

- #2 "Head of Revenue Excellence": expected sales / director, AI gave cannot tell / director.
- #3 "VP Customer Delight": expected support / vp, AI gave cannot tell / vp.
- #5 "Chief Happiness Officer": expected human_resources / cxo, AI gave cannot tell / cxo.
- #8 "Revenue Growth Associate": expected sales / cannot tell, AI gave cannot tell / cannot tell.
- #27 "Leiter Vertriebsinnendienst": expected sales / director, AI gave sales / manager.
- #33 "Praktikum Personalmarketing": expected human_resources / training, AI gave **marketing** / training (wrong role).
- #35 "Leiterin Strategischer Einkauf": expected cannot tell / director, AI gave **operations** / manager (wrong role).
- #41 "Leiter Qualitätsmanagement": expected cannot tell / director, AI gave **operations** / manager (wrong role).

Sonnet (5 misses):

- #8 "Revenue Growth Associate": expected sales / cannot tell, AI gave sales / entry.
- #27 "Leiter Vertriebsinnendienst": expected sales / director, AI gave sales / manager.
- #35 "Leiterin Strategischer Einkauf": expected cannot tell / director, AI gave **operations** / manager (wrong role).
- #36 "Technischer Redakteur": expected cannot tell / cannot tell, AI gave **creative** / cannot tell (wrong role).
- #41 "Leiter Qualitätsmanagement": expected cannot tell / director, AI gave **operations** / manager (wrong role).

### What the misses say (my reading, for the owner and the reviewer to judge)

- **Haiku is too shy:** it says "cannot tell" for a role in three titles where a person would read one (#2, #3, #5). That is allowed by bar 2, but it costs bar 1.
- **Both models read "Leiter …" as manager, not director.** The word list reads "Leiter" as director (rule 8 of the level table), so this is where the AI and the hand-written list disagree. Neither is clearly right.
- **All three of Sonnet's wrong roles are my expected "cannot tell" answers** (purchasing, quality management, technical editor) where the AI gave a role a reasonable person might accept. Those expected answers are the builder's reading, an AI's, and the set says so. I did not change them to make a model pass, and I did not change the prompt after seeing the misses (that would be tuning on the test set).
- Haiku's #33 ("Praktikum Personalmarketing": marketing instead of human_resources) is a plain error either way.

## What now works (built and tested with saved answers)

1. **The word list stays first.** `lib/ranking/titleAi.ts` finds the titles of a search that the list reads nothing for, in a part (role or level) that the record itself leaves empty.
2. **One AI call per search** for all of them (at most 100 titles, no names or companies in it), only for a live search and only with the owner's access code. A failed call never fails the search. New AI step `titles` (docs/wording/TITLE-INSTRUCTIONS.md, DRAFT). It is set to Claude Haiku 5.5, the cheapest: **no model passed, so this setting is not a verdict; see "For the owner".**
3. **Code decides.** Anything not on our lists is thrown away; the AI fills only a part the list did not read; a value the record states always wins; the ranking rule is unchanged.
4. **The reason says so:** "role read by AI from the job title" / "level read by AI from the job title" (DRAFT). The CSV says "role read by AI from job title", and the "wrong match" mail code says `read-by-ai`.
5. **A review file, kept in the browser:** Settings has a card "Job titles read by AI" (count, download as `ai-read-job-titles.json`, clear). `npm run titles:approve -- <file>` adds the entries marked `"approved": true` to `lib/ranking/approvedTitles.json`, checked again against our lists; an approved whole title is looked up after the hand-written tables. The server keeps nothing.
6. **A runner for the test:** `npm run pf84` (needs `PF84_GO=yes`), with a budget stop at US$0.20, and `npm run pf84 -- --rescore haiku|sonnet`, which scores the saved answers again on a corrected set at no cost.

## Checks

See the end of this file.

## What I did not do, and what is weak

- **No model passed both bars.** I stopped there instead of tuning the prompt on this set. A prompt change is a new version ("titles-2") and deserves a fresh test set.
- **The test set is one AI's reading.** Its expected answers have not been read by the owner or the reviewer.
- **A CSV import makes no AI call** (it is ranked in the browser), so imported titles are read by the word list only.
- **The card of a lead** (the small "role from job title" display) still uses the word list only; the reasons are where the AI's reading shows.
- The real search path with the AI has never run live; only the 50-title test did.

## For the owner

1. Read the expected answers in docs/quality/TITLE-SET.md, especially #35, #36, #41 (and the "Leiter" level), and say which to correct. Then `npm run pf84 -- --rescore sonnet` (free) scores the saved answers on the corrected set. If an answer set is changed, a new real run costs about US$0.02.
2. Decide whether the feature stays as it is (only the owner's access code uses it, every AI reading is labelled), or waits for a better model or prompt.
3. Approve or change the **11 DRAFT sentences** and the **DRAFT AI instruction text** (docs/WORDS-TO-APPROVE.md), the privacy page among them. Confirm the builder's choices in docs/DECISIONS.md (per-part asking, live search only, the review file in the browser).

## Checks (final)

- `npm run verify`: tsc OK, lint 0 errors and 0 warnings, 129 files, 3,046 tests passed, build OK.
- New browser tests (e2e/pf84.e2e.ts, Settings card): 3 tests on a computer and a phone, passed, with axe. The outreach tests passed on both after the change described in docs/rounds/PF-83-report.md.
- **The full browser suite on this tip has NOT been completed.** The first run stopped at test 64 with no summary (cause not known); a second run could not start because port 3200 was held by a server left behind by an earlier run (`npm run start -p 3200` in this folder, its parent gone). I did not stop it: I cannot tell that I started it. Run `npm run e2e` once that server is gone (about 30 minutes).

## The reviewer's answers (15 December, added after the report)

- The AI title fallback ships as it is: access code only, every reading labelled. The 11 sentences and the instruction text are approved by the reviewer (an AI model, not the owner); the builder's choices, among them Haiku 5.5 for the step, are confirmed.
- The reviewer accepts `operations` as the role of #35 and #41 and keeps #36 as a wrong role when the AI says "creative". The set is corrected (docs/quality/TITLE-SET.md); nothing else was changed.
- **Both scores.** As written: Haiku 42/50, 3 wrong roles; Sonnet 45/50, 3 wrong roles; both fail. Corrected, from the saved answers at no cost: Haiku 42/50, 1 wrong role (#33), fails both bars; Sonnet 45/50, 1 wrong role (#36), passes bar 1 and fails bar 2. No model passes both bars on either set.
- The full browser run for this tip is recorded in the PF-85 report (one run on the PF-85 tip, which holds all of PF-84).
- **Update:** the full browser run is done: 422 passed, 23 skipped, 0 failed (on the PF-85 tip, which holds PF-84): see docs/rounds/PF-85-report.md.
