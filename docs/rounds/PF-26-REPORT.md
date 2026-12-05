# PF-26 report: an outreach board for saved leads

2026-12-05. Branch `pf-25-business`, after PF-25 (acc6616). Not merged. No AI or provider call. No instruction text or hash changed.

## Results

- `npm run verify`: green (type check, lint 0 errors and 0 warnings, 1789 tests passed, none skipped, in 66 files, build).
- `npm run e2e`: green, 113 passed and 5 skipped by design (118 in all). The board: no accessibility violation and no sideways scroll, desktop and phone, light and dark; no request of any kind while it is used.

## What was done

- A page "Outreach" in the side menu, under "Saved lists". It shows every lead of the saved lists with a status, a next step date and a note. Soonest date first, no date last.
- The five buttons at the top show the count for each status and filter the list.
- A press on a lead opens a panel. Nothing changes before "Save"; "Cancel" and Escape keep what was there.
- "Export" writes the leads shown, in the HubSpot or Pipedrive columns plus status, date and note. A note that a spreadsheet would run as a formula is made harmless.
- All kept in the browser. "Delete everything" clears it.
- /privacy has one new sentence; the Plans page's Free column has one new line.

## How removing works

The app has no "remove one lead from a list" action, so the board follows the saved lists. A lead leaves the board, **and its status, date and note are deleted**, when no saved list holds it any more:

- its profile is deleted on Saved lists;
- the same profile is ranked again and the lead is no longer in the result;
- more than 20 profiles are saved, so the oldest is pushed out.

A saved list keeps at most 200 leads. A lead in two lists is on the board once. Excluded leads are not on it.

## For you to decide

1. **Two approved questions do not name what they now delete.** Proposals, not made:
   - "This deletes every saved profile, list, draft, the log and the webhook address from this browser. It cannot be undone." → "This deletes every saved profile, list, draft, outreach status, date and note, the log and the webhook address from this browser. It cannot be undone."
   - "Delete this profile with its list and drafts?" → "Delete this profile with its list, drafts and outreach notes?"
2. **A new ranking can drop a note without asking** (the second case above). Proposal if that is too harsh: keep such leads on the board until their profile is deleted. That is a new rule for another round.
3. **The README's pictures** (docs/img/) were taken before "Outreach" joined the side menu. To take them again: `npx playwright test e2e/readme.e2e.ts --project=desktop --update-snapshots=all`.

## New sentences (all DRAFT, docs/WORDING.md)

- Side menu and heading: "Outreach". Tab title: "Pipefinch — outreach".
- "Pipefinch never sends emails. You send them yourself, from your own email."
- "Saved leads and where they stand"
- "No leads yet. The leads of your saved lists appear here: confirm a customer profile, or import a CSV file."
- "Show by status" (for screen readers); "Outreach details" (for screen readers)
- "To contact", "Emailed", "Replied", "Not now"
- "Status", "Next step date", "Note", "No date", "{used} of {most} characters", "Save"
- Export columns: "Pipefinch status", "Pipefinch next step date", "Pipefinch note"
- /privacy: "The statuses, next step dates and notes of the outreach board stay in this browser and are never sent; a CSV file you export from the board holds them."
- /plans, Free: "An outreach board in your browser"

## Screenshots for the reviewer (not committed)

e2e/screenshots/pf-26/: board-desktop-light.png, board-desktop-dark.png, board-phone-light.png, board-phone-dark.png, and board-panel-… in the same four.

## Also changed

- The code that saves a CSV file moved to app/download.ts, so the leads page and the board share it.
- "/outreach" joined the page lists of the browser tests for the frame, the privacy link and the plans link.

## Noticed

docs/rounds/PF-27.md was in the folder, untracked, though the round expected only PF-26.md. It was not opened, changed or committed.

## Left for the owner

- The final look at the drafts above.
- Merge `pf-25-business` once its checks are green (the reviewer, on your go).
- The rest of "Waiting for the owner" in docs/HANDOFF.md.
