# PF-58 report — words to approve in one list, and PF-55 to PF-57's answers

Branch `pf-58-finish`, built on `pf-57-story` with `main` merged in. Pushed, not merged. No AI call, no provider call, no package installed, no `.env*` file read.

## Decide before merging

1. **This branch holds PF-56 and PF-57.** Merging it brings all three.
2. **23 sentences on the site wait for the owner,** listed in [docs/WORDS-TO-APPROVE.md](../WORDS-TO-APPROVE.md): 19 of "This is wrong", 2 about wrong access codes and the privacy page, 2 heard only by screen readers.
3. **Some words were approved by the reviewer alone** (mostly PF-35's). The records call them approved, so they are not among the 23. The project's rule says words are drafts until the owner approves them: the list's last part says where to read them.
4. **Three public sentences about the browsers tested stay untrue** until the owner approves the case study draft (PF-57).

## What changed

- **The list.** For each sentence: the words, where it shows, the round that added it. A test fails if a DRAFT sentence in the app's code is missing from it, or if it holds one that is no longer DRAFT.
- **PF-56's small leftover, fixed:** after a search, after opening a saved list and after "Open the saved leads", the keyboard now goes to the new page's heading. A mouse user sees no ring there.
- **The reviewer's answers** are recorded in docs/DECISIONS.md.

## Left as they are

- PF-56's other two leftovers are not small: the full keyboard and screen-reader tests run in Chromium only, and nothing was listened to with a real screen reader.
- PF-57 listed nothing as "not fixed".

## Commands skipped

None.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 93 test files, 2379 passed; build OK.
- `npm run e2e`: exit 0, 287 passed, 22 skipped (13.8 minutes). After it, one check was added to the Safari and Firefox smoke set (no ring on the heading after a click); run again on Safari's engine here, 3 of 3. Firefox runs on GitHub only.
- The new keyboard checks failed before the fix (6 of 6) and passed after it.
- GitHub: left to the reviewer (docs/rounds/NEXT.md, changed while this round ran: do not wait or poll).

## The 4D lines

- **Measured:** the DRAFT rows of docs/WORDING.md: 37 in all, 23 of them on the site. The other 14 are two read on GitHub, 11 Terminal lines and one for a feature that was not built.
- **Cut and why:** no wording was changed or marked approved; that is the owner's step.
- **Left for Deploy:** the owner's approvals; a try on a real iPhone and with VoiceOver.

## Closing

- **Out of scope:** new words; the rest of the screen-reader testing.
- **A failure that would surprise a junior engineer:** a search that works perfectly with a mouse left a keyboard user nowhere: the button they pressed was on the page they had just left.
- **Did we solve the right problem?** Yes for the owner: one page to read and answer, in place of rows spread over a long document.

## The owner's one step

Open docs/WORDS-TO-APPROVE.md and answer "approve all", or name the sentences to change.
