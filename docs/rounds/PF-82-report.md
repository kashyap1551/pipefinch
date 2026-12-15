# PF-82 report: one real research, and the new picture

15 December 2026. Branch `pf-82-real-research`. Real quotes stay in `private/pf82/` (git ignores it); this file names the companies and the result only.

## Result of the paid run: 1 of 3 passed

The pass bars were written in docs/rounds/PF-82.md before the run. Every company was run once, through the default route (OpenRouter, Claude Sonnet 5.5), with the app's own research code and its real website reader. Companies and why they were chosen: docs/DECISIONS.md.

| Company | Result | Ran | 3+ reasons | Quotes found again | Numbers and names in quote | Cost |
| - | - | - | - | - | - | - |
| PostHog | **Pass** | yes | yes (5) | yes (12 of 12) | yes (7 sentences) | $0.0381 |
| Buffer | **Fail** | yes | **no (0)** | yes (7 of 7) | yes (7 sentences) | $0.0655 |
| Cal.com | **Fail** | yes | **no (1)** | yes (7 of 7) | yes (6 sentences) | $0.0752 |

**Total $0.1788 of the US$0.30 cap** (list prices, counted by the run's own budget). No call was refused by the budget, so none is "not run".

## What the two failures were

Both failed only the bar "at least 3 reasons to call now". Nothing shown was unsourced.

- **Buffer: 0 reasons.** The run's log lists 3 reasons the product's own checks refused: two were job titles on the About page (refused as "only a menu label") and one was a product line with no word of its kind. Buffer does show open jobs, so this is the check being strict, not the page being empty. Whether that is the right trade is a choice for the owner and the reviewer.
- **Cal.com: 1 reason.** Four more were refused: three release-note lines and a partner announcement had "no word in the quote for its kind", so they did not count as a reason to call now.

## What this does and does not show

- It shows the default route (OpenRouter) gives a research and a brief that pass the app's checks on real pages: 26 quotes shown, all found again in the saved pages; no number or name outside its quote.
- Quotes and numbers were checked **a second time by code on the saved copy**, using the product's own rules. Whether a quote *means* what its sentence says was **not** checked by code, and no person has rated these briefs.
- Run by a script that calls the same `researchCompany` as the button. The button, the access-code gate, the daily cap and the screen were not used (the button needs the access code, which I never type). One run each, three companies: a small sample.
- Not tried again after the two fails: the bar was fixed in advance, and the round said once each.

## Steps

1. Reviewer's approval of the PF-79 sentences (53) and the PF-80 diagram words recorded; DRAFT marks cleared. Not the owner's approval.
2. New showcase picture copied in (one line changed). README alt text kept; it is still true.
3. The paid run, above. New code, tested first on invented pages: `lib/eval/pf82.ts`, `scripts/pf82-research.ts` (`PF82_GO=yes npm run pf82`; `--peek` reads pages only), `tests/pf82.test.ts` (10 tests).
4. The case study (`private/CASE-STUDY-SITE.md`, not committed) has the result in two sentences; under 600 words.

`npm run verify` green before the run (123 files, 2,935 tests, lint 0 errors, build). The full browser suite on the PF-81 tip: 400 passed, 23 skipped, 0 failed.
