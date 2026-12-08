# PF-46 report — The approved case study goes public

Branch `pf-46-case-study-public`, made from `main` at `ebc5861`. Pushed, not merged. No AI call, no provider call, no page change, no `.env*` file read.

## Decide before merging: one test count was left as it was
The case study says: "On 7 December, at the end of PF-44, **2,241** tests and 139 browser tests passed, with 9 browser tests skipped" and cites the PF-44 report.

Today's checks print **2,243** tests, 139 browser tests, 9 skipped. The round file says to put today's numbers in. I did not: the sentence is dated, so 2,243 there would be untrue and would not match its source. **No number in the case study was changed.**

If you want today's count shown, it needs a new sentence, for you to approve.

## What changed
- `docs/CASE-STUDY.md` is now the approved draft: the title, then everything from "Square brackets name the document" to the end. The draft's top block and the reviewer's note under "Live demo" are gone.
- It says "I" everywhere: 16 changes on 13 lines, listed below.
- New test in `tests/repoRules.test.ts`: every link and picture in the case study must be a file in the repository.
- DECISIONS and HANDOFF are up to date. In HANDOFF I also fixed three lines outside START HERE that still pointed at the draft or gave the old approval date.
- `private/CASE-STUDY-DRAFT.md` and README.md were not changed.

## The voice changes (before → after)
Line numbers are those of `docs/CASE-STUDY.md`.

| Line | Before | After |
| - | - | - |
| 9 | Why this problem, in the owner's words: | Why this problem, in my words: |
| 29 | With the owner's access code, live features work | With my access code, live features work |
| 33 | By a product management student who does not code | By me, a product management student who does not code |
| 33 | need the owner's explicit go | need my explicit go |
| 41 | The owner approved both instruction texts. | I approved both instruction texts. |
| 49 | The owner started every run. | I started every run. |
| 58 | The owner accepted it | I accepted it |
| 74 | The owner started every run; | I started every run; |
| 78 | The owner started every live check. | I started every live check. |
| 82 | The owner approved a corrected wording | I approved a corrected wording |
| 118 | the owner decided that people | I decided that people |
| 118 | who have his access code | who have my access code |
| 126 | nothing may be able to charge the owner's card. | nothing may be able to charge my card. |
| 161 | Live data only on the owner's own computer | Live data only on my own computer |
| 161 | people with the owner's access code | people with my access code |
| 163 | when the owner sets it | when I set it |

Line 33, "By me, …", is not one of the round file's examples. It spoke of you in the third person, so I changed it too.

## The link check
- Two pictures (`rounds/pf-9/results-1280x800-light.png`, `rounds/pf-9/results-390x844-light.png`) and one link (`BUSINESS-CASE.md`): all exist. The live demo is a web address and was not opened.
- I also checked the documents named in square brackets: all exist.
- None is missing.

## One thing to keep in mind
The credits question is still open. The case study does say "about 70 real leads left for the month", which is what the page showed. If your People Data Labs dashboard shows something that makes that line misleading, tell the reviewer.

## Checks
- `npm run verify`: exit 0. tsc OK; lint 0 errors, 2 warnings; 81 test files, 2243 passed; build OK.
- `npm run e2e`: exit 0, 139 passed, 9 skipped.

## The 4D habit
This round is the Deploy part "documentation and honesty". Next is PF-47, the Deploy basics: feedback from users, one log line per AI call, and an owner-only usage page. The reviewer writes it after this one is merged.
