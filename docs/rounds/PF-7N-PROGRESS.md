# PF-7N progress

Branch `pf-7n-night`, made from `pf-6c-email` at 9a34568. Started 2026-12-04, 04:25.

## Done

- **Reviewer note (email approval):** recorded. Title line, WORDING row, a DECISIONS line (as relayed by the reviewer) and the two pinned tests. What is sent to the AI is unchanged. Verify green, 1110 tests.
- **A. Privacy page:** /privacy, footer link on every page, 7 new unit tests (1117 in all, verify green), 1 new browser test (passes, desktop and phone). At 04:28 a python3 script of mine raised a permission prompt; you refused it and I redid the edits with the Edit tool.
- **B. Workspace:** /workspace (saved profiles: open, rename, delete; lists; drafts; download log; "Delete everything" with a confirm step), saved in this browser only. Verify green, 1134 tests; all 30 browser tests pass. An older repo test now skips image files (it tripped over random bytes in a screenshot).
- **C. Look and landing page:** new landing page at `/` (the old home page is now `/start`), top bar on every page, light and dark with a saved choice, contrast checked by a test. Verify green, 1144 tests; all 42 browser tests pass; 24 screenshots in e2e/screenshots/pf-7n/.
- **D. Send to my CRM:** the user's own https webhook, asked once, a confirm step with count and host, docs/CRM-WEBHOOK.md. Verify green, 1165 tests; all 46 browser tests pass (the webhook is a mocked route).
- **E. Names in downloads:** a lead with only a full name is split (first word, then the rest) and the row is marked in a new column "Pipefinch name split", so a re-import takes the split out again. Verify green, 1185 tests; the 6 working-screen browser tests pass. One of them expected empty name cells and now expects the split, because the round changes that.
- **F. Demo by default:** no code change was needed: with nothing set, every switch is off, owner mode cannot unlock and the routes answer as the demo; 18 new tests pin that (1203 in all, verify green). docs/LAUNCH-CHECKLIST.md written.
- **G. README and case study:** both written from the repo's records. The run "3 of 5 + 3 of 3, 46 of 48" is shown as a projection, because no such measured run is recorded.
- **H. Finish:** verify green (1203 tests), all 46 browser tests pass. Report in docs/rounds/PF-7N-REPORT.md. Not pushed.

## Left for the owner

- Read /privacy. It puts your full name on a public page (the round asks for it), and it has no contact address yet: add one or say it stays without.
- Try "Send to my CRM" once against your own n8n with one invented lead: the steps in docs/CRM-WEBHOOK.md are untested. Say whether email addresses should be sent too (they are not).

- Confirm the email-text approval recorded tonight: the builder only has it from the reviewer's note in the round file (docs/DECISIONS.md, 2026-12-04).
- If you ran the profile eval after PF-6b and got 3 of 5 + 3 of 3, 46 of 48: send the date and the request hash, so that it can be recorded and the case study changed.
- docs/CASE-STUDY.md: add why you chose this problem, and confirm the two reasons given for "AI does only two jobs".
