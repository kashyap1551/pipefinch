# PF-86 report: a seller's walk

16 December 2026. Branch `pf-86-walk`, from `origin/main` (which holds PF-85). Round file: docs/rounds/PF-86.md. **No paid call; no key, no `.env` file touched; nothing left the machine.**

## What was done

- **The walk.** The production build, demo data only, in a real browser: computer 1280x800 and phone 390x844, each light and dark. 23 steps from the first page to a page that does not exist, so 92 pictures (`screenshots/pf-86/`), with the machine's measures (`measures.json`). The public demo has no "describe your business" step (AI is off there), so that step was shown a second way: the page as it looks with AI on, with the answer made in the browser. Nothing was paid or sent.
- **The judging.** Every screen against Nielsen's 10 heuristics: **16 issues**, each with its picture, heuristic and severity (0 to 4) in docs/rounds/PF-86-issues.md. **Nothing blocked the task** (no severity 4). Five are severity 3, eight are 2 and three are 1.
- **The fixes.** The top five that need no new feature, each with a test first (tests/pf86.test.ts, e2e/pf86.e2e.ts on computer and phone):

| # | Issue | Fix |
| - | - | - |
| 1 | An export says nothing (sev 3) | After a download the page says "Downloaded pipefinch-hubspot.csv. Leads in it: 8." above the list, and scrolls it into sight |
| 2 | On a phone the profile is ~1,000 px below the form (sev 3) | A link "Your profile is below. Check it before you confirm." under the box, phone only; it takes the reader and the keyboard to the profile |
| 3 | The first page promises a description the demo does not take (sev 3) | The note under the buttons adds: "On the demo you choose an example instead of describing your business." |
| 4 | A box that nothing reads (sev 3) | With AI off, under the box: "AI is off on this demo, so this text is not read. Choose an example, or fill in the profile yourself." (not shown when an example fills the box) |
| 6 | A draft with no name, and no word where to put it (sev 2) | Under a draft: "Your name is not on this draft. Save it under Email sign-off in Settings and new drafts carry it." with a link; gone once a name is saved |

- **Not fixed, on purpose.** Issue 5 (severity 3): the first email does not use the research; that needs a feature. Issues 7 to 16 (severity 2 and 1). Issue 7 ("not enough information" under "Never sell to these industries") is the next one in reach.
- **After the fixes** the walk was taken again for the steps they touch (`screenshots/pf-86-after/`, 10 pictures): the line after the export is in sight on a phone, and the note under the box shows. axe found nothing.

## Checks

- `npm run verify`: green after the fixes (131 files, 3,084 tests, lint 0 errors 0 warnings, build OK).
- The new browser tests (5 tests, two sizes) and the home, look, panel, polish and profile specs: 105 passed, 5 skipped, 0 failed (before the full run below).
- Full browser run (`npm run e2e`, port 3203; the server on 3200 from an earlier round was not touched): see the last line of this file.

## Needs the owner

- **Six sentences are DRAFT** (docs/WORDS-TO-APPROVE.md, "On the site"; rows in docs/WORDING.md): the five above and the link "Open Settings". Nothing else changed in wording.
- **The judging is an AI's reading of pictures, not a test with people.** The severities are the builder's. Issue 5 is the largest open one.

## Limits

- The phone's menu drawer was not photographed (the walk opens it to click, but takes no picture of it).
- No error state is on the walk's path; the errors were covered in PF-79.
- The step with AI on uses an answer made in the browser, so what the real AI says was not part of the walk. From that step on, `measures.json` lists a React hydration error (#418); it comes from the walk's own rewrite of the page for that step, and the steps before it have none.
- The pictures are 11 MB (`screenshots/pf-86`) and 1.4 MB (`screenshots/pf-86-after`) in the repository.
- The changed `screenshots/pf-64` files in the working tree are from live checks of earlier rounds; they were not committed.
