# PF-61 report — the QA kit: no dead clicks, no silent failures, the last polish

Branch `pf-61-qa-kit`, built on `pf-60-panel`. Pushed, not merged. No AI call, no paid call, no package installed, no `.env*` file read.

## Decide before merging

1. **This branch holds PF-59 and PF-60.** Merging it brings all three.
2. **Four sentences are DRAFT** on the site (three from PF-60, one below), plus two read on GitHub.
3. **The three kit files are not copied into `.claude/`.** Writing there needs the owner's approval, so the round's own instruction was to skip and list it. To do it:
   ```
   mkdir -p .claude/skills/click-path-audit .claude/skills/ui-polish-check .claude/agents && cp docs/qa-kit/click-path-audit.md .claude/skills/click-path-audit/SKILL.md && cp docs/qa-kit/ui-polish-check.md .claude/skills/ui-polish-check/SKILL.md && cp docs/qa-kit/silent-failure-hunter.md .claude/agents/silent-failure-hunter.md
   ```
4. **The sweep adds time.** On GitHub it runs in a job of its own, and the browser job may now take 30 minutes (it was 25).

## What changed

- A new browser test presses every control and fails on a click that shows nothing, or a control under 40 by 40.
- Two silent failures are fixed (below).
- Small controls are bigger; the footer link to the page you are on is drawn as plain words.
- The kit is in docs/qa-kit/, with one credit line in the README.

## The sweep's numbers

- **Pages and views pressed:** 13 states, each on a computer (1280 wide) and a phone (390): home, plans, privacy, Find leads, Find leads with an example, Leads, Leads with a lead ticked, Leads with a lead's panel, the panel with its draft, Saved lists, Outreach, Import CSV, Settings. 26 runs in all.
- **Controls:** 396 found, 373 pressed, **0 dead.**
- **Lead panels:** all 40 invented leads (5 examples × 8), on both sizes: 480 presses of 48 per example, 0 dead.
- **Skipped, with the reason shown in the log:** 23 (the link to the page you are on, a button already pressed, "View on GitHub", the email link).

**Dead clicks.** The first run flagged 9. **Two were real:** the footer's "Plans" on the plans page and "Privacy" on the privacy page. The other seven were buttons that stay pressed (six levels in the profile, one outreach filter): they are drawn as pressed, which the round's four signs do not count. The sweep now counts it, and also the theme button's repaint.

**Hit areas.** Fixed: see the polish table. Excused, with the reason:

- a link inside a sentence ("What is sent?", the contact address);
- a lead's name in a table: its whole row does the same and is bigger;
- on a phone, the folded lines above the list (32 px), so that the first lead starts high.

**Skipped:** links to the page you are on, buttons already pressed, "View on GitHub" (another site), email links and downloads. No control needed a `data-qa-skip` mark.

**One difference from the round:** in the 40 lead panels the buttons are pressed one after another, each for the first time, not each from a fresh page. The page states press the same controls from a fresh page.

## The click-path audit (home to the first result)

The main path passed: "Try the demo" shows "Confirm" in view, and "Confirm" shows the first lead in view. Found along the way:

```text
CLICK-PATH-1 [HIGH]  fixed
  Touchpoint: "Add to outreach", in a lead's panel and on the bar over ticked leads
  Pattern: out of view
  Trace: 1. the browser refuses to save  2. the only sentence appears under the table, behind the panel
  Expected: it says so where it was pressed
  Actual: nothing changed there
  Fix: the sentence stands beside the button (e2e/panel.e2e.ts)

CLICK-PATH-2 [MEDIUM]  fixed
  Touchpoint: footer "Plans" and "Privacy", on their own page
  Pattern: looks clickable, isn't
  Fix: marked as the current page and drawn as plain words

CLICK-PATH-3 [LOW]  listed
  Touchpoint: the language buttons in a lead's panel
  Pattern: missing transition
  Trace: 1. draft in English  2. choose German: the English draft stays until "Draft first email" is pressed again
```

## The silent-failure hunt

Read: the four routes and their helpers, the search and email lookup services, both AI calls and their failure handling, the sender to the providers, the browser storage, the CSV import and the webhook. I followed the reviewer's file myself, read-only.

