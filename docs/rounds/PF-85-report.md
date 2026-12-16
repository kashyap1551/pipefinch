# PF-85 report: reasons that were thrown away

15 December 2026. Branch `pf-85-recall`, from `pf-84-title-fallback`. Real quotes stay in `private/pf85/` (git ignores it); this file names the companies and the result only.

## Result: the round passes, 6 of 6 companies (after the reviewer's ruling on Buffer)

**Update, 15 December 2026, the reviewer (an AI model, not the owner):** "Connect Buffer to Claude or ChatGPT…" on Buffer's own site is a supported launch reason, so Buffer passes bar 5 and PF-85 passes 6 of 6. The text below is the report as first written, with the builder's reading kept visible; where it says Buffer fails, the ruling above replaces it.

The bars were written in docs/rounds/PF-85.md before any code or run. Each company was run once through the default route (OpenRouter, Claude Sonnet 5.5), with the app's own research code and website reader. **Cost US$0.4035 of the US$0.60 cap** (list prices, counted by the run's own budget). No call was refused by the budget.

Bars 1 to 4 are checked by code. **Bar 5 (no reason a reviewer would call unsupported) is the builder's reading, an AI's, not the reviewer's**: every reason was read against its saved page (`private/pf85/REVIEW.md`, not committed; the reviewer can read it and change any line).

| Company | Reasons | Quotes found again | Numbers and names in quote | Unsupported (builder's reading) | Result | Cost |
| - | - | - | - | - | - | - |
| PostHog | 6 | yes (13 of 13) | yes | 0 | **Pass** | $0.0376 |
| Buffer | 3 | yes (11 of 11) | yes | 1 on the builder's reading; 0 by the reviewer's ruling | **Pass** (reviewer's ruling; the builder had it as Fail on bar 5) | $0.0657 |
| Cal.com | 3 | yes (7 of 7) | yes | 0 (one release is about nine months old) | **Pass** | $0.0747 |
| Supabase | 4 | yes (9 of 9) | yes | 0 | **Pass** | $0.0771 |
| Sentry | 5 | yes (11 of 11) | yes | 0 | **Pass** | $0.0852 |
| Vercel | 5 | yes (11 of 11) | yes | 0 | **Pass** | $0.0633 |

**PF-82 against PF-85:** Buffer went from 0 reasons to 3 and Cal.com from 1 to 3; PostHog still passes. Across the six, 26 reasons are shown.

## A mistake of mine in the first judging (read this)

The script's own first judging said **PostHog and Buffer failed bar 3** (quotes found again), and four others passed. That was **my fault, not the product's**: the judge looked the quotes up again with the old menu rule, so the open jobs that this round makes a reason were found "too short" or "only a menu label". I fixed the judge (it now uses the product's own rule for a hiring reason, and the plain rule for every other quote; tested in tests/pf82.test.ts), then looked the three quotes up again on the saved pages (free): all found. No paid call was repeated, no bar was changed. If you want the strict reading, it is: first judging 4 of 6; after the judge fix, bar 3 holds for all six, and Buffer fails on bar 5 alone.

## Why the builder had Buffer failing (and the reviewer's ruling)

Its three reasons are two open roles (supported: listed under "Open roles … We post all open roles here"; one says "Express interest", which may mean the role is not yet an opening) and **"Connect Buffer to Claude or ChatGPT and manage your whole workflow from a conversation."** That line is a feature the home page puts forward, but nothing on the page says it is new or gives a date. I called it unsupported as a "reason to call now". Our approved instruction text (rule 4) says such a connection counts, so **the reviewer may rule that this is supported**; then Buffer passes and the round passes 6 of 6. That was the reviewer's call, not mine: on 15 December the reviewer ruled that the line is a supported launch reason, so Buffer passes and the round passes 6 of 6. No code, bar or run changed; only the reading of that one line.

## What changed in the code (tested first: tests/researchRecall.test.ts, 31 tests)

- **Open jobs.** For a hiring reason only, a role's title on the careers page, or in a line (or menu entry) that says "Apply", "Express interest" or "Jetzt bewerben", may be quoted although it is a list entry, and may be two words. "See open positions", "Join our team", "Careers" and a role's name that only sits in a menu stay refused.
- **Releases and features.** A version number ("v7.0"), "changelog", "now supports / lets / offers / includes / adds", "just shipped / added / released / launched", "rolled out" are launches.
- **New connections.** "Connect <product> to <a named tool>" (the instruction text already said so; the code only knew "to your …") and "<someone else> is now in the <company> App Store / marketplace / directory". The company's own listing is no news.
- **Kept:** the quote must stand word for word on its page; every other kind keeps the menu rule; the brief's own quotes keep the menu rule; every number or name in a sentence still has to stand in its quote (code unchanged, held by tests).
- **Words:** two rules of the AI instruction text docs/wording/RESEARCH-INSTRUCTIONS.md changed (the job exception, the release) and are **DRAFT** for the reviewer (docs/WORDS-TO-APPROVE.md). No sentence on the site changed.
- The runner (`npm run pf85`, `PF85_GO=yes`) runs six companies and saves each research; `PF_E2E_PORT` sets the browser tests' port.

## True reasons that are still thrown away

Found by reading the refused quotes after the run; **not fixed**, because each company was run once and the bars were fixed first. For the reviewer to decide:

- Supabase: "Realtime Replay is now generally available" (11 Dec 2026): "now generally available" is not a launch word.
- Supabase: "The Supabase plugin is in the Antigravity Marketplace": a listing of its own product in someone else's marketplace.
- Vercel: a trade-press headline saying Vercel "debuts" an open source framework: "debuts" is not a launch word.
- Cal.com: "Give your agents a calendar." and a line about connecting voice agents: a slogan and a line with no named tool (refusing them is probably right).

## Limits

- One run each, six companies, a small sample. The seller and the job titles are invented ("Sample Desk"); no person was looked up.
- Code does not check that a quote *means* what its label says; bar 5 is one AI's reading. The three new companies were chosen by a rule written first (docs/DECISIONS.md); Linear was passed over by it (three pages read, four needed).
- Release lines carry no year on the page. Cal.com's oldest (about nine months, my inference from the version list) is a weak "now".
- The route (access code, daily cap, the button) was not used: a script calls the same research function.

## Browser run (PF-84 and PF-85)

One full run of `npm run e2e` on the PF-85 tip (commit 9f97667, which holds all of PF-84), on port 3201 (`PF_E2E_PORT=3201`; the server from an earlier run on 3200 was left alone): **422 passed, 23 skipped, 0 failed, 25.0 minutes** (desktop, phone, webkit, firefox; the skips are the ones the suite always has). This is the result for **both PF-84 and PF-85**; it also clears the PF-84 report's open item (the earlier run that stopped at test 64 and the one that could not start). The outreach test that PF-83's run failed on (Next's own prefetch) passed. `npm run verify` before it: tsc, lint 0 errors, 130 files, 3,079 tests, build, all green.

**Again after the approvals (commit b319693, DRAFT marks cleared):** `npm run verify` green (130 files, 3,079 tests) and a second full browser run on port 3201: 422 passed, 23 skipped, 0 failed, 26.2 minutes.
