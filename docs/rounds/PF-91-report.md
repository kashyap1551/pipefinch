# PF-91: a quality sweep — report

Written for: the owner and the reviewer. 16 December 2026, branch `overnight-1216`. Bars: docs/rounds/PF-91.md.

## Result

No flaky test was found in the three full runs of each suite. One cause of failure was found and handled: **a 5-second test limit that is too tight when the computer is shared and busy** (below). Every route passes axe at both sizes in both themes. Every README link works.

## The runs

| Suite | Run | Result | Time | Load average at the start |
| - | - | - | - | - |
| Unit (`npx vitest run`) | 1, 2, 3 | 134 files, 3,154 passed, 1 todo, 0 failed, each | 6.9 s, 7.6 s, 7.7 s | 4 to 6 |
| Browser (`npm run e2e`) | 1 | 438 passed, 23 skipped, 0 failed | 22.6 min | 2.8 |
| Browser | 2 | 438 passed, 23 skipped, 0 failed | 27.0 min | 12.3 |
| Browser | 3 | 438 passed, 23 skipped, 0 failed | 25.9 min | 14.9 |
| Browser, with the new axe spec | 4 | **448 passed**, 23 skipped, 0 failed | 25.8 min | 7.8 |
| `npm run verify` | final | tsc OK, lint 0/0, 134 files, 3,154 passed, build OK | | |

Earlier the same night (PF-87): one full browser run, 438 passed, 23 skipped, 0 failed (32.5 min). The first PF-86 run had four 30-second timeouts under load; the same specs alone passed, and none of the five later full runs showed one.

## The one cause found: a 5-second limit under load

Three unit tests timed out at Vitest's default 5 seconds in two of the three `npm run verify` attempts made while other projects' browser runs were using the computer (load average about 29 on a machine with fewer cores): the first test of tests/demoDraftsRedo.test.ts, tests/demoDraftsRun.test.ts and tests/researchService.test.ts. Alone they ran in about 1 second per file, and in the three unit runs at normal load nothing failed. **The cause is not in those tests:** the first test of a file also pays for loading the heavy modules, and under heavy contention that load alone can pass 5 seconds. A flaky test fixed by its cause would be one whose own wait or order is wrong; these are not. So the fix is the limit, not any expectation: `testTimeout: 15_000` in vitest.config.mts, with the reason beside it. A test that hangs still fails (after 15 seconds). No test's expectation changed.

Not fixed, and said plainly: the browser suite's timeouts of PF-86 (4 under a load of about 25) did not come back in four later runs, so there is nothing to fix by cause; if they return under load, the cause is the same CPU contention.

## The accessibility scan of every route

New spec `e2e/pf91.e2e.ts`: **11 routes** (`/`, `/start`, `/start?example=US`, `/results`, `/workspace`, `/outreach`, `/import`, `/settings`, `/privacy`, `/plans` and a page that does not exist), the old address `/profile?example=US` (ends on Find leads), and **five states** inside the Leads page (the list after confirming an example, a lead's panel with its research, with its draft, with a lead picked, Saved lists), at **390 px and 1280 px**, **light and dark**: 4 combinations × (12 + 5) = **68 scans, 0 violations of any impact, no page scrolls sideways**. A test fails if a page.tsx is added to app/ and not named in the list (all 10 pages of app/ are named; `/profile` is a redirect and is covered).

The scan comes on top of the scans the other specs already make (look.e2e.ts, plans, outreach, keyboard, deadClicks sweeps), which ran in all four runs.

## README links

README.md has 13 links in its Markdown, plus the clone address. Four web addresses (`pipefinch.vercel.app`, `/plans`, `/privacy`, `/start?example=US`) answer 200; the repository page answers 200. All 9 relative files and pictures exist. **No dead link.** (A first attempt with Python's own web reader failed on this computer's certificates for all four web addresses; `curl` read them.)

## What I could not do

- The three browser runs were made on the production build with demo data only; the live site was not scanned (the queue says nothing paid and nothing against the live site, but the live checks need the owner's say).
- The unit suite's three runs ran at a calm load; the timeouts above were seen only under contention.
