# PF-62 report — the README and the case study draft catch up

Branch `pf-62-readme`, built on `pf-61-qa-kit`. Pushed, not merged. No AI call, no paid call, no package installed, no `.env*` file read.

## Decide before merging

1. **This branch holds PF-61.** Merging it brings both.
2. **The README has new DRAFT sentences** (listed below). Nothing on the site changed.
3. **Read `private/CASE-STUDY-DRAFT.md`.** Its top now lists what only the owner can confirm. It is not committed and not public.
4. **The public docs/CASE-STUDY.md still says the browser tests run in Chromium only** (twice). It stays as it is until the private draft is approved, as the rules ask. The README is corrected now.
5. **Three pictures are JPEG, not PNG** (decision line in docs/DECISIONS.md). They were over 300 KB as PNG.

## The false sentences, and what they say now

Every sentence of the README was read against the code, the records, and the live site (the home page and its links, and /start, /results, /plans, /privacy and /settings, which all answered; the plans page still says nothing is for sale, the privacy page still says no cookies and no analytics, and it already shows the two PF-60 report links).

| Was | Why it was wrong | Now |
| - | - | - |
| "…and the browser tests run in Chromium only." | False since PF-56: a shorter set runs on Safari's engine and on Firefox. | "The full browser tests run in Chromium only. A shorter set runs on Safari's engine and on Firefox. Nothing has been tried on a real iPhone, and nobody has listened to the pages with a screen reader…" (a limit that is still true was added, not hidden) |
| "More than 2,100 unit tests and more than 120 browser tests" | True but old, and with no date. | "From the runs of 9 December 2026: 2,400 unit tests in 97 files and 351 browser tests passed; 22 skipped by design", with the sweep named |
| The first picture, 547 KB | Over the 300 KB limit. None of the eight pictures showed a result in place. | Eleven pictures, all under 300 KB, three of them showing a draft in place |
| (missing) | No demo link that needs no code; no time to first value; nothing saying how it was built. | Added at the top, in the round's order |

Nothing else was false: the five examples of 8 leads (the sweep counted 40), the 5-record search, the reserves of 10 and 2 credits, the 50-cent cap of a run, the OpenRouter route and the privacy sentences were each found in the code or the live pages.

## The top of the README

