# PF-55 report — Pipefinch's own look, "Signal"

Branch `pf-55-signal`, built on `pf-54-depth`. Pushed, not merged. No AI call, no provider call, no package installed, no `.env*` file read.

## Decide before merging

1. **`main` did not have PF-54 yet when this was written.** This branch holds PF-54's commits, so merging it brings both. Visitors would then go straight from today's look to Signal.
2. **In a dark setting the home page's lower part is navy.** The mockup shows only the light one, and the round asks for light and dark. The navy hero and band are the same in both.
3. **Some mockup lines are missing, because they are new words:** the navy band has no heading, the last button stands without a headline over it, and the footer has no credit line. If you want them, write them and they go in as DRAFT.
4. **The spare room for five leads is small:** 22 px on a computer and 20 px on a phone (a search reopened from Saved lists).

## What changed

- **Home page:** a navy hero with slowly pulsing rings, three initials inside the headline and two glass chips with a person each; the app in a laptop, rising into a light body; the three steps on a timeline; three lead cards (Strong, Medium, Low); a navy band; a last "Find leads" button.
- **Every person on it is from the example list, picked by code.** Nothing about them is typed in.
- **App:** navy sidebar (the phone's menu too), pale blue-grey canvas, white cards with blue-tinted shadows, blue number card with faint rings, pill buttons and a pill industry search. Dark: navy canvas, cards in `#0c1430`.
- **Gone from PF-54:** the ribbons, the grid, the glass sidebar and top bar, and the separate lead rows with coloured edges.
- **Motion:** one load sequence, the rings pulse, the chips float. All of it stops for a visitor who asks for less.
- Public pictures remade: the home page's two, the README's eight and the four in `docs/rounds/pf-9/`.

## New DRAFT words

None. The home page reuses sentences that are already approved.

## Where the leads are (measured on the Mac)

| State | Computer: fifth lead ends (limit 800) | Phone: first lead starts (limit 422) |
|---|---|---|
| Example and demo lists | 728.5 to 774.5 | 353.5 to 369.5 |
| After a real search (stubbed), five examples | 728 to 778 | 385.5 |
| After a reload | 774.5 | 385.5 |
| A real search reopened from Saved lists | 778 | 401.5 |

## Where it differs from the mockups, and why

**Home page**
- Today's approved words and menu: no "Example list", "Find my leads", "Built to be checked" or "Find your first strong leads".
- The heading over the lead cards is "How fit is decided", with its three rules. Each card also shows the record's field behind its reason.
- The softer white text on navy is stronger (84%, not 72%), so that it can be read where the navy glows.
- On narrow screens the chips stand under the buttons, not on the sides.
- On a phone the picture is the phone-sized one in a dark frame, with no laptop base, so that it can be read.
- The see-through button does not blur: only the two chips do (the limit is two).

**App**
- No overview page, chart, search over leads, notification button, monthly bar or help box in the sidebar. Those would be new features.
- The title sits in a white pill; the mockup has a search field there.
- Number cards stay small, so that five leads fit. In dark the first one stays blue (the dark mockup draws it navy by accident: one of its rules overrides another).
- The blue card is a little darker than the mockup's: white on its lightest blue would have been 3.7 to 1, under the 4.5 needed.
- Only the industry search is a pill. Other fields and dropdowns keep their 12 px corners.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 92 test files, 2373 passed; build OK.
- `npm run e2e`: exit 0, 245 passed, 19 skipped (10.6 minutes).
- On GitHub (commit `55b7879`): `verify` passed; the browser tests passed, 245 passed, 19 skipped. That job took 15 minutes of its 25 (PF-54: 15 minutes 23 seconds).
- Contrast is measured for white on the navy (sidebar, hero, band), white on the blue card at its lightest point, and text on the light and dark canvas.
- Break checks, each seen red in a unit test and a browser test, then restored:
  1. A name typed into a home chip.
  2. The reduced-motion rule removed.
  3. The sidebar text made fainter than AA.
- **Older tests changed, because Signal replaces what they held:** `depth.test.ts` (rewritten), `tokens.test.ts` (canvas, cards and navies are now read from Signal's mockups), `theme.test.ts` (colour names), `look`, `pf51`, `pf52` and `pf53` browser tests (colours; the top bar is solid), `pf54` (replaced by `pf55`, which keeps its motion, blur and hover checks).
- Pictures: `screenshots/pf-55/` (and the phone's menu).

## The 4D lines

- **Measured:** lead positions (table above); contrast on every navy, blue and canvas ground; no running animation with reduced motion; two blurred layers on the home page, none in the app.
- **Cut and why:** the mockup items listed above.
- **Left for Deploy:** the owner's look at the live site, on a phone and a computer. Safari, a real phone and how smooth the motion is there are untested.

## Closing

- **Out of scope:** how leads are found or ranked; anything with AI or a provider; new features to fill the mockups.
- **A failure that would surprise a junior engineer:** the phone's menu had no background at all, so its white words lay over the page behind. The unit test passed (the style rule named the right colours) and so did the older accessibility scan of the open menu. The colour names were defined on the sidebar inside the menu, not on the menu itself, so the rule had nothing to paint with. The new browser test reads the painted background and caught it.
- **Did we solve the right problem?** The look the owner chose is built. Whether it helps anyone find leads is not known: no real person has used Pipefinch yet.
