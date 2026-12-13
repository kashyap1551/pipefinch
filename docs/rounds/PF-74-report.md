# PF-74 report: research you can trust

Branch `pf-74-research-fixes`, from `main` with PF-73 merged. Pushed, not merged, no pull request.

**Phase A is done. No paid call was made.** Phase B waits for "go PF-74-B".

## The five fixes

| # | Fix | What happens now |
| - | - | - |
| 1 | Numbers and names in their own quote | A sentence with a year, town or product that its quote does not hold is not shown. The TeamViewer "2005, Göppingen" case is a test |
| 2 | No "Also on their website" | Only real reasons to call are shown |
| 3 | "See open positions" | A hiring reason needs a job title in the quote |
| 4 | Other languages | The brief is in English; a quote stays as written, with "In German, as they wrote it." under it |
| 5 | Templates page as product page | Skipped, and the next candidate is tried (three at most) |

`npm run verify` is green. Browser tests: 363 passed, 22 skipped.

## What the new rules would have done to PF-73's three briefs

Run on the saved briefs, with no AI and no cost:

| Company | Reasons to call, before → after | Brief sentences with a quote, removed |
| - | - | - |
| TeamViewer | 4 → 2 | 3 of 6 (both "What they do" sentences) |
| Pipedrive | 3 → 1 | 1 of 6 |
| Typeform | 4 → 1 | 1 of 5 |

Each removed sentence had a number or name its quote did not hold. Fit scores stay the same: the removed reasons earned no points.

**So briefs get shorter.** The AI is now told the rules, so it should pick better quotes. Only Phase B shows whether it does.

## Limits

- It still does not prove that a quote **says** what its sentence says.
- A name that is the first word of a sentence is not caught, and numbers written as words ("two") are not checked.
- The lists of job titles and reason words are ours and not complete, so a real reason in other words can be lost.

## Waiting for Chinmay's approval (DRAFT)

- One new sentence on the site: "In {language}, as they wrote it."
- Both AI instruction texts, changed to state the new rules: [RESEARCH-INSTRUCTIONS.md](../wording/RESEARCH-INSTRUCTIONS.md) and [BRIEF-INSTRUCTIONS.md](../wording/BRIEF-INSTRUCTIONS.md).

## Phase B plan

After "go PF-74-B": research TeamViewer, Pipedrive and Typeform again with the same offer, on Claude Sonnet 5.5. **About $0.30** (what these three cost in PF-73); it stops before $0.50. New briefs go to `private/pf74-b/`, and PF-73's stay, so the two can be compared side by side. The websites may have changed since PF-73, so not every difference will come from these fixes.

## Also

- Three checks in one older test file changed because the rule changed (listed in [DECISIONS.md](../DECISIONS.md)).
- Left uncommitted, not from this round: the pictures in `screenshots/pf-64/`, `docs/rounds/NEXT.md` and the GIF in `docs/n8n/`.
