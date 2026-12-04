# PF-8 report — looks like a CRM, and an international demo

**Status:** parts A to H built, on branch `pf-8-crm-ui` (from `main`, 6d63825). `npm run verify` green (tsc, lint 0 errors 0 warnings, 1250 unit tests, build). `npm run e2e` green: 62 passed, 2 skipped by design (one desktop-only and one phone-only test). No AI, lead, email or CRM service was called. Instruction texts, request hashes, T1 to T5 and H1 to H3 are unchanged.

The live demo changes only after `pf-8-crm-ui` is merged into `main`.

## What changed

| Part | What you get |
| - | - |
| A. Look | Inter, served by the site itself. White surfaces on a very light grey page, one blue accent, compact sizes. Fit badges green, amber, grey, always with the word. Light and dark |
| B. Frame | Sidebar (Find leads, Leads, Saved lists, Import CSV, Settings; Privacy and "Demo data" at the bottom), a top bar with the title and main action. On a phone the sidebar is a menu button and drawer |
| C. Leads | A new page, /results: a table with sort and filters. A row opens a panel on the right with "Why this fit" in plain words, the record field under each reason, LinkedIn, "Find email", "Draft first email". Ticked rows get a bar: export, send to CRM, clear |
| D. Find leads, Saved lists, Settings | Two columns with a bottom bar "Confirm profile and find leads". Saved lists is a table with Open, Rename, Delete; drafts and the log below. New Settings page: webhook address, theme, delete everything |
| E. First page | Headline, "Try the demo", "View on GitHub", a small table of invented leads, three steps |
| F. Demo | Five examples: United States (first), United Kingdom, India, Sweden, Germany. 8 invented leads each: 2 High, 3 Medium, 3 Low |

Screenshots: e2e/screenshots/pf-8/ (landing, Find leads, Leads, Leads with the panel, Saved lists, Settings, Privacy; desktop and phone, light and dark; only on this Mac, `npm run e2e` makes them again).

## Choices made that the round did not spell out

- **No tick needed for one lead.** "Find email" and "Draft first email" are in the lead's panel; opening the lead is the choice. Ticking is for export and CRM.
- **"Export"** takes the ticked leads, or the shown ones when nothing is ticked, in ranking order, not in the table's current sort.
- **A profile you fill in yourself** is ranked against all 40 demo leads of the five markets (first 20 shown).
- The old address /profile now goes to /start.
- **Privacy page:** no sentence removed. One was reworded, because deleting moved: "You can delete one profile on the Saved lists page, or everything on the Settings page." Lines were added so that the shorter notes by the buttons lose no fact.
- The "Demo data" badge shows the data switch as it was when the page was built.

## Fixed on the way

- Five demo leads that ranked High (one per market) had no LinkedIn address; they have an invented one now. In each market one Low lead still has none.
- The template email wrote "Sample Freight Inc.." with two full stops. Now one.
- A long industry name broke in the middle of a word in the table.

## Tests

| | Before | Now |
| - | - | - |
| Unit tests | 1203 | 1250 |
| Browser tests | 46 | 62 passed, 2 skipped |

New: table sort and filter, row to panel, bar for ticked leads, keyboard use of table and panel (e2e/table.e2e.ts); sidebar, phone drawer, theme, font; the webhook address in Settings; unit tests for the table, the plain-words reasons, the five examples and the full stop. The automatic accessibility scan finds nothing on the screens it visits.

### Older tests that changed, and why

| Test | Why |
| - | - |
| tests/examples, evalExplain, icpEval, industryChoice, noValue, quoteCheck | T1 to T5 are no longer the screen examples; the tests read them from lib/eval/businesses.ts |
| tests/exampleLeads | Rewritten for the new examples and their leads |
| tests/search, searchRoute, switches, demoDefault | A demo search now draws on the 40 leads of five markets; two tests that named three old demo people now compare with the ranking of the 40 |
| tests/results | Uses the German example's leads where it used T2's |
| tests/demoDefault (again) | The one file that reads a setting is now the layout (for the badge), and the page that shows leads is /results |
| tests/theme | New colour names and pairs; the contrast rule is the same |
| e2e: home, look, profile, work | Rewritten for the new screens, keeping what they check |
| e2e: crm, industries, workspace, privacy | Steps follow the new screens (panel, bar, Settings, /start, /results) |
| e2e/work, import test | Its two invented CSV rows and two expected pieces of the download changed: the example it confirmed (restaurants) is gone, so "Ada Sample" now fits the United Kingdom one |
| e2e/industries | Expected demo results are now the first 20 of the 40, and the clash case uses an industry those leads have |

## DRAFT words

All listed in docs/WORDING.md, all waiting for you.

| Where | Words |
| - | - |
| Sidebar and top bar | Find leads · Leads · Saved lists · Import CSV · Settings · Privacy · Demo data · Menu · Open menu · Close menu · Close · Change theme (now: {theme}) |
| Notes by buttons | "What is sent?" and the one-line notes for suggest, confirm, find email, draft and send to CRM |
| Find leads | "Confirm profile and find leads" · "Your customer profile appears here. Suggest it from your description, choose an example, or fill it in yourself." |
| Leads | Filters (Fit, Country, Industry, All) · "{shown} of {total} leads" · "No lead passes these filters." · "No list yet" · "Confirm a customer profile and its ranked leads appear here." · columns · "Select all shown leads" · "selected" · "{count} not shown by the filters" · Clear |
| Panel | Lead details · Person · Company · Why this fit · "{point} matches: {value}" · "{point} does not match: {value}" · "{point}: the record does not say" · "{point}: cannot be judged from: {value}" · "Any industry is accepted" · "Any role is accepted at this level" · "Draft first email" |
| Export | Export · "All shown leads: {count}" · "Selected leads: {count}" · "File for" · "Export CSV" |
| First page | "Describe your business, check the customer profile, and get ranked leads with reasons you can check." · "View on GitHub" · "Preview of the leads table" · "Invented leads." |
| Saved lists and Settings | Column names · "Your CRM webhook" · "Nothing is sent until you confirm." · "Save address" · "Remove address" and their confirmations · "Appearance" · "Your data" |
| Privacy | The added lines and the reworded one. Please read the page again |
| Demo | The five example businesses and their invented people and companies |

## Not checked

- Browser tests run in Chromium only. No Safari, Firefox, real phone or screen reader.
- docs/CASE-STUDY.md was not rewritten for the new screens.

## Seen, not changed

- On the Leads page a notice, "How fit is decided", "Owner mode" and the profile sit above the table; on a phone the table starts about a screen down. A next round could fold them away.
- On a phone the table's rows are tall, because company, industry, size and country share a narrow column.
- A saved list's automatic name is long (industries and countries). Rename shortens it.

## Left for the owner

1. Open a pull request for `pf-8-crm-ui`, merge it into `main`, then go through "What to check on the live address" in docs/LAUNCH-CHECKLIST.md.
2. Approve or change the DRAFT words above.
3. Look at the screenshots, or run `npm run dev` and click through.
