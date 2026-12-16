# PF-89: every number true — report

Written for: the owner and the reviewer. 16 December 2026, branch `overnight-1216`. Bars: docs/rounds/PF-89.md.

## Result

Four documents were read number by number: **README.md**, **private/CASE-STUDY-SITE.md**, and, for the "PRD" (no file of that name exists; the choice is in docs/DECISIONS.md), **docs/RESEARCH.md** (PR/FAQ and pass bars) and **docs/BUSINESS-CASE.md**. About 150 numbers. **Four differed and were fixed; the rest are true or sourced.** Nothing was changed except the number or the one sentence that carried it. No app code changed.

## What differed (old → new)

| Where | Old | New | Why |
| - | - | - | - |
| README, Status and limits: companies researched | "tried on five companies … two refused automated readers, so three gave briefs" | "tried on eleven companies … two refused automated readers and nine were read" | Five is the count of PF-73 to PF-76 (TeamViewer, Pipedrive, Typeform, Personio, Contentful). PF-85 later read six more (PostHog, Buffer, Cal.com, Supabase, Sentry, Vercel; the first three had been in PF-82 too). 5 + 6 = 11; 11 − 2 refused = 9 |
| README, same bullet: paid run | "The newest checks have not had a paid run yet." | "In the last paid run, on 15 December 2026, six companies each gave three or more reasons to call that passed the quote check (I doubted one line; the reviewer, an AI, ruled it supported)." | False since PF-82 and PF-85 (US$0.1788 and US$0.4035). The PF-85 pass rests on the reviewer's ruling on Buffer's line, so the sentence says so |
| README, Status and limits: tests | "On 14 December 2026, 2,723 small code tests and 363 browser tests passed." | "On 16 December 2026, 3,154 small code tests passed, and 448 browser tests passed with 23 skipped and none failed." (first written as 438, the count at PF-89; PF-91 added 10 browser tests and its fourth full run gave 448) | Counts of the runs of this night: `npm run verify` (134 files, 3,154) and the full browser run of PF-87 (438 passed, 23 skipped, 0 failed, 32.5 minutes; later 448 with PF-91's spec) |
| docs/BUSINESS-CASE.md §5: most a returned lead may cost | "about €0.17" | "about €0.176" | 26.41 ÷ 150 = 0.1761. "€0.17" rounds down; "about €0.18" would have broken tests/businessCase.test.ts, whose own comment says 0.176. The test is unchanged |

The wording of the README bullet is a DRAFT (docs/WORDING.md, PF-89 section) until the owner approves it. The README's test counts were brought up to date again at the end of the night (PF-91: 448).

## Every number, and where it comes from

"Code" means a constant in lib/; a test (tests/statedNumbers.test.ts) now keeps the README and RESEARCH.md equal to the constants marked ◆.

### README.md

| Number | Counts | Source | Verdict |
| - | - | - | - |
| up to five public pages (twice, ◆) | pages read per company | `MAX_PAGES = 5`, lib/research/site.ts | true |
| 1 to 10 (◆) | fit score range | lib/research/score.ts: 7 profile points + 3 reason points; lowest 1 | true |
| five questions, two ways to open (◆) | size of the brief | `MOST`, lib/research/brief.ts | true |
| eight invented leads (picture text) | leads in the demo list | the picture itself (8 rows, "8 of 8 leads"), `DEMO_LEADS` | true |
| three reasons to call (picture text) | reasons in the research picture | the picture itself (hiring for sales, growing, hiring) | true |
| Strong, Medium, Low | three fit levels | docs/RANKING.md, picture | true |
| two Claude models; "two jobs" is no longer stated | Sonnet and Haiku | lib/ai/models.ts | true |
| at most 5 records (◆) | records per real search | `LIVE_SEARCH_MAX = 5`, lib/limits/monthly.ts | true |
| about 18 real searches a month (◆) | free searches, all users | (100 credits − reserve 10) ÷ 5 = 18, docs/DECISIONS.md PF-41, `PDL_RESERVE` | true |
| up to 5 public pages (diagram) | as above | `MAX_PAGES` | true |
| 13 December 2026; 4 of 5; 2 of 3 | profile builder vs answer key; held-out | docs/DECISIONS.md, 2026-12-13 ("gpt-oss-120b 4 of 5 and 2 of 3 held out") | true |
| 4 of 5 email drafts | drafts accepted by the checks | same line ("Drafts on Haiku 5.5: 4 of 5 accepted") | true |
| five → eleven companies; two refused; nine read | real companies tried | DECISIONS 2026-12-13 (five, two refused); docs/rounds/PF-85-report.md (six more) | **fixed** |
| 15 December 2026; six companies; three or more reasons | last paid run | docs/rounds/PF-85-report.md; Buffer ruling in DECISIONS | **fixed** (was "no paid run yet") |
| 2,723 → 3,154 code tests; 363 → 438 → 448 browser tests (438 at PF-89, 448 after PF-91's axe spec); 23 skipped | test counts | verify of 16 December; browser run log | **fixed** |
| "once" (n8n and Google Sheets) | CRM webhook tries | docs/CRM-WEBHOOK.md | true |
| Next.js 16, Tailwind 4 | versions | package.json | not a claim of measure; true |

### private/CASE-STUDY-SITE.md

| Number | Counts | Source | Verdict |
| - | - | - | - |
| up to five public pages (◆) | pages | `MAX_PAGES` | true |
| four paid test runs; three companies | runs and companies | PF-73, PF-74, PF-75, PF-76 reports | true |
| 11, 5, 5, 6 reasons | reasons shown per run | docs/rounds/PF-74-report.md (4+3+4, 2+2+1, 1+2+2, 2+2+2) | true |
| $0.30, $0.25, $0.25, $0.25; about $1.05 | cost per run, total | PF-73 report ($0.30); PF-74 report ("PF-74, PF-75 and PF-76 cost $0.75 together"); 0.30 + 0.75 = 1.05 | true |
| 3 of 3 briefs useful (run 1); 3 of 3 blind (run 4) | ratings by an AI | DECISIONS 2026-12-13 and 2026-12-14 | true |
| Two companies refused | Personio, Contentful | DECISIONS 2026-12-13; PF-73 report | true |
| about seven times the price | Sonnet vs gpt-oss-120b, profile | DECISIONS 2026-12-13 ("at about 7 times the list price") | true |
| 1 of 4 German cities | free map data vs the bar | DECISIONS 2026-12-06 ("1 of 4 cities, 3 needed") | true |
| 3 companies, $0.18; only PostHog reached 3 | PF-82 run | docs/rounds/PF-82-report.md (1 of 3; $0.1788) | true |
| 6 companies, $0.40; all 6 had 3 or more | PF-85 run | docs/rounds/PF-85-report.md ($0.4035; 26 reasons; Buffer ruled supported by the reviewer) | true |
| 5 to 10 real sellers | what I would do next | a plan | not a claim |

The case study has no test count and no other date to trace. It was not changed.

### docs/RESEARCH.md (the PRD's nearest document)

| Number | Counts | Source | Verdict |
| - | - | - | - |
| five pages; at most four linked from the home page (◆) | pages | `MAX_PAGES` | true |
| 1 to 10; points 2, 1, 1, 2, 1, 2, 1 each; reasons at most 3; profile 7; total 10; lowest 1 (◆) | fit score | `PROFILE_POINTS`, `SIGNAL_POINTS`, `MAX_SIGNAL_POINTS`, `LOWEST` | true |
| five questions, two openers (◆) | brief | `MOST` | true |
| about 10 US cents per company; three companies; 13 December | cost | PF-73 report ("About $0.10 a company"). Later runs cost US$0.04 to US$0.09 a company (PF-85) | true as dated; not changed |
| 6 seconds, 1.5 MB per page, 20 seconds in all; 500 KB before the first run | page reader limits | `TIMEOUT_MS`, `MAX_PAGE_BYTES` (◆), `DEADLINE_MS` in lib/research/site.ts; DECISIONS | true |
| 200 characters (◆); 8 words (◆); 300 characters | gate, menu label, long quote | `MIN_TEXT`, `MOST_LABEL_WORDS`, `MAX_SENTENCE` | true |
| 100,000 tokens; two calls at once; 429, 529 | AI call limits | lib/ai/guard.ts, lib/ai/budget.ts | true |
| 5 briefs; 4 of 5; 0 reasons without a source; Sonnet 5.5 | the pass bars, written before the run | the document says it was written before any run; the outcome (3 of 3) is in DECISIONS | not a claim (a bar) |
| 20 hand-written pairs | PF-88 paragraph | fixtures/meaning/pairs.json (tested) | true |

### docs/BUSINESS-CASE.md

| Number | Counts | Source | Verdict |
| - | - | - | - |
| 10 to 200 people | size of buyers | marked "an estimate" in the text | estimate |
| 48 drafts; 92,253 tokens; ÷ 48 = about 1,922 | measured run of 5 December | docs/quality/demo-drafts-run-2026-12-05.txt ("48 drafts", "Tokens counted: 92253"); 92,253 ÷ 48 = 1,921.9 | true |
| $0.33 and $0.71 per million; 1 December 2026 | Groq price | lib/ai/prices.ts (the page named there) | source named, not rechecked |
| $0.0006; $0.0014 | cost of a draft | 1,922 × 0.33 ÷ 10⁶ = 0.000634; × 0.71 = 0.001365 | true |
| $0.0245 = $49 ÷ 2,000 | one Hunter lookup | arithmetic | true |
| 50 credits; 100 records a month | free plans | docs/DECISIONS.md | true |
| Apollo $49, $65, $79, $99, $119, $149, 3 users; Hunter $49, $34, 2,000, $149, $104, 10,000, $299, $209, 25,000, 50 free; Clay $185, 2,500, $495, 6,000 | competitor list prices | the pages named beside them | source named, not rechecked (no network tonight) |
| €29 a month; $49 | the planned price and the comparison | the owner's decision, 5 December | true (a plan) |
| 150 leads; 100 lookups; 100 emails; €1 = $1; 20 users (2,000 ÷ 100) | assumptions | stated as assumptions | true (assumption); 2,000 ÷ 100 = 20 |
| €2.45; €0.14; €26.41; about 91% | margin lines | 100 × 0.0245; 100 × 0.0014; 29 − 2.45 − 0.14; 26.41 ÷ 29 = 91.07% | true |
| €0.17 → €0.176 | most a lead may cost | 26.41 ÷ 150 = 0.1761 | **fixed** |
| 30%, 15%, 5%, 3%; 1 in 20 | targets and the stop rule | stated as guesses and a rule | not a claim (targets) |

## What I could not check

- Competitor and Groq prices come from pages of other companies; no network was used tonight, so they stay "source named, not rechecked". They are the owner's approved text and the date of each is in the document.
- The case study's ratings are an AI's, and say so.
- docs/CASE-STUDY.md, docs/DETAILS.md and the site's own pages (about 20 more numbers) were not in the queue and were not read number by number.

## Checks

The new test (tests/statedNumbers.test.ts, 5 tests) passes. `npm run verify`: tsc, lint 0/0, 134 files, 3,154 tests, build: green.
