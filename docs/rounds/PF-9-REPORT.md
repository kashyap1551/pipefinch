# PF-9 report — launch polish

**Status:** parts A to E, G to J and L done, on branch `pf-9-launch-polish` (from `main`, 2ad1f55). **Part F is not done** (below). `npm run verify` green (tsc, lint 0 errors 0 warnings, 1260 unit tests, build). `npm run e2e` green: 84 passed, 4 skipped by design (tests for one screen size only). No AI, lead, email or CRM service was called. Instruction texts, request hashes, T1 to T5 and H1 to H3 are unchanged.

The live demo changes only after this branch is merged into `main`.

## What changed

| Part | What you get |
| - | - |
| L. Words | Your approval recorded; "{point}: cannot be judged from “{value}”" reworded. First commit of the round |
| A. Leads page | The demo notice, a one-line profile that opens on a press (open on a computer, closed on a phone), then "How fit is decided" and "Owner mode": one row on a computer, stacked small on a phone. On a 390 x 844 phone the first lead starts above the middle of the screen; at 1280 x 800 more than five leads show without scrolling |
| B. Phone rows | Tick box · name and fit · job title and company · country, each row under 76px, nothing scrolls sideways. A press opens the panel. Sorting and filters work. It is still a table; the accessibility scan finds nothing |
| C. Saved-list names | For example "transportation/trucking/rail… +1 · United States". Lists saved earlier keep their name |
| D. Demo LinkedIn | A demo lead shows "LinkedIn: invented, no link". A real lead (for example from your CSV) keeps the link |
| E. Contact | /privacy shows "Contact:" with your address as an email link |
| G. Case study | Rewritten for today's screens, with both measured runs and what the reading of the drafts found |
| J. Checklist | The reviewer's ticks of 2026-12-04, the open items, and three things to look at once this branch is live |

Screenshots of /results, 390 x 844 and 1280 x 800, light and dark: docs/rounds/pf-9/.

## Part F: not done, yours to do

CLAUDE.md rule 1 forbids opening any env file, and it wins over the round file. Please add this line to `.env.example`, above `GROQ_MODEL=`:

```
# Optional. Empty means openai/gpt-oss-120b.
```

## Choices made that the round did not spell out

- **C:** the round's example name has 51 characters, the limit is 48. The long industry is cut, so that "+1 · United States" stays whole.
- **E:** your address is now in a public repository and its history, where address collectors can read it. It is your own contact, put there on your decision; no test repeats it.
- **A:** "open or closed" is shown by an arrow and told to screen readers; no new words. "Saved in this browser." moved under the table. When there are several notices they share one box. On a searched list the notice may take two lines on a computer; "one line" is checked on the example list.
- **B:** on a phone, long lines are cut with "…"; the whole of it is in the panel. The column headings stay, to sort by.
- **G:** two screenshots are linked, both of the Leads page, from this round. The older ones (panel, Saved lists) exist only on this Mac and a link to them would be broken on GitHub.
- **G:** the case study says that no date is recorded for your profile run after PF-6b, because docs/DECISIONS.md had no acceptance entry.

## Tests

| | Before | Now |
| - | - | - |
| Unit tests | 1250 | 1260 |
| Browser tests | 62 passed, 2 skipped | 84 passed, 4 skipped |

New: e2e/polish.e2e.ts (the measurements for A and B, saved-list names, demo and real LinkedIn, the contact link, light and dark); unit tests for the automatic name, the LinkedIn rule and the contact line.

### Older tests that changed, and why

| Test | Why |
| - | - |
| tests/plainReason | The reworded reason (L) |
| tests/repoRules | The industry group names are marked approved, not DRAFT (L) |
| tests/privacy | The contact line replaces "no contact address" (E); the check of every sentence now reads through the email link |
| e2e/work | A demo lead shows words where it had a link (D) |
| e2e/table | Opens a row by pressing the company where it is visible, which on a phone is the second line (B) |

## New DRAFT words

| Where | Words |
| - | - |
| A demo lead's panel, in place of the link | LinkedIn: invented, no link |

"Contact: …" on /privacy is marked approved, as the round says.

## Not checked

- Browser tests run in Chromium only. No Safari, Firefox, real phone or screen reader.
- The case study's account of your two runs rests on what the round file reports; their console output is not in the repository.
- docs/RANKING.md still calls its rules and word table DRAFT: docs/WORDING.md does not name them, so the approval was not applied there.

## Left for the owner

1. Add the line of part F.
2. Open a pull request for `pf-9-launch-polish`, merge it into `main`, then go through the open boxes in docs/LAUNCH-CHECKLIST.md (a real phone, light theme, owner mode with a wrong code, the CSV download).
3. Approve or change "LinkedIn: invented, no link".
4. Read docs/CASE-STUDY.md and add the part about the problem in your own words.
