# PF-64 report — a read-only smoke test of the live site

Branch `pf-64-live-smoke`, built on `pf-63-n8n`. Pushed, not merged. No AI call, no paid call, no package installed, no `.env*` file read. The only network use was a headless browser opening https://pipefinch.vercel.app, read only, with no access code.

## Verdict: SHIP WITH FIXES

**Every check that must pass passed, at both sizes. One thing is behind:** the live privacy page does not have the sentence that PF-61 added ("If a part of the site breaks, the server writes one line to its log…"). The live site matches this branch's build on every other page I compared. So the deploy is behind by the branches that are not merged yet (PF-61 to PF-63); it is not broken.

Run on 2026-12-09: 104 checks, **102 passed, 2 failed** (the privacy comparison, once at each size). Full list with evidence: `screenshots/pf-64/verdict.txt`. 24 pictures of the live pages are in `screenshots/pf-64/`.

## Decide before merging

1. **This branch holds PF-61, PF-62 and PF-63.** Merging it brings all four.
2. **Merging PF-61 puts one DRAFT sentence on the live privacy page** (the one above). That is the difference the smoke test found. It is DRAFT until you approve it in docs/WORDS-TO-APPROVE.md.
3. **The test lets one request through that is not a plain read:** the demo's search. See "One thing the round did not foresee".

## Steps for the owner (the only thing that is a deploy matter)

The live site is behind; nothing needs a setting changed.
1. Have the reviewer merge the open branches in order (PF-61, then PF-62, PF-63, PF-64; each holds the ones before it, so merging the last one is enough).
2. Wait until Vercel shows the new deploy as ready for `main`.
3. Run `npm run smoke:live` in a terminal in the project folder (about 4 minutes). Expect SHIP. If it says SHIP WITH FIXES again, the line "only in the local build" names the difference.

## One thing the round did not foresee

My first run said DO NOT SHIP, and the fault was in my test, not the site. "Confirm" on an example profile sends one request to the site's server (`POST /api/search`), and my test refused every request that was not a read, so the leads never appeared. I read the server's code: with no access code and no key, that request is answered with the invented leads of the example and calls no lead database. So the test now lets through exactly that request (its body must name an example; no code, key or cookie in any header) and prints how many it sent: 1 per run. Everything else that is not a GET is aborted, and a test checks that only this one place lets a request through. You should know this is the one thing the test does beyond "opening pages". Nothing was written to the site; the server may log the request as it logs any visit.

## Each check, with its evidence

At 1440 by 900 (desktop) and 390 by 844 (phone). Both sizes gave the same result unless said.

| Check | Result | Evidence |
| - | - | - |
| Load: status 200 and no failed request to the site's own host, on 9 pages (home, Find leads with the US example, Leads, Saved lists, Outreach, Import CSV (opened only), Settings (read only), Privacy, Plans) | **Pass, 18 of 18** | status 200 each; 20 to 40 requests to the site per page; none failed, none refused |
| No console errors, no request to another host | **Pass, 18 of 18** | 0 errors; no third-party request. Ignored third-party noise: none (nothing needed ignoring) |
| Accessibility (axe), no critical violation | **Pass, 18 of 18** | 0 violations of any kind on every page |
| Accessibility (axe), no serious violation | **Pass, 18 of 18** | as above |
| Core flow: "Try the demo" shows "Confirm" in view | **Pass** | |
| "Confirm" shows the first lead in view | **Pass** | 1 demo search sent, the only request that was not a read |
| A click on Alex Sample opens the panel with its reasons | **Pass** | |
| "Show the record" brings its lines into view | **Pass** | |
| "Draft first email" shows the prepared draft under its heading, in view | **Pass** | the heading is in the top third; the note says "Prepared in advance by AI…"; no request left for the server |
| "Find email" on a lead with a prepared answer shows the address in place | **Pass** | no request left for the server |
| The open panel with its draft: axe | **Pass** | 0 violations |
| The whole flow raised no console error | **Pass** | |
| Same build: home | **Pass** | 63 lines (desktop), 59 (phone), the same on both sides |
| Same build: Find leads with the US example | **Pass** | 347 / 339 lines |
| Same build: the demo's leads after "Confirm" | **Pass** | 83 / 74 lines |
| Same build: plans | **Pass** | 27 / 18 lines |
| Same build: privacy | **Fail (fix)** | only in the local build: "If a part of the site breaks, the server writes one line to its log: which part, what kind of error and where…" (PF-61, not merged) |