1. One line: who it is for and what it does.
2. The live link.
3. The demo link, https://pipefinch.vercel.app/start?example=US ("Try the demo" has it on the home page; no code is needed), then "Confirm".
4. A picture of the demo: a lead's panel with its reasons.
5. Time to first value: two clicks, about 1.4 seconds (measured 9 December 2026, local build; stated as the app's own time).

Then the old description, then "Built with Claude Code" with links to docs/rounds/ and docs/DECISIONS.md.

## The pictures

Taken by `e2e/readme.e2e.ts` from the local production build on 9 December 2026, with invented data (one command: `npx playwright test e2e/readme.e2e.ts --project=desktop --update-snapshots=all`). New: the draft shown in place after one press, on a computer and on a phone (light and dark), and the panel as the first picture.

| Picture | Size | Kind |
| - | - | - |
| lead-panel (top) | 141 KB | JPEG |
| first-page | 103 KB | JPEG |
| start | 243 KB | PNG |
| leads | 272 KB | PNG |
| lead-draft | 137 KB | JPEG |
| leads-dark | 264 KB | PNG |
| first-page-phone | 239 KB | PNG |
| leads-phone | 105 KB | PNG |
| leads-phone-dark | 98 KB | PNG |
| lead-draft-phone | 79 KB | PNG |
| lead-draft-phone-dark | 80 KB | PNG |

One thing to know: the draft in the pictures is the template made by code ("AI is switched off"), because the test build has the AI off. Its alt text says so.

## The case study draft (private/, not committed)

New part "Clicks that showed nothing": what the reviewer's walk found, the rule, what changed (draft, address, links), what guards it now (the sweep, with the final numbers), what the sweep found first (2 real of 9), the silent-failure hunt (2 fixed, 3 listed), time to first value, and what was not done (ECC not installed). The numbers of 9 December are in "How it was built". At its top: a list of what the owner must check, including that **the round file says "the owner's test" but the records say the reviewer's walk, and the owner's rule came after Career's "Open" did nothing**; the draft follows the records.

## New DRAFT words, word for word

In README.md (each is a DRAFT row in docs/WORDING.md):

- The first line: Pipefinch helps a B2B seller decide whom to approach this week: it ranks leads by a rule written in code and gives a reason for each one that can be checked against the lead's record.
- The demo line: The demo, with no code and nothing to sign up for: Try the demo, then press "Confirm".
- Time to first value: Time to first value: two clicks, "Try the demo" and "Confirm", take you from the home page to the first ranked lead, in about 1.4 seconds on a computer and on a phone-sized screen. A browser test measured it on 9 December 2026 on the local build, not on the live site, and it is the app's own time, not the time a person takes to read.
- Built with: Built with Claude Code. Claude Code was the builder and the owner, a product management student, was the product manager. The instruction and the report of every round are in docs/rounds/, and every decision, with its source, is in docs/DECISIONS.md.
- Tests: Tests, from the runs of 9 December 2026. 2,400 unit tests in 97 files and 351 browser tests passed; 22 browser tests are skipped by design (each belongs to one screen size, or takes pictures). The browser tests include an accessibility scan of the pages, the app used by keyboard alone, the structure a screen reader is given, and a sweep that presses every control on every page, on a computer and on a phone, and fails on a click that shows nothing or on a control smaller than 40 by 40 pixels. No test may reach the network: (the rest of the bullet is unchanged).
- The browsers limit: The full browser tests run in Chromium only. A shorter set runs on Safari's engine and on Firefox. Nothing has been tried on a real iPhone, and nobody has listened to the pages with a screen reader such as VoiceOver; the tests check the keyboard and the structure a screen reader is given, which is not the same.
- Under "Pictures": Taken by a browser test from the local build on 9 December 2026, with invented data. A press on "Draft first email" shows the draft in place, and the picture is taken then.
- The words for the pictures (alt text), new or changed:
  - lead-panel: A lead's panel on the Leads page: the person, the company and "Why this fit", each reason with the record field it rests on. Invented lead.
  - leads (changed from "the customer profile" to "the example profile"): The Leads page: the example profile, filters and a table of invented leads ranked by fit
  - lead-draft: A lead's panel after one press on Draft first email: a template made by code, the record fields it used, and Copy
  - lead-draft-phone: A draft on a phone, shown in place under its heading
  - lead-draft-phone-dark: A draft on a phone, dark theme

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 97 test files, 2,400 passed; build OK.
- The browser suite was run for PF-61 (351 passed, 22 skipped, 0 failed). This round changed only the picture script, which ran and passed, so I did not run the whole suite again.
- New test `tests/readmeLinks.test.ts` (7 tests): every relative link and picture exists; each picture has alt text and is at most 300 KB; no picture twice; the top is in the round's order; "Built with Claude Code" and its two links are there.
- **Break checks,** each seen red and restored: a link pointed at a missing file ("expected false to be true"); a picture with no alt text; a 534 KB picture.
- Changed expectation: `tests/repoRules.test.ts` lists eleven pictures, not eight, because the round changed the pictures. Recorded in docs/DECISIONS.md.
- GitHub: left to the reviewer.

## The 4D lines

- **Measured:** false or stale sentences found in the README: 2, plus a missing demo link, a missing time to first value, and 1 picture over the limit.
- **Cut and why:** the old PNGs of three pictures (replaced by JPEG; no image tool is installed). The first-page picture no longer sits at the top: the lead's panel does, because it shows the product's core.
- **Left for Deploy:** the owner's approval of the README's new sentences and of the case study draft; then replacing docs/CASE-STUDY.md by the draft.

## Closing

- **Out of scope:** product changes, the AI's instructions, publishing the case study.
- **A failure that would surprise a junior engineer:** a README picture can be accurate and still be the wrong picture. The first-page picture was true, and showed none of what the last three rounds changed.
- **Did we solve the right problem?** The README now has nothing in it that the code or the live site contradicts. It does not tell a visitor whether the product is good, only what it does and that it is checked. The live site was read, not measured: I cannot see which build it runs.
