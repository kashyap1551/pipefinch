# PF-78 report: the case study for the new version

Branch `pf-78-case-study`. Pushed, not merged. No paid call and no AI call by the app.

## Live check: not run

Pull request #54 was **not merged** when the round ended. It was watched for 45 minutes; at 01:10 on 15 December it was open, mergeable, with all checks green, head `1d555cd`. So there is **no SHIP or DO NOT SHIP** for PF-74 to PF-77. To do after the merge: wait 3 minutes, `npm run smoke:live`.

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

`npm run verify` is green: 2,741 tests. The browser tests were not run; no code changed.

Left uncommitted, not from this round: the pictures and `verdict.txt` in `screenshots/pf-64/`, and the GIF in `docs/n8n/`.