```text
SILENT-1 [HIGH]  fixed
  Where: app/api/{search,email,draft,profile}/route.ts
  What happens: an error of our own was dropped with no line at all; /api/profile had no handler
  What the visitor sees: an honest "failed" sentence (profile: a broken answer)
  Fix: one log line with the route, the kind of error and the file and line, never its words (tests/routeErrors.test.ts)

SILENT-2 [HIGH]  fixed
  The same as CLICK-PATH-1.

SILENT-3 [MEDIUM]  listed
  Where: lib/workspace/store.ts, parseWorkspace
  What happens: storage that cannot be read becomes an empty workspace, and the next save writes over it
  What the visitor sees: no saved lists, as if there had never been any
  Fix: say that it could not be read, and keep a copy before writing

SILENT-4 [LOW]  listed, by design
  Where: lib/email/unlock.ts, the check of what is left at Hunter
  What happens: if the check fails, the lookup goes ahead; Hunter's own limit is the stop. A log line is written.

SILENT-5 [LOW]  listed
  Where: app/post.ts
  What happens: any answer that is not readable is shown as "The server could not be reached", also when the server was reached and failed
```

No CRITICAL. 2 HIGH, 1 MEDIUM, 2 LOW. Both AI calls have a time limit, a bounded retry and a check that fails closed.

## The polish check

| Check | Where | Before | After |
| - | - | - | - |
| Hit areas | `.text-link` (app/globals.css) | 36 px high | at least 40 by 40 |
| Hit areas | `.toggle`, chip "×", a buyer's "Remove" | 32 px | 40 px |
| Hit areas | table sort headers, the home page's top links | 36 px | at least 40 by 40 |
| Hit areas | folded lines above the list, on a computer | 36 px | 40 px |
| Hit areas | "Show the record", "Which columns are read" | 20 px | 40 px |
| Press state | `.btn`, `.btn-primary`, `.icon-btn` | none | gives a little (scale 0.98) |
| Headings wrap | `.headline`, `.section-heading`, `.card-heading` | plain | `text-wrap: balance` |
| Changing numbers | `.nav-count` | proportional digits | `tabular-nums` |
| `transition: all` | everywhere | none found | a test keeps it so (tests/polish.test.ts) |

Looked at and left: corners, the picture's edge and the home page's motion belong to the approved look.

## Time to first value

From the home page to a ranked list of leads: **2 clicks** ("Try the demo", "Confirm"). Desktop 1.4 s, phone 1.4 s. These are the app's own seconds on this computer with the local production build, not a person's reading time and not the live site.

## New DRAFT words, word for word

- Privacy page: If a part of the site breaks, the server writes one line to its log: which part, what kind of error and where in the code. The line holds nothing that was sent.
- README, "Credits": The checks for dead clicks, silent failures and polish (docs/qa-kit/) are adapted from [ECC](https://github.com/affaan-m/ECC), MIT licence, © 2026 Affaan Mustafa. ECC itself is not installed.
- docs/MONITORING.md: If a part of the site breaks for a reason of our own, one line says `"event":"route_error"` with the part, the kind of error and the file and line (PF-61). It never holds what was sent.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 96 test files, 2393 passed; build OK.
- `npm run e2e`: exit 0, 351 passed, 22 skipped (as before, by design), 0 failed, 27 minutes, the sweep and the first-value test included.
- **Break checks,** each seen red and restored: "Clear" with no handler ("nothing"); the draft's "Copied" pushed below the fold ("only out of view"); the footer's "Plans" at 30 by 30; `transition: all` on one rule. My first try at the second one, on Settings, did not go red because nothing there depended on that line.
- GitHub: left to the reviewer.

## The 4D lines

- **Measured:** real dead clicks: 2 before, 0 after; one refused save said out of view, now in place. Time to first value: 2 clicks.
- **Cut and why:** copying the kit into `.claude/` (needs approval).
- **Left for Deploy:** the owner's look; the words; the `route_error` line on Vercel the first time something breaks.

## Closing

- **Out of scope:** new features, the AI prompts, prices, ECC's installer and hooks.
- **A failure that would surprise a junior engineer:** a button can be 42 px wide and still fail a "can you press its corners" test, because a round button has no corners.
- **Did we solve the right problem?** The sweep holds the owner's rule for every control that exists today. It cannot tell whether what a click shows is what the visitor hoped for.
