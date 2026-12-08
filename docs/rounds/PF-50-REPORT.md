# PF-50 report — The new look (Product Family), and PF-49's leftovers

Branch `pf-50-new-look`. Pushed, not merged. No AI call, no provider call, no package installed, no `.env*` file read.

## Decide before merging

1. **The panel around each page.** C.2's text asks for it, so it is built. The two approved app pictures show no panel. Taking it out is a small change.
2. **Secondary buttons have a faint edge** (the `border` colour, as C.3 says), well under 3:1. D asks 3:1 for borders of controls. Inputs, dropdowns and toggles use `border-control`; a button is named by its words. Say if buttons should use the darker edge too.
3. **"High" and "strong".** The headline and cards say "strong" (the round's own sentence); the pills and filters still say "High".
4. **On a phone the number cards sit under the list.** Above it, the first lead would start below the middle of the screen, which an older browser test (PF-9) forbids.
5. **The accent card repeats the headline's number** (strong fits). It is the first of the four.
6. **The home header** has "How it works", "Plans", "Privacy", "Enter access code" and "Find leads". Only "Try the demo" is filled, so each view keeps one main button; the mockup fills the header's button too. The mockup's "New" pill, floating cards and headline were not copied: the approved headline stays.
7. **A retired level disappears once turned off** ("Trainee", "Unpaid role"): it cannot be turned on again.
8. **The order of the level buttons** is PF-49's: Owner, C-level, VP, Director, Manager, Partner, Senior, Entry level. B.2 lists Partner second. I read that as a list of which levels, not their order; say if the order should change.

## What changed

- **Every page** uses the new colours, shapes and shadows, in light and in dark. The sidebar stands on the canvas, the page in a panel, the current place on a small raised layer.
- **Leads:** the answer first (a headline from the list), the confirmed profile under it, four number cards, then the list.
- **Home:** the soft blue sky, a large headline, two buttons, a framed picture of the Leads page cut off by the first screen, then the three steps. "Enter access code" opens the access-code box on "Find leads" with the cursor in it.
- **PF-49's leftovers:** the profile on the Leads page reads as the form writes it; eight levels are offered; after removing a chip or a buyer the focus goes to that field's picker; the 2 lint warnings are gone.
- **One filled button per view:** "Save name", the bulk bar's export, and "Suggest" / "Fill it in myself" (once a profile is shown) became plain buttons.

## Token mapping

Values are those of `docs/design/product-family-tokens.css`; `tests/tokens.test.ts` compares them.

| Old name | New | Light | Dark |
| - | - | - | - |
| paper | canvas | `#f3f4f6` | `#0a0b0d` |
| surface | surface | `#ffffff` | `#111216` |
| ink | ink | `#111318` | `#eceef2` |
| muted | ink-secondary | `#4b5160` | `#adb2bf` |
| line | border | `#dfe2e7` | `#2b2e35` |
| edge | border-control | `#8a919e` | `#6b7280` |
| accent | accent-pipefinch | `#2563eb` | `#7aa2ff` |
| accent-soft | accent-pipefinch-soft | `#eef3ff` | `#172242` |
| on-accent | on-accent | `#ffffff` | `#0a1430` |
| high, high-soft | removed: a High pill uses the accent | | |
| medium, medium-soft | removed: neutral pill; warnings use `warning` | | |
| low, low-soft | removed: neutral pill; hover uses `surface-hover` | | |

New: `surface-raised`, `-sunken`, `-hover`, `-selected`, `border-subtle`, `ink-tertiary`, `ink-disabled`, `success`, `warning`, `danger` (each with a soft ground), the shadows, the radii, and four sky colours for the home page alone (the only gradient).

## Numbers on the Leads page

| Card | Counted from |
| - | - |
| Strong fits | the list: leads with a High fit |
| Medium fits | the list |
| Leads in this list | the list |
| On the outreach board | leads of this list that are on this browser's board |

Nothing new is tracked or sent. When no demo lead fits, the cards are hidden and the headline says "No strong leads for this profile". "Real leads left this month" stays the line it was, as it is known only right after a live search.

**No chart.** A chart like the mockup's ("Leads found per search") needs a dated history of every search and its count. The app keeps only the latest list of each profile.

## Demo data check

The home picture shows the US example. I read `lib/demo/exampleLeads.ts`: every person and company is invented (names built on Sample, Example, Test, Demo and the German Muster, Beispiel, Exempel), with `example.com`, `.net`, `.org` addresses only. The picture is made by `e2e/homePicture.e2e.ts` (`npm run picture:home`) and kept in `public/home/`, one wide and one for phones.

## New wording (DRAFT)

- "1 strong lead for this profile"
- "No strong leads for this profile"
- "Strong fits" / "Strong fit"
- "Medium fits" / "Medium fit"
- "Leads in this list" / "Lead in this list"
- Picture text for screen readers: "The Leads page: a headline, four numbers and a ranked list of invented leads, each with its fit."

Approved by the round file: "{n} strong leads for this profile", "Enter access code". The fourth card uses PF-35's "On the outreach board", still DRAFT.

## Before and after

`screenshots/pf-50/`: `before-` and `after-`, then `home`, `leads`, `profile`, `settings`, then `desktop` or `phone`, then `light` or `dark`.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 88 test files, 2317 passed; build OK.
- `npm run e2e`: exit 0, 173 passed, 11 skipped (tests that run on one screen size only, and the picture makers).
- Break checks, each seen red and restored: (1) the dark accent set to the old `#7aa7ff` turned two token tests red (the light accent has the same value before and after); (2) with a held "Trainee" no longer shown, its browser test turned red; (3) with the shared names function removed, its test turned red.
- Tests whose expectations changed because the round changed the design: `tests/theme.test.ts`, `tests/pickers.test.ts`, `e2e/pf49.e2e.ts`, `e2e/look.e2e.ts`. No older layout rule was loosened.

## The 4D lines

- **Measured:** token values against the design file; contrast pairs in both themes (`tests/theme.test.ts`); accessibility scans of every page in light and dark, computer and phone; I looked at all 16 "after" pictures and at plans, import, not-found, the outreach panel, the lead panel, saved lists and the "nothing fits" view. Fixed from looking: uneven number cards on phones, the home header, two filled buttons and missing gaps in "nothing fits", the file chooser's text. Privacy was scanned, not looked at.
- **Cut and why:** any chart (no data for it); a "New" pill and floating cards (optional, and they would need new claims); a change pill on the numbers (the app has nothing to compare with).
- **Left for Deploy:** the reviewer's merge; the owner's approval of the DRAFT words; the owner's try on the live site on a phone and a computer.

## Closing

- **Out of scope:** the browser-tab icon is still Next.js's default; the README's pictures and `docs/rounds/pf-9/` show the old look; on a phone the first lead starts about 24 px lower than before (397 px at most, limit 422).
- **A failure that would surprise a junior engineer:** a screenshot made by stretching the window to the page's height also stretched the home page's first screen, which is sized by the window, so the picture showed a layout no visitor gets. The home page is now photographed with the window left as it is.
- **Did we solve the right problem?** Yes for "one look, shared by four products". Whether the headline and numbers help someone decide whom to write to first is not tested. With demo data "2 strong leads" is a small, honest answer.
