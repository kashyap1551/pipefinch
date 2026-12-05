# PF-28 report: two last wording points before the merge

2026-12-05. Branch `pf-25-business`, after PF-27 (062b22a). Not merged. No AI or provider call. No instruction text or hash changed.

## Results

- `npm run verify`: green (type check, lint 0 errors and 0 warnings, 1791 tests passed, none skipped, in 66 files, build).
- `npm run e2e`: green, 115 passed and 5 skipped by design (120 in all).

## What was done

- **A.** Pro on /plans starts with "Everything in Free, and:".
- **B.** The two questions are reworded:
  - "This deletes every saved profile, list, draft, outreach status, date and note, the log and the webhook address from this browser. It cannot be undone."
  - "Delete this profile with its list, drafts and outreach notes?"
- All three sentences are DRAFT in docs/WORDING.md. The two questions were approved before; they are drafts again until the owner approves the new words.
- **C.** The known limit (a new ranking of a profile can remove a note without asking) is in docs/HANDOFF.md, "Known limits". The case study's "What is left" does not list the board, so the case study did not change. No code change.

## Tests

The browser tests take the two questions from the app's word list, so none of them pinned the old words. A new test pins the new ones. The PF-27 test of Pro's list now expects the new first line, by decision A.

## Left for the owner

- The final look at the drafts: the Plans page, the business case, the board's words, the two questions.
- Merging `pf-25-business` (PF-25 to PF-28) needs your go.
- The rest of "Waiting for the owner" in docs/HANDOFF.md.
