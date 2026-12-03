---
description: Run the next round file from docs/rounds/ (written by the reviewer), then report and stop
argument-hint: "[round id, optional, e.g. PF-2A]"
---
You are the builder. A round file in docs/rounds/ is your full instruction for this round; the reviewer (Claude in chat) writes it.

1. Read CLAUDE.md and docs/HANDOFF.md.
2. Choose the round file:
   - If "$ARGUMENTS" is not empty, use docs/rounds/$ARGUMENTS.md.
   - Otherwise use the lowest-numbered docs/rounds/PF-*.md that has no matching docs/rounds/<same name>-REPORT.md.
   - If none is left, say "No open round" and stop.
3. Print one line: round file, current branch, HEAD short hash, `git status --short | wc -l`.
4. Do exactly what the round file says, under CLAUDE.md's rules. If the round file conflicts with CLAUDE.md, CLAUDE.md wins: stop and explain.
5. Write the report the round file asks for to docs/rounds/<ROUND>-REPORT.md and commit it with the round's work (only when `npm run verify` is green).
6. Print a summary of at most 5 lines and STOP. Never start another round on your own.
