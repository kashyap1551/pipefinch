# PF-23 report: records after the merge of pull request #17 and the live check of the new label

2026-12-05. Branch `pf-23-records`, made from `main` at fdc30a1. Not merged. Docs only. No AI or provider call.

## Results

- `npm run verify`: green (type check, lint 0 errors and 0 warnings, 1751 tests passed, none skipped, in 63 files, build). PF-22 had 64 files and 1 skipped test; the difference is the deleted leftover file.
- `npm run e2e`: not run; the round changes documents only and did not ask for it.
- Checked here: `main` holds fdc30a1; tests/pf18Temp.test.ts is not on the Mac; the subject line of the live check is in lib/demo/preparedDrafts.json. The pull request's 6 checks and the live check are the reviewer's records and were not repeated.

## What changed

- docs/DECISIONS.md: three dated lines (merge, live check, deleted file).
- docs/LAUNCH-CHECKLIST.md: the line for the new label over a prepared draft is ticked, with the reviewer's note.
- docs/HANDOFF.md: branch and `main` lines say fdc30a1; PF-23 recorded; the merge of `pf-19-launch-polish`, the deletion of the test file and the label check left "Waiting for the owner". Added there by the builder: the merge of `pf-23-records`, and the case study sentence below.

## For the owner to decide: one sentence of the case study is now out of date

docs/CASE-STUDY.md, "What is left". It is approved wording and the round did not name it, so it is unchanged.

- Now: "**Before the launch on 10 December** [docs/HANDOFF.md], open on the launch checklist: a new access code for owner mode, one try of "Send to my CRM" with n8n (so far it has only met a stand-in in the browser tests) and approval of its instructions, and one more look at the live demo, at the new label over a prepared draft [docs/LAUNCH-CHECKLIST.md]."
- Proposed: "**Before the launch on 10 December** [docs/HANDOFF.md], open on the launch checklist: a new access code for owner mode, and one try of "Send to my CRM" with n8n (so far it has only met a stand-in in the browser tests) and approval of its instructions [docs/LAUNCH-CHECKLIST.md]."
