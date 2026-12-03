# Rounds

The reviewer (Claude in chat, acting as CTO) writes one file per round here: `PF-<n>.md`, or `PF-<n>A.md` / `PF-<n>B.md` when two lanes run in parallel.
The builder runs it with `/next-round` (or `/next-round PF-2A`) and writes `PF-<n>-REPORT.md` next to it.
Start each round in a fresh Claude Code session (`/clear`, then `/next-round`), so it reads what it needs from the repo instead of an old conversation.
