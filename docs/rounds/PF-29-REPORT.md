# PF-29 report: records, PF-25 to PF-28 approved, merged and live

2026-12-05. Branch `pf-29-records`, made from `main` at ec7365a (merge of pull request #19). Not merged. Records only. No AI or provider call.

## Result

`npm run verify`: green (type check, lint 0 errors and 0 warnings, 1791 tests passed, none skipped, in 66 files, build). The browser tests were not run: the round did not ask, and no page changed.

## What was done

- **Approval.** 40 rows of docs/WORDING.md went from DRAFT to APPROVED (2026-12-05); two section notes there, the title of docs/BUSINESS-CASE.md and the comment in app/plans/text.ts say "approved by the owner, 2026-12-05". Beyond the four things the round names, "every DRAFT wording of PF-25 to PF-28" also covers: the links "Plans" and "Planned prices", the side-menu word "Outreach", the board's privacy sentence, the README section "The business side" and the line in the case study.
- **Records.** The merge (ec7365af3cb6c5b0c31f5d782ac1689f83eb23d6), the reviewer's live check and the open steps are in docs/DECISIONS.md and docs/HANDOFF.md ("Before 10 December").
- **Tests.** "Docs only" was not quite possible: five tests expected the draft status. They now expect the approval of 2026-12-05. Nothing else about them changed.
- **Left as it was:** older entries in docs/DECISIONS.md and older rounds' files; the DRAFT section of docs/CRM-WEBHOOK.md (PF-10).

## Noticed

1. **One approved sentence now reads oddly.** The case study says "How it could earn money, as a draft: a one-page business case." The business case is now approved. Not changed, because the owner approved the sentence as it stands. Proposal: "How it could earn money: a one-page business case."
2. **The live check's time.** The round file says about 10:45; the merge commit is stamped 10:48:38 (Berlin). Recorded as "about", with this noted.
3. **Not checked by me:** that all 6 checks of pull request #19 passed, and the live pages. Both are recorded as the reviewer's.

## Left for the owner

- Before 10 December: a new access code; the n8n try of "Send to my CRM".
- Merge `pf-29-records` once its checks are green (the reviewer, on your go).
