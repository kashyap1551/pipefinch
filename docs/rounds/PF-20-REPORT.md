# PF-20 report: an honest demo label, the owner's "why", the Casey Demo live check

2026-12-05. Branch `pf-19-launch-polish`, on top of 55e59bf. Not merged. No AI or provider call. Instruction texts and hashes unchanged.

## Results

- `npm run verify`: green (type check, lint 0 errors and 0 warnings, 1751 tests passed and 1 skipped in 64 files, build).
- `npm run e2e`: green, 95 passed, 5 skipped.
- Extra, `npx playwright test -c playwright.filled.config.ts` (the real drafts file): 20 passed. The new label was read on a phone screenshot (Alex Sample, light) and fits. Its screenshots in e2e/screenshots/pf-18/ were taken again; they are not committed.
- The test that pins the label was changed first and seen to fail, then the words were changed. Its expectation changed because the owner approved new words.
- No committed picture changed (README pictures, docs/rounds/pf-9/).

## Every changed sentence

### The app

The label over a prepared draft, in a lead's panel and on Saved lists (app/wording.ts):

- Old: "Prepared in advance by AI for this invented lead, checked by code, and reviewed before publishing. No AI was used just now."
- New: "Prepared in advance by AI for this invented lead, checked by code, and read by an AI reviewer before publishing. No AI was used just now."

The sentence after it is unchanged: "The checks can miss things: read it before you use it." README.md and /privacy neither quote the label nor speak of a review: **unchanged**.

### docs/CASE-STUDY.md (still DRAFT, except the owner's two sentences)

1. Under "The problem and the user".
   - Old: "*For the owner: the records say what Pipefinch does, not why this problem was chosen or who was asked. Add that in your own words.*"
   - New: "Why this problem, in the owner's words:" (this line is DRAFT), then, APPROVED: "I'm preparing for SaaS sales and go-to-market roles, and finding who to sell to is the first job of any sales team. Lead tools are costly for small businesses and rarely say why a lead fits."
2. The quoted label: old and new as above.
3. After that quote.
   - Old: "The review was done by the reviewer, which is Claude in chat"
   - New: "The AI reviewer is Claude in chat"
4. "What is left".
   - Old: "**Before the launch on 10 December** […]: the owner's own words on the problem, and approval of this case study."
   - New: "**Before the launch on 10 December** […]: approval of this case study."
   - Old: "and one more look at the live demo, at a lead without a prepared draft"
   - New: "and one more look at the live demo, at the new label over a prepared draft"

### docs/LAUNCH-CHECKLIST.md

1. The ticked line of the 05:02 check. The reviewer saw the old label, so the new one was not written into that record.
   - Old: "shows it under "Prepared in advance by AI for this invented lead, checked by code, and reviewed before publishing. No AI was used just now. The checks can miss things: read it before you use it." *(reviewer, …"
   - New: "shows it under the prepared draft's label. *(Seen with the label of that time; PF-20 changed it afterwards, see the line after the next. reviewer, …"
2. The Casey Demo line: **ticked**.
   - Old note: "*(Was part of the line above; not in the record of the reviewer's check of 2026-12-05.)*"
   - New note: "*(Was part of the line above. reviewer, 2026-12-05, about 05:45 Berlin time, …  Passed.)*", with everything section C of the round file lists.
3. New open line: "After PF-20 is live: the prepared draft (United States, Alex Sample, English) shows under "Prepared in advance by AI for this invented lead, checked by code, and read by an AI reviewer before publishing. No AI was used just now. The checks can miss things: read it before you use it.""

### docs/WORDING.md

- The label's row: new words, "(reworded, PF-18)" is now "(reworded, PF-20)".
- New: "PF-20 (the owner, 2026-12-05): the label above a draft prepared in advance now says who read it, an AI reviewer. Before: "reviewed before publishing"."

### docs/HANDOFF.md

- Branch line. Old: "Not merged; see docs/rounds/PF-19-REPORT.md." New: "with PF-19 and PF-20. Not merged; see docs/rounds/PF-20-REPORT.md."
- Live checks. Old: "shown with its label, no request to /api (docs/LAUNCH-CHECKLIST.md)." New: "shown with its label of that time, no request to /api; about 05:45 the template for a lead without a prepared draft (docs/LAUNCH-CHECKLIST.md)."
- Added to "State": "Round PF-20 done: the label over a prepared draft now says it was "read by an AI reviewer" (approved), and the case study holds the owner's two approved sentences on why this problem."
- Waiting for the owner. Old: "the reviewer: a lead without a prepared draft on the live address." New: "the reviewer, after the merge: the new label over a prepared draft on the live address."
- Waiting for the owner. Old: "Read docs/CASE-STUDY.md (shortened in PF-19), add the part about the problem, …" New: "Read docs/CASE-STUDY.md (shortened in PF-19; your two sentences on the problem added in PF-20), …"

docs/DECISIONS.md has new dated lines for A, B and C; older lines keep the old label as history. In the tests, one comment in tests/demoDraftsReview.test.ts quotes the new words.

## Left for the owner

- Merge `pf-19-launch-polish` once its checks are green (the reviewer, on your go).
- After the merge: the reviewer looks at the new label on the live address.
- Read and approve the case study.
- Delete tests/pf18Temp.test.ts (still there, left alone, not committed).
