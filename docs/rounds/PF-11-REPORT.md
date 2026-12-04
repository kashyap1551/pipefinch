# PF-11 — report

Date: 2026-12-04. No AI call and no provider call. Start: `main` at d8c32ef, which is the merge of `pf-10-emails-crm-readme`. Branch: `pf-11-claims-check`.

## One thing the round asked for that I could not do

**The full texts of your run's drafts are not in the round file or the repository**, only the quoted phrases. So I did not copy them. The tests use invented drafts about the invented companies, built around those exact phrases.

- Proven: the quoted claims are caught, and warehouse drafts written for the test (with "motion‑sensing" in German, the missing blank line and "Ich") pass.
- **Not proven:** that your run's four real drafts would be judged the same. In particular, whether its two warehouse drafts pass. If you paste the four drafts into the next round file, they can replace mine.

## A. The claims check

A draft (subject or text) that uses a word from the claims list, when your business description does not use it, is now rejected: "It claims something about your offer that your description does not say: “real-time”." (DRAFT)

On the rebuilt bakery drafts it finds:

| Draft | Words found |
| - | - |
| bakery-en | “real-time”, “real time”, “integrates”, “without extra” |
| bakery-de | “automatisches”, “Echtzeit”, “ohne zusätzliche” |

The list is in lib/email/draftWords.ts (`CLAIM_WORDS`) and in docs/WORDING.md, both DRAFT.

**Choices I made, for you to confirm or change:**

1. **Only the same word counts.** Hyphen, space and joined spellings, a plural "s" and German endings are the same word. A translation or a related word is not: with "real-time" in your description, a German "Echtzeit" is still rejected; with "automatic", so is "automatically". Your descriptions may be in English while the draft is German, so this can reject a fair draft.
2. **Beyond the round's words:** the lead's company name and job title, written exactly as the record has them, are not treated as claims. Otherwise every draft naming an "Integration Manager" would be rejected.
3. I listed "kein" and "keinen zusätzlich…" beside "keine zusätzliche".

**What gets through:** a claim in other words ("live", "without further tools", "effortlessly"), and German compounds without a hyphen ("Echtzeitdaten"). **What may be rejected unfairly:** an everyday use of a listed word, such as "ab sofort" or "all in one place".

## B. Records

- docs/CASE-STUDY.md: the third email run, the reading (subjects fixed, invented claims in 2 of 4, the open points), the new check, and that the next run is expected to reject some drafts that passed before.
- README.md "Measured": 4 of 4 accepted after rule 15; reading found invented claims in 2; link to the case study.
- docs/WORDING.md: the reason sentence and the claims list, DRAFT. docs/DECISIONS.md: dated lines.
- Recorded and not fixed in code: "motion‑sensing" in German (rule 14), no blank line after the greeting and "Ich" after the comma (warehouse-de); "stehen Sie täglich vor der Herausforderung" (bakery-de).

## C. Checks

| | Before the round | After |
| - | - | - |
| Unit tests | 1285 | 1384, all pass |
| Browser tests | 92: 87 pass, 5 skipped by design (PF-10 report; not run again before the change) | 92: 87 pass, 5 skipped |

`npm run verify` and `npm run e2e` green on the Mac. The new tests were run before the code and failed (75 of the 96 then written; the others expect nothing to be found).

Older tests changed: **none**. tests/emailEval.test.ts gained one test (the eval prints the new reason in the table and above the draft) and tests/repoRules.test.ts one (every claim word is listed in docs/WORDING.md). The new tests are in tests/draftClaims.test.ts.

The instruction texts and their hashes did not change.

## For you

1. Run the four-email test again:

   `cd ~/Desktop/pipefinch && AI_ENABLED=true EMAIL_EVAL_GO=yes npm run eval:email`

   Its first line should show request hash `d653919fb8` (unchanged), model `openai/gpt-oss-120b`. Expect that some drafts are now rejected.
2. Approve or change the DRAFT wording: the reason sentence and the claims list.
3. Say whether translations and related words should count (choice 1), and whether choice 2 is right.
4. Merge `pf-11-claims-check` after its checks (not merged by me).
