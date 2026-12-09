# PF-57 report — the README and the case study draft catch up with "Signal"

Branch `pf-57-story`, built on `pf-56-browsers`. Pushed, not merged. No code change to the product. No AI call, no provider call, no package installed, no `.env*` file read.

## Decide before merging

1. **This branch holds PF-56's commits.** Merging it brings both.
2. **Three public sentences are untrue once PF-56 is merged,** and stay so until the owner approves the draft:
   - README, "The honest limits": "… and the browser tests run in Chromium only."
   - Case study, "What is left": "The browser tests run in Chromium only; no test on Safari, Firefox or a screen reader is recorded."
   - Case study, "What I would do next", point 5: "Test on Safari, Firefox and a screen reader, since the browser tests run in Chromium only."
3. **The private draft was rebuilt, not just added to.** The old private file was the copy from before publication (it said "the owner" and "High fit"). The new one is today's public text plus the changes. The old file is kept beside it as `private/CASE-STUDY-DRAFT-before-PF-57.md`.

## The pictures

All twelve were taken again: eight for the README (`docs/img/`) and four for the case study (`docs/rounds/pf-9/`), on computer and phone, light and dark, with the example data. **None changed by a single byte:** PF-55 had already remade them with "Signal", and nothing visible has changed since. Their `alt` texts are still true.

## The draft's new headings

- The look
  - What Signal means for a lead finder
  - What held through all three
  - A decision that changed

The block at the top lists what only the owner can confirm about it.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 92 test files, 2375 passed; build OK.
- `npm run e2e`: exit 0, 285 passed, 22 skipped (11.8 minutes).
- `git check-ignore private/CASE-STUDY-DRAFT.md`: ignored, so not committed.
- On GitHub (commit `ce1fdbb`): all checks passed.

## The 4D lines

- **Measured:** the twelve pictures against today's build (identical).
- **Cut and why:** no new public words, as the round asks.
- **Left for Deploy:** the owner's approval of the draft.

## Closing

- **Out of scope:** the product's code; new public words.
- **A failure that would surprise a junior engineer:** the private "draft" was older than the published page. Adding the new part to it and publishing would have quietly put back words the owner had replaced.
- **Did we solve the right problem?** The public pictures needed nothing. The story is written and waits for the owner.

## The owner's one step

Read `private/CASE-STUDY-DRAFT.md` and approve it in chat, or correct it.
