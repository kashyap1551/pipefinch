# PF-53 report — The Leads page after a search, the list's card, room for the browser tests

Branch `pf-53-search-state`. Pushed, not merged. No AI call, no provider call, no package installed, no `.env*` file read.

## Decide before merging

1. **One state still breaks the rule, and this round did not ask for it.** After a reload, the page shows "Your last search was kept in this browser." with a button, above everything. There the fifth lead ends at **830.5 px of 800**, and on a phone the first lead starts at **437.5 px** (limit 422). Two options: (a) move that offer into the list's card, as one line with the same words and a link instead of the button; (b) leave it, as it shows only until it is pressed or a new search is made. **I recommend (a).** I have not built or measured it.
2. **The two sentences of a real search now run on after each other,** with a small gap: "Real leads left this month: about 61   Free version: …". A line each does not fit (806 px). If the gap reads badly, a full stop after the number would be a change of wording.
3. **The spare room is small:** 12 px on a computer, 16.5 px on a phone (a reopened search). A longer profile of a user's own, or longer job titles, can push the fifth lead off. The test holds the rule for the five examples and invented leads, not for every possible search.

## What changed

- **The list is one card,** as in the approved picture: heading, filters, count, note, table. It is the same on "Import CSV". The note has no box of its own.
- To fit it: the filters are 36 px high (were 42), the heading is 16 px as in `kit.css` (was 18), the table's head row is 4 px lower, and "Plans" is an ordinary link inside its sentence (it made that line 36 px high). The note's text is 13 px on a computer (was 12) and 12 px on a phone (as before).
- **GitHub's browser test job may take 25 minutes** (was 15).
- Public pictures remade: the README's, the home page's two and the four in `docs/rounds/pf-9/`.

New words for users: none.

## Where the leads are (measured on the Mac)

| State | Computer: fifth lead ends (limit 800) | Phone: first lead starts (limit 422) |
|---|---|---|
| After a real search (stubbed) | 836 → **788** (other examples: 738 to 756) | 433.5 → **389.5** |
| A real search reopened from Saved lists | 836 → **788** | 449.5 → **405.5** |
| The example, before any search | 780.5 → **766.5** | 381.5 → **357.5** |
| After a demo search | → **738.5 to 784.5** | 397.5 → **373.5** |

## Browser test time

Whole run on the Mac: 8.0 minutes. The three slowest files: `polish.e2e.ts` 45.7 s, `pf52.e2e.ts` 42.3 s, `look.e2e.ts` 39.9 s. The new `pf53.e2e.ts` adds 28.5 s.

On GitHub (commit `099a98c`) the browser test job took 11 minutes 22 seconds of its 25; the tests themselves 10.7 minutes. 214 passed, 18 skipped, none needed a second try. `verify` passed too.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 90 test files, 2331 passed; build OK.
- `npm run e2e`: exit 0, 214 passed, 18 skipped.
- Break check: with one more line above the list, the fifth-lead tests failed (806 px of 800). Line removed.
- `e2e/pf52.e2e.ts` changed in three places, because the round moved things: the filters' border is now checked against the card as well as the grey; the 20 px is measured to the card; its two-line note is 36 px high (was 32).
- Pictures: `screenshots/pf-53/`, `leads-searched`, then `desktop` or `phone`, then `light` or `dark`.

## The 4D lines

- **Measured:** the fifth lead (computer) and first lead (phone) after a stubbed real search for all five examples and after reopening it, light and dark, with the note forced onto two lines on a computer; that heading, note, filters and table share one raised card; accessibility checks on it. I looked at the four pictures beside the approved one.
- **Cut and why:** the picture's note at the right of the heading (the filters need that row, so the note stands under it); the reload offer (point 1).
- **Left for Deploy:** the owner's try on the live site, on a phone and a computer.

## Closing

- **Out of scope:** the reload offer (point 1). Safari and a real phone are untested. The design files still give `--border-control` as `#8a919e`; the reviewer's `#848b98` is not written into them here.
- **A failure that would surprise a junior engineer:** every layout test passed while every real search broke the rule, by 36 px. All of them used demo lists, and only a real search adds the two extra sentences.
- **Did we solve the right problem?** Yes for the search itself. The reload state shows the rule is only held where a test makes the state.
