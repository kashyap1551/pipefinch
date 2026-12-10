# PF-72 report: launch-day check of the live site

Branch `pf-72-final-check`, from `main` at 0ddb893. Pushed, not merged. No AI call, no paid call, no access code typed. GitHub: left to the reviewer.

## Merge this: one thing on the live site is broken

**On the home page, the button "Open the demo" on the product picture is blank:** white words on a white button, at both sizes, light and dark. A click still opens the demo, and "Try the demo" above it is fine.

Fixed on this branch with one CSS rule. It is live only after a merge to `main`.

**This round ended after the 13:00 launch time** (the fix was ready at about 16:30), and `main` had not changed, so the live site still had the blank button then.

Before and after: [live](../pictures/pf-72/open-the-demo-before-live.jpg), [fixed](../pictures/pf-72/open-the-demo-after-fix.jpg).

Cause: the link has the navy colour set (words white) and the white button style (words navy), and the first always won. It came in with PF-68. No test saw it: the words were there, the click worked, and the accessibility scanner did not flag it.

## What was checked on the live site (read only)

| Check | Count | Result |
| - | - | - |
| `npm run smoke:live` | 104 checks | all passed, "SHIP" |
| Pages at 1280×800 and 390×844, light and dark: status, console errors, failed requests, off-screen, overlap, pictures, axe | 56 views (10 pages, the demo's leads, a lead's panel, its draft, an unknown address) | no problem found |
| Links on the live pages, in the README, the documents it links to and both case studies | 45 web addresses opened, 32 file links in the documents | none broken |
| Every button and control, both sizes, all 40 demo lead panels | 943 presses | 0 did nothing |
| Live against `main` | the words of 5 screens, both sizes | identical to a fresh build of `main`; PF-68's button on the picture is live (PF-70 and PF-71 changed nothing a visitor sees) |

The scanner found no serious or critical accessibility problem. It also missed the blank button, so I looked at the screenshots, which is how it was found. A search of every page for other words in the colour of their background found no second case.

## What was fixed

- `app/globals.css`: the white button keeps navy words.
- `e2e/pf72.e2e.ts`: the home page's white buttons must be readable, light and dark. It failed before the fix (contrast 1.0 to 1; at least 4.5 is needed) and passes after.

`npm run verify` green (2,479 unit tests). The new test and the keyboard, polish and new-look browser tests: 68 passed, 2 skipped.

## Listed, not fixed

Nothing else is broken that I found.

**Not checked:** the live AI profile, real search and email lookup (they cost a call or need the code; the check blocked them, so "Suggest my customer profile" was only seen to react to a blocked call). No real iPhone.

## Screenshots

In `docs/pictures/pf-72/`: the home page and the leads screen, desktop and phone, light and dark (taken from the live site before the fix).
