# PF-22 report: the last two leftovers of the case study's draft time

2026-12-05. Branch `pf-19-launch-polish`, on top of 2d06c9a. Not merged. Docs only. No AI or provider call.

## Results

- `npm run verify`: green (type check, lint 0 errors and 0 warnings, 1751 tests passed and 1 skipped in 64 files, build). The README's tests are among them.
- `npm run e2e`: not run; the round changes documents only and did not ask for it.

## Every changed sentence

1. docs/CASE-STUDY.md, "How the AI is used, and kept honest".
   - Old: "…so a ranking can be checked against its written rule [docs/RANKING.md] (that reason is read from the design, for the owner to confirm)."
   - New: "…so a ranking can be checked against its written rule [docs/RANKING.md]."
2. README.md, "Measured".
   - Old: "How this was measured, and what failed on the way: [the case study](docs/CASE-STUDY.md) (a draft)."
   - New: "How this was measured, and what failed on the way: [the case study](docs/CASE-STUDY.md)."
3. CLAUDE.md, "What it is".
   - Old: "The owner (Chinmay) is a product manager, not a coder: …"
   - New: "The owner (Chinmay) is a product management student, not a coder: …"

docs/DECISIONS.md has one new dated line. docs/HANDOFF.md: PF-22 recorded, and the line about the two leftovers left "Waiting for the owner"; nothing of the case study or README is waiting any more.

## Not changed

docs/PF-19-CHANGED-SENTENCES.md still quotes the old wording, as the record of what PF-19 changed.

## Left for the owner

- Merge `pf-19-launch-polish` once its checks are green (the reviewer, on your go).
- After the merge: the reviewer looks at the new label on the live address.
- Delete tests/pf18Temp.test.ts on the Mac (left alone, not committed).
- The rest of "Waiting for the owner" in docs/HANDOFF.md is unchanged.
