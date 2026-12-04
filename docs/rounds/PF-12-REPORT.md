# PF-12 — report

Date: 2026-12-04. Docs and tests only. No AI call and no provider call. Start: `main` at 9f4bb9c, the merge of `pf-11-claims-check` (PR #10). Branch: `pf-12-records`.

## A. Your decisions

Recorded in docs/DECISIONS.md. In docs/WORDING.md the reason sentence "It claims something about your offer that your description does not say" and the claims list are now APPROVED (2026-12-04).

## B. Your run after the claims check

The four drafts are in tests/draftClaims.test.ts exactly as the round file prints them; one test compares them with the round file letter for letter. Our check judges each as your run did:

| Draft | Result |
| - | - |
| warehouse-en | accepted, no reason |
| warehouse-de | accepted, no reason |
| bakery-de | rejected, one reason: the claim “Echtzeit” |
| bakery-en | accepted, no reason |

This closes the gap of the PF-11 report for this run. The third run's full texts are still not in the repository.

## C. Records

- docs/CASE-STUDY.md: the fourth run, the reading and the two open points (English words in German; a capital after the greeting's comma). The earlier runs are unchanged. I also updated the sentences that the new run made out of date: the number of runs, "the list is a draft", "no run since the check is recorded", and the closing summary.
- README.md "Measured": after the claims check, 3 of 4 accepted; the rejected draft had invented "Echtzeit"; link to the case study.
- docs/HANDOFF.md, docs/DECISIONS.md.

## What I noticed (for you and the reviewer; nothing changed)

- **bakery-de was caught by one word only.** It also says the till is "speziell für unabhängige Bäckereien konzipiert" and "ermöglicht schnelle Abwicklung von Zahlungen". Your description says neither in those words, and the check gives no reason for them. Without "Echtzeit", this draft would have been shown.
- **warehouse-de passed** with "speziell für Unternehmen Ihrer Größe in der Logistikbranche". The seller's description speaks of "large halls", not of an offer made for a company size.
- A comment in lib/email/draftWords.ts still calls the claims list DRAFT. It is code, and this round was docs and tests only.
- Still DRAFT, not part of this round: the PF-10 reason "Its subject has no capital letter.", the README and the case study.

## D. Checks

| | Before the round | After |
| - | - | - |
| Unit tests | 1384 (PF-11 report) | 1389, all pass |
| Browser tests | 92: 87 pass, 5 skipped by design (PF-11 report) | 92: 87 pass, 5 skipped |

`npm run verify` and `npm run e2e` green on the Mac. The five new tests passed on their first run, as expected: no check was changed. No older test changed. Instruction texts and hashes unchanged.

## For you

1. Merge `pf-12-records` after its checks (not merged by me).
2. Decide with the reviewer whether the unlisted claims above matter for the next round.
