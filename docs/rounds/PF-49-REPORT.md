# PF-49 report — The profile form, easier

Branch `pf-49-profile-form`. Pushed, not merged. No AI call, no provider call, no package installed, no `.env*` file read.

## Decide before merging
1. **No "Head" button.** The round names "Head" among the labels, but the lead data has no such level. Adding it would have changed what is sent. The ranking already counts "Head of …" job titles as Director.
2. **The Leads page still shows raw codes** in "Your confirmed profile": "operations: director, vp". The round covered the form only. I recommend fixing it in a next round.
3. **On a Mac the arrow keys no longer open a dropdown** in the profile form. They move the highlight in the closed box, and Enter adds. This is what stops other systems from adding items while someone only moves through the list.

## What changed
- **One action per choice.** Picking a size, a country or a department adds it. The "Add" buttons are gone. The dropdown goes back to its placeholder and keeps the keyboard focus.
- **Chosen items sit above their picker**, industries included. Screen readers hear "United States added".
- **Buyers** is one row per department with all ten levels as on/off buttons, and "Add a department" below. At three departments the picker says it is full.
- **Dropdown arrows** are the same everywhere, 12 px from the right border and centred.
- **What is sent to the server is the same.**

## Before and after
All in `screenshots/pf-49/`, each for `desktop` and `phone`, `light` and `dark`:

| | Before | After |
| - | - | - |
| The whole page | `before-form-{desktop,phone}-{light,dark}.png` | `after-form-{desktop,phone}-{light,dark}.png` |
| The industry list open | `before-open-{desktop,phone}-{light,dark}.png` | `after-open-{desktop,phone}-{light,dark}.png` |

A browser's own dropdown cannot be photographed open, so the open picture shows the industry list.

## New wording (DRAFT)
- "Who signs or uses what you sell: their department and how senior they are."
- "Add a department"
- "Owner", "C-level", "VP", "Director", "Manager"
- Not named in the round: "Partner", "Senior", "Entry level", "Trainee", "Unpaid role"
- "Any role (owners and top managers)" (the approved words, now with a capital)
- "a buyer without a role needs the level Owner or C-level"

A department with no level shows the already approved "No level chosen: any level".

## Checks
- `npm run verify`: exit 0. tsc OK; lint 0 errors, 2 warnings; 85 test files, 2300 passed; build OK.
- `npm run e2e`: exit 0, 161 passed, 9 skipped.
- Break check: with "Add" put back on company size, the new mouse test turned red (at its "no Add button" line), and so did the older "any industry" test, which picks a size in one action and then could not search. Restored; all pass.
- Two older browser tests lost their "press Add" lines. No expected value changed.

## The 4D lines
- **Measured:** 16 new unit tests; 8 new browser tests, each on computer and phone size, including keyboard only and an accessibility scan in light and dark. The arrow is checked on the profile form, the leads filters, the CRM picker and Settings, and I looked at those pictures. The other two dropdowns (Import, Outreach) are covered by a code check that they use the shared style.
- **Cut and why:** a "Head" level (not in the data); readable level names on the Leads page (outside the round).
- **Left for Deploy:** the reviewer's merge; the owner's approval of the DRAFT words; one try by the owner on the live site.

## Closing
- **Out of scope:** where the focus goes after removing a chip or a row (it is lost, as before); the industry names' small letters.
- **A failure that would surprise a junior engineer:** "add on pick" with a plain dropdown looks right with a mouse, but on some computers an arrow key already counts as a pick. The page handles those keys itself. It was tested only in the test browser on this Mac: not on Windows, not on a real phone, not with a real screen reader.
- **Did we solve the right problem?** Yes for the owner's three points. Whether "Buyers" now makes sense to a new visitor is not tested; ten level buttons per department is a lot to read on a phone.
