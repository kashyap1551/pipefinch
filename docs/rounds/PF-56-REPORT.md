# PF-56 report — Safari and Firefox engines, keyboard, and screen readers

Branch `pf-56-browsers`. Pushed, not merged. `main` already has PF-54 and PF-55 (pull request #42), so merging this adds PF-56 only. No AI call, no provider call, no package installed, no `.env*` file read.

## Decide before merging

1. **Three public sentences stop being true.** I did not edit them, because they are approved words:
   - README, "The CSV files have not been test-imported …, and the browser tests run in Chromium only."
   - Case study, "The browser tests run in Chromium only; no test on Safari, Firefox or a screen reader is recorded."
   - Case study, "What I would do next", item 5: "Test on Safari, Firefox and a screen reader, since the browser tests run in Chromium only."

   PF-57 puts corrected sentences in the private draft for the owner.
2. **Two new DRAFT sentences** (below). Only a screen reader says them.
3. **The browser job's time:** 18 of 25 minutes on GitHub. One or two more rounds like this and it needs splitting or a longer limit.

## What each engine showed

| Engine | Where it ran | What it showed |
|---|---|---|
| Safari's engine (WebKit) | This Mac and GitHub | No layout, motion or focus difference from Chromium on the pages tried. |
| Firefox | GitHub only (not installed on this Mac) | No layout or motion difference. Two problems with the tests themselves, below. |

The smoke set: the home page, Find leads with the example, Leads (fresh and reloaded), Saved lists, Outreach, Settings, and one phone size. This is Safari's engine, not Safari itself.

**Firefox failed twice before it passed. Neither is something a visitor can meet.**
- The test put the keyboard on a lead by script after mouse clicks, and Firefox shows no ring for that. It now gets there with Tab, with the same expectation.
- The page **crashed** on ticking a lead. Temporary probes showed that this happens only after our accessibility scan has run on the page; the same steps without it (panel opened and closed, screenshots, ring measure) never crashed. So the scan is left out in Firefox. It still runs in WebKit and Chromium.

## What was fixed

**Keyboard**
1. On Find leads, the "Confirm" bar at the foot covered the field the keyboard was on.
2. In Settings, the top bar covered a field when the keyboard went back up to it.
3. A side panel could itself take the keyboard, with no visible ring.
4. The date field on Outreach showed no ring on its calendar button.
5. The export menu stayed open over the boxes under it after the keyboard left it.
6. Some buttons left the keyboard on nothing when pressed: add to outreach and find email in a lead's panel, draft email, rename and delete a saved list, delete everything (cancel), forget a name or an address, send to CRM, clear the picks, show the leads anyway, and a search that fails. The keyboard now goes to what takes the button's place, or back to where the step began.

**Screen readers**

7. The end of a search was not announced. It now is, with the number of leads.
8. The home page's top menu had no name. It is now "Pipefinch".

The filters' count ("8 of 8 leads") was already announced.

## What is listed, not fixed

- After a search, or opening a saved list, the keyboard is not moved to the new page's heading.
- In WebKit and Firefox only a lead's panel and the phone's menu are tried by keyboard. The full keyboard and screen-reader tests run in Chromium, at computer and phone size.
- Nothing was listened to with a real screen reader. The tests read what the browser would hand to one.

## New DRAFT words

- Search finished: {count} leads.
- Search finished: 1 lead.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 92 test files, 2375 passed; build OK.
- `npm run e2e`: exit 0, 285 passed, 22 skipped (11.4 minutes). Two focus checks were added after that run; their two files then passed (18 of 18).
- On GitHub (commit `02052fa`): all checks passed. The engines job took 1 minute 27 seconds of its 20 (6 tests). The main browser job passed 282, skipped 22, and took **18 minutes of its 25** (15 before this round, because of the new keyboard tests).
- Break checks, each seen red, then restored:
  1. The focus ring removed (red in Chromium and WebKit).
  2. A second h1 on Leads.
  3. The theme button's name taken away.

## The 4D lines

- **Measured:** every Tab stop on 11 page states, at computer and phone size, has a ring that reaches 3 to 1 and is not covered; one h1, header, navigation and main, and headings in order, on each page.
- **Cut and why:** the full browser tests on WebKit and Firefox. The round asked for a smoke set, and the full set would not fit the job's time.
- **Left for Deploy:** a real iPhone, and VoiceOver by the owner.

## Closing

- **Out of scope:** how leads are found or ranked; AI or a provider; the look.
- **A failure that would surprise a junior engineer:** the accessibility scan passed on every page while the keyboard sat hidden under the "Confirm" bar. The ring existed in the styles; it was covered on screen. Only picturing each focused thing found it.
- **Did we solve the right problem?** The keyboard problems were real and a visitor without a mouse would have met them. Whether the app makes sense when heard is still unknown: no one has used it with a screen reader.
