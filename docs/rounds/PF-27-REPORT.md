# PF-27 report: the Plans page made true, and fresh README pictures

2026-12-05. Branch `pf-25-business`, after PF-26 (f530276). Not merged. No AI or provider call. No instruction text or hash changed.

## Results

- `npm run verify`: green (type check, lint 0 errors and 0 warnings, 1790 tests passed, none skipped, in 66 files, build).
- `npm run e2e`: green, 115 passed and 5 skipped by design (120 in all). The first run of this round had one failure; see below. The board's browser tests were then run five times over: 60 of 60 passed.

## What was done

- **A.** On /plans, "Send to my CRM" and "Saved lists" moved from Pro to Free. A new test holds Pro to its three items.
- **B.** docs/BUSINESS-CASE.md did not change: section 5 names none of Pro's contents. It stays DRAFT.
- **C.** The README's pictures were taken again, light, with `npx playwright test e2e/readme.e2e.ts --project=desktop --update-snapshots=all`. The first page shows "Planned prices" and the footer's "Plans". The command takes all three pictures: the other two now show "Outreach" in the side menu.

## A fault found and fixed (outside the round file)

The first browser test run failed in the board's keyboard test from PF-26, which had passed in PF-26. The cause was in the panel that the lead panel, the board's panel and the phone menu share (app/Drawer.tsx): the browser reports "closed" a moment after closing, and a panel opened again before that report arrived was shut by it. A person would rarely be that fast; a test is. A new browser test reproduced it every time, and one changed line fixes it. No existing test changed.

## The Plans page as it now stands (all DRAFT)

**Plans**
"Planned prices. Nothing is for sale; this page shows how Pipefinch could earn money."

**Free (the demo)**

- Invented leads for five example countries
- A fit for every lead with the reasons you can check
- Prepared first emails in English and German
- Export to CSV for HubSpot or Pipedrive
- Send to my CRM
- Saved lists
- An outreach board in your browser

**Pro, €29 per user per month (planned)**

- Live lead search for your own customer profile
- Email lookup
- An AI first email for any lead, checked by code; if a draft fails the check, you get a template instead

## For you to decide

**Pro does not say that it includes Free.** A reader could think Pro has no export and no saved lists. Proposal, not made: a first line in Pro, "Everything in Free, and:".

## Left for the owner

- The final look at the drafts: the Plans page, the business case, the board's words.
- The two PF-26 points still open (docs/rounds/PF-26-REPORT.md): the two delete questions that do not name the board's notes, and a new ranking that can drop a note.
- Merging `pf-25-business` (PF-25 to PF-27) needs your go.
- The rest of "Waiting for the owner" in docs/HANDOFF.md.
