# PF-60 report — every click in the lead panel shows its result

Branch `pf-60-panel`, built on `pf-59-approved`. Pushed, not merged. No AI call, no network call to any provider, no package installed, no `.env*` file read. No command was skipped.

## Decide before merging

1. **Three sentences are DRAFT** and wait for the owner (below, and in docs/WORDS-TO-APPROVE.md). One is on the privacy page: it names the link, so it had to change with it.
2. **This branch holds PF-59** (the owner's approvals). Merging it brings both.

## What changed

- **"Draft first email":** the panel scrolls so that the draft's heading is near the top, and the keyboard is on that heading. While a draft is on its way, its place is marked. "Add to outreach" is right under the draft.
- **The two links** have their own names: "Report a wrong draft" under the draft, "Report a wrong lead" at the end of the panel.
- **"Find email":** once done, the button is gone. A found address stands there with "Copy" beside it. Where there is no address, the sentence says so and there is nothing to press again. If the lookup failed only for the moment, the button stays.
  - Seen in the code: for a found address the button already went. It stayed for people with no address, which is where a second press did nothing.
- **The same treatment** for the two report forms (each opens in view, with the keyboard on "What is wrong?") and for "Show the record" (its lines come into view).
- **Not changed:** "Add to outreach" and the draft's "Copy" already answer in place. The language buttons keep the keyboard, so that the arrow keys still change the choice.

## New DRAFT words, word for word

- Report a wrong draft
- Report a wrong lead
- Under 'Report a wrong lead' or 'Report a wrong draft', the button 'Open in my email app' opens a message to us with what you chose and wrote, the lead's place in the list, the kind of list and short codes for its reasons. Nothing is sent unless you send it.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 94 test files, 2385 passed; build OK.
- `npm run e2e`: exit 0, 311 passed, 22 skipped (21.7 minutes).
- For all 40 invented leads, at 1280 by 800 and at 390 by 844: the lookup's answer and the draft's heading are in view with no scrolling (e2e/panel.e2e.ts).
- **Break checks,** each seen red and restored: without the scroll, 10 of 10 failed ("the heading is high up"); with the same words on both links, 2 of 2 failed.
- Pictures: screenshots/pf-60/.
- GitHub: left to the reviewer.

## The 4D lines

- **Measured:** after "Draft first email", before: the draft's heading was below the fold for 40 of 40 leads (up to 124 px on a computer, 144 px on a phone), and the end of its text up to 470 and 510 px. After: 0 of 40, and the whole text is in view.
- **Cut and why:** nothing asked for was cut.
- **Left for Deploy:** the owner's look at the panel on the live site; the three words.

## Closing

- **Out of scope:** the scoring, the drafts' wording, sending, lookups.
- **A failure that would surprise a junior engineer:** with the scroll removed, the heading was still "in the viewport", at its bottom edge, because the waiting box had scrolled a little first. Only the check that the heading is high up caught it.
- **Did we solve the right problem?** Yes for the three gaps. Whether a first-time visitor now notices the draft is for a person to see.
