# PF-52 report — Grey on the phone, clearer field borders, more space on Leads

Branch `pf-52-touches`. Pushed, not merged. No AI call, no provider call, no package installed, no `.env*` file read.

## Decide before merging

1. **One border is now a little darker than the design file's.** Fields, dropdowns and toggles use a new shared token, `field-edge`: `#848b98` in light (3.11 to 1 on the grey), where the design file's `#8a919e` reaches 2.88. Dark is unchanged. The design file is shared by four products; it may want the same value.
2. **To keep five leads on the screen, three things on the Leads page are a little tighter on a computer:** the number cards are 8 px lower, and there is 4 px less under the headline and 4 px less inside the note above the list. Without this the opened gaps pushed the fifth lead off a 1280 by 800 window on GitHub's Linux (812.5 px of 800). It now ends at 780.5 px here, and at 796.5 px when the note takes two lines, so one more line above the list would break PF-9's rule. A real search shows an extra line there; I did not measure it.
3. **The phone keeps the thin line under its top bar.** A computer has none. It shows where the list scrolls under the bar.

## What changed

- **Phone:** every page of the app stands on the grey canvas, with the cards and the list white (in dark: raised) on it.
- **Borders:** every field, dropdown and toggle has the one new border, wherever it stands.
- **Leads page, computer:** 20 px above and under the number cards (before: 10 and 8). The headline and its three folded boxes stay together. The cards are 72 px high (before: 80).
- **Phone, first lead:** it starts where it did, 381.5 px (example) and 397.5 px (searched or saved); the limit is 422.
- **Pictures remade:** the README's eight, the home page's two and the four in `docs/rounds/pf-9/` (the case study shows two of them).

No new words for users.

## Pictures

`screenshots/pf-52/`: `leads` or `find-leads`, then `desktop` or `phone`, then `light` or `dark`.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 90 test files, 2331 passed; build OK.
- `npm run e2e`: exit 0, 198 passed, 18 skipped (tests for one screen size only, and the picture makers).
- Break check: with the border lightened back to `#8a919e`, the contrast test failed ("edge field-edge on paper: expected 2.88 to be greater than or equal to 3"); restored, it passed.
- Two tests changed their expected value because the round changed the look: the phone's ground in `e2e/pf51.e2e.ts`, and the colour list in `tests/theme.test.ts`.

## The 4D lines

- **Measured:** contrast of the new border on all four grounds, light and dark, in a unit test; in a browser, that no box lies between a page and the grey, that every field on the grey reaches 3 to 1, the 20 px, and where the first and fifth lead sit. I looked at the eight new pictures beside the approved one.
- **Cut and why:** the approved picture's single card around the list and its heading (not part of this round, so the filters still stand on the grey).
- **Left for Deploy:** the owner's try on the live site, on a real phone.

## Closing

- **Out of scope:** GitHub's browser test job took 12 of the 15 minutes it is allowed; a few more rounds of tests will need a higher limit or fewer repeats. Safari and a real phone are untested. The spaces between the cards on "Find leads" are unchanged. The buttons keep their faint edge, as the reviewer chose in PF-50.
- **A failure that would surprise a junior engineer:** every test passed on the Mac and GitHub failed. One sentence above the list fits on one line on a Mac and takes two on Linux. A browser test now makes that second line on any machine. GitHub's first run of this round failed on this.
- **Did we solve the right problem?** Yes for the three points. Whether the grey phone and the clearer borders help someone is not tested; that needs real people, the suggested next round.
