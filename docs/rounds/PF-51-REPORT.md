# PF-51 report — No panel, "Strong" everywhere, the tab icon

Branch `pf-51-polish`. Pushed, not merged. No AI call, no provider call, no package installed, no `.env*` file read.

## Decide before merging

1. **The phone's ground stays white.** The round says a phone is unchanged apart from the panel's edge, and a phone never had an edge. So only a computer stands on the grey canvas. Grey on a phone too is a one-line change.
2. **The filter dropdowns now stand on the grey canvas.** In light, their border reaches 2.88 to 1 against the grey, just under the 3 to 1 asked of a control's border (against their own white they pass). The approved picture's search box is fainter still. Keep, or darken the border, or put the filters in a card?
3. **Settings, Privacy and Plans now start under the title.** They were centred; without the panel the title and the cards no longer lined up. My addition.
4. **The case study changed:** "10 real leads, all High fit" now says "all Strong fit", and its two pictures are new. The owner approved that document before, so please see it.
5. **The space between blocks on the Leads page** is 8 to 12 px, against 22 px in the approved picture. The round named only the outer spacing, and the closer blocks keep the list high. Say if it should open up.

## What changed

- **No panel** on any page of the app. Top bar, headline, cards and list stand on the canvas with the approved picture's outer spacing.
- **"Strong", "Medium", "Low"** on pills, the fit filter, the lead panel, "How fit is decided" and the downloaded file, which wrote "high", "medium", "low" before. Saved data is unchanged.
- **The browser tab** has Pipefinch's mark; a phone's home screen has a picture of it. Next.js's default is deleted.
- **Pictures remade:** all eight of the README (four of them dark or phone, as they showed "High" too), the home page's two, and the four in `docs/rounds/pf-9/` (the case study shows two of them).

## New words (DRAFT)

- README, the first picture's description: "The first page: the promise, a way into the demo and a picture of the Leads page with invented leads" (the old one described the page before PF-50).
- `docs/RANKING.md`: "The screens and the downloaded file call the three levels Strong, Medium and Low (the owner, 2026-12-08). In the code and in what a browser keeps, a Strong fit is still `high`."

"Strong: every point is met." is marked approved, as it is the old sentence with the owner's chosen word.

## Pictures

`screenshots/pf-51/`: `leads`, `profile`, `settings`, then `desktop` or `phone`, then `light` or `dark`.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 90 test files, 2330 passed; build OK.
- `npm run e2e`: exit 0, 184 passed, 16 skipped (tests for one screen size only, and the picture makers).
- Break checks, each seen red and restored: (1) "High" written on the pill turned a unit test and a browser test red; (2) the panel's border put back turned the look test red on the Leads page.
- Two tests changed their expected value because the round changed the file's words: `tests/csvExport.test.ts`, `tests/board.test.ts`.
- **GitHub's first two runs failed** on the new look test alone: it measured the right-hand space from the window's edge, and on Linux 15 px beside the page are kept for a scroll bar. It now measures from the page's edge; the expected 28 px did not change. For this, browser test failures are now also written as notes on GitHub's run (`playwright.config.ts`).

## The 4D lines

- **Measured:** in a browser at 1280 px, the 18, 28, 32 and 12 px around the page, and the content starting under the title at 1280 and 1800 px; on a phone the first lead starts where it did (397 px at most, limit 422). I looked at all 12 new pictures, the remade README and home pictures, the outreach board and the privacy page.
- **Cut and why:** the approved picture's search box, chart and extra cards (not part of this round); a `favicon.ico` for browsers that cannot show an SVG icon (the round asked for SVG and PNG).
- **Left for Deploy:** the owner's try on the live site, on a phone and a computer, including the icon in a real tab.

## Closing

- **Out of scope:** the tab icon was checked as a file and a link in Chromium only, not seen in a real tab, and Safari is untested. Older pictures in `screenshots/pf-49/` and `pf-50/` still show "High"; they are records of those rounds. The evaluation tables the builder prints still say "High".
- **A failure that would surprise a junior engineer:** a test can search every sentence for "High" and pass while the public pages still show it, inside pictures. The README's, the home page's and the case study's had to be taken again.
- **Did we solve the right problem?** Yes for matching the approved pictures. Whether "Strong" and the open page help someone choose whom to write to is not tested; that needs real people, the suggested next round.
