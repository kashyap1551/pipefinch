# Pull request text: overnight-1216 into main (PF-86 to PF-91)

Open it from https://github.com/kashyap1551/pipefinch/compare/main...overnight-1216?expand=1 . **Do not merge before you have read docs/MORNING.md.** (The `gh` command is not installed on this computer, so the builder could not open the pull request itself.)

## Title

PF-86 to PF-91: a seller's walk, CSV rules, a meaning check (off), numbers checked, a test kit, a quality sweep

## Body

One branch for one night (`overnight-1216`, from `pf-86-walk`), one commit per step. Not merged. Each round has its file in docs/rounds/ with the pass bars written first, and a report.

| Round | What | Result |
| - | - | - |
| PF-86 | A seller's walk: 92 pictures, computer and phone, light and dark; 16 issues against Nielsen's ten heuristics; the top five that need no new feature fixed | 5 fixed with tests; 11 open (docs/rounds/PF-86-issues.md) |
| PF-87 | The CSV export against HubSpot's and Pipedrive's import pages; 30 tests | 2 real findings fixed (domain written raw; the no-email line); a 5-minute manual import test is in docs/MORNING.md |
| PF-88 | A meaning check (a second model says whether a quote supports its sentence), off by default; 20 hand-written pairs; scoring; a dry run that prints the cost | Prepared, **not run**; the paid run is yours (docs/MORNING.md) |
| PF-89 | Every number in README, RESEARCH.md, BUSINESS-CASE.md and the case study traced to its source | 4 numbers fixed; a test keeps the stated limits equal to the code |
| PF-90 | A user test kit (script, recruiting message, results sheet) in `private/` | Prepared; waits for your approval |
| PF-91 | The quality sweep: unit and browser suites run several times, axe on every route, README links | See docs/rounds/PF-91-report.md |

Nothing paid was run: no AI call, no `*_GO` word, no `.env` file read. The new sentences (the Leads page after a download, the README bullets) and one AI instruction text were approved on 16 December by the reviewer, an AI, at the owner's request, not by the owner (docs/WORDS-TO-APPROVE.md, last section).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
