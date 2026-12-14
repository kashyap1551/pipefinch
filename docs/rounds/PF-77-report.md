# PF-77 report: the three check faults

Branch `pf-74-research-fixes`. Pushed, not merged. One pull request for PF-74 to PF-77: the reviewer opens and merges it. **No paid call and no AI call was made.**

## What changed

| # | Fault | What happens now |
| - | - | - |
| 1 | German launch words | "ist da", "sind da" and "jetzt verfügbar" count. "Neu:" already counted. Added by the builder: "ist da für …", "da, um …" and "da, wenn …" do not count ("we are here for you" is no launch) |
| 2 | "Automating" refused | A sentence about the company keeps a claim word when its own quote says it in German or Swedish. Nine word families, ours and not complete. Email drafts are unchanged |
| 3 | Quote over 300 characters | For "what they do" only: cut to the shortest part that holds the fact. The whole quote must be on the page; the part must hold every word and number the sentence shares with it (at least two words, or one number) and pass the checks again. Otherwise refused as before |

## The checks again on PF-76's answers

PF-76 saved its briefs, **not the pages or the AI's raw answers**. So the answers were rebuilt from the briefs, and the three public sites were read once more by the research robot (no AI, no cost). Old and new checks then judged the same pages. The old checks gave exactly PF-76's result, so the rebuild is faithful.

| Before → after | TeamViewer | Pipedrive | Typeform |
| - | - | - | - |
| Reasons to call | 2 → **3** | 2 → 2 | 2 → 2 |
| Sentences with a quote kept | 4 → **6** | 8 → 8 | 8 → 8 |
| Fit score | 5 → 5 | 4 → 4 | 4 → 4 |

What TeamViewer gets back:

| Fix | Now shown | Its quote |
| - | - | - |
| 1 | Reason to call, a new product | "TeamViewer DEX Essentials ist da" |
| 2 | "TeamViewer's platform is meant to help people work digitally by improving and automating processes." | "TeamViewers Digital-Workplace-Plattform ermöglicht effizientes, digitales Arbeiten durch die Optimierung und Automatisierung von Prozessen." |
| 3 | "TeamViewer began as software for remote access to computers." | "Was 2005 in Göppingen bei Stuttgart als Software für den Fernzugriff auf Computer begann" (cut from over 300 characters) |

## Limits

- **Remote access is back as history:** the sentence says how TeamViewer began, not what it sells today. "IT support" is still in no sentence.
- **Code compares words, not meaning.** A sentence with too few words in common with a long German quote is still refused. A kept part could share words and still say something else; it stands under its sentence for the reader to judge.
- **These are not new briefs.** The AI was not asked again.

## The reviewer's rating of PF-76's briefs

**Given by the reviewer, an AI model, not by the owner.** Blind, on the briefs of PF-76-B, before this round's fixes:

- Useful: **3 of 3**. Pipedrive and Typeform strong.
- TeamViewer weakest: "what they do" holds one fact about Tia and misses the core business (remote access). PF-77's long-quote fix should bring it back.
- No sentence claims more than its quote.

The owner's own rating (docs/RESEARCH.md, pass bar 3) is not replaced by this.

## Checks

`npm run verify` is green. Browser tests: 364 passed, 23 skipped.

## Also on this branch

The reviewer's framed mockup is at the top of the README, in its own commit. Two tests pin which pictures the README shows (tests/readmeLinks.test.ts and tests/repoRules.test.ts); both now expect the mockup, and the second accepts a JPEG. No size limit changed (193 KB of 300).
