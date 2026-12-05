# PF-21 report: the case study approved, one correction

2026-12-05. Branch `pf-19-launch-polish`, on top of c6a4131. Not merged. Docs only. No AI or provider call.

## Results

- `npm run verify`: green (type check, lint 0 errors and 0 warnings, 1751 tests passed and 1 skipped in 64 files, build).
- `npm run e2e`: not run; the round changes documents only and did not ask for it.

## Every changed sentence

### docs/CASE-STUDY.md (now APPROVED as a whole)

1. Title.
   - Old: "Pipefinch: a case study (DRAFT for the owner)"
   - New: "Pipefinch: a case study"
2. "How it was built".
   - Old: "By a product manager who does not code, with Claude in two roles: …"
   - New: "By a product management student who does not code, with Claude in two roles: …"
3. "What is left".
   - Old: "**Before the launch on 10 December** [docs/HANDOFF.md]: approval of this case study. Open on the launch checklist: a new access code …"
   - New: "**Before the launch on 10 December** [docs/HANDOFF.md], open on the launch checklist: a new access code …"

The title held the only DRAFT marker in the file.

### docs/HANDOFF.md

- Branch line. Old: "with PF-19 and PF-20. Not merged; see docs/rounds/PF-20-REPORT.md." New: "with PF-19 to PF-21. Not merged; see docs/rounds/PF-21-REPORT.md."
- Added to "State": "Round PF-21 done: **the owner approved the whole case study**, with one correction ("a product management student")."
- Documents. Old: "docs/CASE-STUDY.md (DRAFT)". New: "docs/CASE-STUDY.md (approved 2026-12-05)".
- Waiting for the owner. Old: "Read docs/CASE-STUDY.md (shortened in PF-19; your two sentences on the problem added in PF-20), confirm the reason marked as read from the design, and approve it." New: "Decide on two leftovers of the case study's draft time (docs/rounds/PF-21-REPORT.md): README.md still calls it "(a draft)", and the case study still says "for the owner to confirm" after one reason."

docs/DECISIONS.md has one new dated line.

## Not changed, although the round file names it

docs/WORDING.md held no entry for the case study, so there was nothing to take off its DRAFT list. The file is unchanged.

## For the reviewer to settle (left as they are)

1. **README.md** is approved wording and the round did not name it. It now says something untrue.
   - Now: "How this was measured, and what failed on the way: [the case study](docs/CASE-STUDY.md) (a draft)."
   - Proposed: the same sentence without "(a draft)".
2. **docs/CASE-STUDY.md**, "How the AI is used". The note is not a DRAFT marker, so it stayed; a public reader sees it.
   - Now: "…so a ranking can be checked against its written rule [docs/RANKING.md] (that reason is read from the design, for the owner to confirm)."
   - Proposed, if the owner confirms the reason: drop the part in round brackets.
3. CLAUDE.md still calls the owner "a product manager". It was not part of this round.

## Left for the owner

- Merge `pf-19-launch-polish` once its checks are green (the reviewer, on your go).
- After the merge: the reviewer looks at the new label on the live address.
- The two leftovers above.
- Delete tests/pf18Temp.test.ts (still there, left alone, not committed).
