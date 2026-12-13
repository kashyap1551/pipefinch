# PF-74 report: research you can trust

Branch `pf-74-research-fixes`, from `main` with PF-73 merged. Pushed, not merged, no pull request.

**Phase A and Phase B are done.** Phase B cost **$0.25** (stop at $0.50).

## Phase B: the new briefs against PF-73's

| Company | Reasons to call | Sentences with a quote | Fit score | Anything important lost |
| - | - | - | - | - |
| TeamViewer | 4 → 2 | 6 → 5 | 5 → 5 | **Yes.** "Remote access and IT support", the core of what they do |
| Pipedrive | 3 → 2 | 6 → 7 | 4 → 4 | No |
| Typeform | 4 → 1 | 5 → 6 | 4 → 4 | **Some.** The new connection to Claude and ChatGPT, as a reason and as an opener |

- **TeamViewer:** the sentence with the core description also said "started in 2005", which its quote did not hold, so the whole sentence went. What is left under "What they do" names only one product (DEX). The two lost reasons (an analyst award, a product description) were not reasons to call.
- **Pipedrive:** "See open positions" is gone. Both reasons left are the same news (the Nova launch), from two pages.
- **Typeform:** "Founded in 2012" is gone. The AI connection is arguably a real "why now"; it is no longer listed.
- **The fixes held:** nothing shown without a source; German quotes are marked; the briefs are in English; TeamViewer's add-ons list and Typeform's templates page were not read as product pages (Typeform had no other one).
- **Still weak:** a sentence can say more than its quote (Pipedrive and Typeform, "What they do"). One Typeform pain and one opener rest on a menu label, "Help center Find quick answers".

The sites were read again, and Pipedrive's came in English this time, so not every difference comes from the fixes. The new briefs are **not rated yet** (`private/pf74-b/briefs/ratings.md`).

**Suggested next fixes:** ask for one fact per sentence, so one bad number does not take a good fact with it; do not accept a menu label as a quote.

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

**So briefs would get shorter** if the AI wrote as before. With the rules in its instructions it picked better quotes (see Phase B above).

## Limits

- It still does not prove that a quote **says** what its sentence says.
- A name that is the first word of a sentence is not caught, and numbers written as words ("two") are not checked.
- The lists of job titles and reason words are ours and not complete, so a real reason in other words can be lost.

## Approval (still DRAFT)

The new sentence, "In {language}, as they wrote it.", and the two AI instruction texts ([reasons](../wording/RESEARCH-INSTRUCTIONS.md), [brief](../wording/BRIEF-INSTRUCTIONS.md)) were approved **by the reviewer, at Chinmay's request, for the Phase B run only**. Chinmay's final approval is still to come, after these results.

## Also

- Three checks in one older test file changed because the rule changed (listed in [DECISIONS.md](../DECISIONS.md)).
- Left uncommitted, not from this round: the pictures in `screenshots/pf-64/`, `docs/rounds/NEXT.md` and the GIF in `docs/n8n/`.