## Time to first value, live and local

Home page to the first lead in view, two clicks, the median of three runs:

| | Desktop | Phone |
| - | - | - |
| Live site | 0.9 s (0.9, 0.8, 1.3) | 1.0 s (1.0, 0.9, 1.2) |
| Local build, same run | 1.1 s | 1.1 s |
| The QA round (PF-61) | 1.4 s | 1.4 s |

The live site is as fast as the local build from this computer, which suggests the network is not what slows it down; the numbers are from one computer and one connection on one afternoon.

## What I built

- `npm run smoke:live` (playwright.live.config.ts, folder `smoke/`). It starts a local copy of this branch only to compare words with, on port 3350.
- The verdict rule, tested without the network (tests/smokeVerdict.test.ts, 7 tests): DO NOT SHIP if a check that must pass fails or nothing ran; SHIP WITH FIXES if only a check that can wait fails; otherwise SHIP. The same file holds the test that `verify` and GitHub's checks do not call the smoke test, and the test that only one place lets a request through.
- Which check blocks and which can wait is written in docs/DECISIONS.md.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 99 test files, 2,419 passed; build OK. (The README's test count moved from 2,412 in 98 files to this.)
- `npm run smoke:live`: ran four times; the last gave SHIP WITH FIXES above. The first gave DO NOT SHIP (my test refused the demo's search, see above). The second and third gave SHIP WITH FIXES with 6 differences, of which 4 were settings, not code (the third only showed the words): my local server had data and AI off and the live site has them on, so I matched those two switches (with the four provider keys emptied so that the local server cannot reach a provider).
- **Break checks:** the verdict rule made to ignore a failed must-pass check turned a test red, then restored. The real run showed both non-SHIP verdicts on the live site itself (exit code 1 for DO NOT SHIP, 0 for the others).
- Not done: the break check of loading a deliberately wrong address, which would only test Playwright.
- GitHub: left to the reviewer.

## New DRAFT words

None on the site. Developer words only (the check names printed by the run, and the verdict lines).

## The 4D lines

- **Measured:** 104 checks: 102 passed, 2 failed (both the same privacy sentence). Time to first value live: 0.9 s desktop, 1.0 s phone; local 1.1 s.
- **Cut and why:** "Add to outreach", "Send to my CRM", anything in Settings, "Delete everything", and "Find email" or "Draft first email" on leads without a prepared answer: the round forbids them, and the test aborts every request that could write. The compare-words check covers five pages, not the lead's panel, because a panel's draft text depends on whether AI is on.
- **Left for Deploy:** merge the branches and wait for Vercel (steps above), then run `npm run smoke:live` again and expect SHIP. Only you can see whether Vercel's own settings (data and AI on, the access code) are what you intend; the test can only see their effect on the pages.

## Closing

- **Out of scope:** load testing, any paid call, any write to the live site, a real search or a real draft.
- **A failure that would surprise a junior engineer:** my test's safe rule ("abort anything that is not a read") broke the site's own demo, because the demo's first step is a POST. A read-only test has to let through what a visitor's first click sends, and say so.
- **Did we solve the right problem?** It proves that the pages load, the demo path works, nothing is inaccessible, and the words are those of this branch. It does not prove that the real search, the access code or the AI work on the live site: those need a code and spend credits, and this test does neither.
