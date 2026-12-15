# PF-78 report: the case study for the new version

Branch `pf-78-case-study`. Pushed, not merged. No paid call and no AI call by the app.

## Live check: SHIP

Pull request #54 was merged at 01:25 on 15 December (`d734b30`), after a first 45 minutes of waiting. `npm run smoke:live` ran at about 02:10: **SHIP, 104 of 104 checks**, on a computer and a phone.

- 9 pages load with status 200, no console error, no third-party request, and axe found no violation at all.
- The core flow works (demo, leads, a lead's panel, address, prepared draft), with no request to the server for the last two.
- Two clicks to the first lead; live median 1.4 s on a computer, 1.3 s on a phone.
- The live words match this code's build on the home page, the demo, the leads, privacy and plans.
- **It does not press "Research this company".** The new research panel is covered by the browser tests on this computer, not by the live check.

## Case study

`private/CASE-STUDY-SITE.md`, not committed, waiting for the owner's approval. 572 words, not counting table lines and link addresses (it was 832). Six parts: the problem, what was built, the four paid test runs with their costs, the ratings named as an AI's, what was cut and why, what is still weak.

| Run | Source of the number | Reasons to call (three companies) | Cost |
| - | - | - | - |
| 1 (PF-73) | PF-73-report.md | 4 + 3 + 4 = 11 | $0.30, the research part of $0.39 |
| 2 (PF-74) | PF-74-report.md | 2 + 2 + 1 = 5 | $0.25 |
| 3 (PF-75) | PF-74-report.md | 1 + 2 + 2 = 5 | $0.25 |
| 4 (PF-76) | PF-74-report.md | 2 + 2 + 2 = 6 | $0.25 |

Two things it says plainly:

- **Pass bar 3 is not met:** the owner was to rate five briefs. Three companies could be read, and only the reviewer, an AI model, rated them (runs 1 and 4).
- **The default route to the research model (OpenRouter) has had no real research call.** All four runs asked Anthropic directly. Whether the live site uses that route was not checked on Vercel.

The picture is now `docs/pictures/showcase/desktop-new.png` (the research panel, invented data). What was left out: see DECISIONS.md, PF-78.

## Checks

`npm run verify` is green: 2,741 tests. Browser tests (`npm run e2e`): 364 passed, 23 skipped.

Left uncommitted, not from this round: the pictures and `verdict.txt` in `screenshots/pf-64/`, and the GIF in `docs/n8n/`.
