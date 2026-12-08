# PF-54 report — The kept search in the card, then depth, glow and glass

Branch `pf-54-depth`. Pushed, not merged. No AI call, no provider call, no package installed, no `.env*` file read.

## Decide before merging

1. **Merging puts this look live until "Signal" replaces it.** `docs/design/own-look/` and `docs/rounds/PF-55.md` arrived while this round was running. PF-55 says to merge PF-54 and build on it, so nothing here was changed for it. If visitors should never see the in-between look, merge after PF-55. Neither new item is committed or built here: that is PF-55's first step.
2. **The home page no longer has a theme button.** It is dark in both settings, so the button would change nothing. The app keeps it.
3. **The spare room for five leads is small:** 17 px on a computer and 17 px on a phone (a search reopened from Saved lists).

## What changed

- **"Your last search was kept in this browser."** now stands inside the list's card, with "Open the saved leads" as a link. After a reload, five leads fit.
- **The two sentences of a real search** have a thin upright line between them. A line each does not fit (806 px of 800), and a drawn line adds no word and nothing for a screen reader.
- **Home page:** dark, with glow, two light ribbons, a floating glass navigation, a headline that fades to light blue, the app picture tilted in a glass frame, and two small floating cards (one invented lead with its reason; the count of Strong fits, both from the example list by code). Same words and sections as before.
- **App:** glass sidebar and top bar, the first number card in a blue gradient, cards that lift under the pointer, each lead its own row with a coloured edge on the left. Light and dark.
- **Motion:** one load sequence on the home page, then slow ribbons and glow. All of it, and every fade, stops for a visitor who asks for less motion.
- Public pictures remade: the README's, the home page's two and the four in `docs/rounds/pf-9/`.

New words for users: none.

## Where the leads are (measured on the Mac)

| State | Computer: fifth lead ends (limit 800) | Phone: first lead starts (limit 422) |
|---|---|---|
| After a reload | 830.5 → **779** | 437.5 → **389** |
| After a real search (stubbed) | 788 → **783** (other examples: 733 to 751) | 389.5 → **389** |
| A real search reopened from Saved lists | 788 → **783** | 405.5 → **405** |
| Demo and example lists | **733 to 779** | **357 to 373** |

## Where it differs from the mockups, and why

Compared with Pipefinch's own mockups in `docs/design/new-direction/`, which arrived during the round (committed unchanged).

**Home page**
- No "New" chip, new headline, chart, extra sections or closing call: this round keeps today's words and sections.
- The navigation's "Find leads" is see-through, so each view has one filled button.
- Only the navigation blurs. The frame and floating cards are see-through without blur, because of the limit of two.
- The ribbons end under the navigation, stay clear of the headline and are smaller on a phone. The floating cards are hidden on narrow screens.

**App**
- No overview page, chart or search bar: those are new features.
- Number cards keep their size, with no progress bar or tags, so that five leads fit.
- A lead's coloured edge is blue, grey or faint, not green, amber or red: fit colours have been neutral since PF-50.
- Cards with fields or tables do not lift, which would trap their dropdown lists.
- The top bar's glass is more solid and the gradient card darker, so that text stays readable.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 91 test files, 2352 passed; build OK.
- `npm run e2e`: exit 0, 241 passed, 19 skipped (9.4 minutes).
- On GitHub (commit `c597ce9`): `verify` passed; the browser tests passed, 241 passed, 19 skipped, none needed a second try. That job took 15 minutes 23 seconds of its 25 (PF-53: 11 minutes 22 seconds), so there is less room than before.
- Break checks, each seen red and then restored:
  1. Kept line back above the card: its browser test failed.
  2. Reduced-motion rule removed: the unit test failed, and the browser test found the ribbons, glow and load sequence running.
  3. The website's grey text made fainter: three contrast tests failed.
- **Older tests changed, because the new look replaces what they held:** `theme.test.ts` (the old sky colours; "only one gradient" is now "cards are flat and pages add no gradients"), `look.e2e.ts` (the theme is tried on Leads, and waits for the fade), `pf51.e2e.ts` (the top bar is glass, no longer solid), `plans.e2e.ts` and `sweep.e2e.ts` (they wait for the load sequence to end).
- New: `tests/depth.test.ts` (contrast on every glass surface, blur count, reduced motion) and `e2e/pf54.e2e.ts`.
- Pictures: `screenshots/pf-54/`.

## The 4D lines

- **Measured:** lead positions (table above); contrast of text on each glass surface against the darkest and lightest ground, light and dark; white text on the gradient card at its lightest point; no running animation with reduced motion; at most two blurred layers.
- **Cut and why:** the mockup items listed above.
- **Left for Deploy:** the owner's look at the live site, on a phone and a computer. Safari, a real phone and how smooth the motion is there are untested.

## Closing

- **Out of scope:** "Signal" (PF-55); how leads are found or ranked; anything with AI or a provider.
- **A failure that would surprise a junior engineer:** on a phone the lead rows had no right edge while the test for that edge passed. It checked the last cell of the row, which a phone hides.
- **Did we solve the right problem?** The kept search: yes. The new look: built as asked, but the owner chose another during the round. What carries over to PF-55 is the five-leads rule in every state and the checks for contrast, motion and blur.
