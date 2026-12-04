# PF-13 — report

Date: 2026-12-04. No AI call and no provider call. Start: `main` at 4121d79, the merge of `pf-12-records` (PR #11). Branch: `pf-13-claims`.

## What changed

- **More claim words.** English: "specifically", "specially", "designed for", "built for", "made for", "tailored", "tailor-made", "purpose-built", "significantly", "dramatically", "drastically", "substantially", "considerably", "faster". German, with endings: "speziell", "konzipiert", "maßgeschneidert", "deutlich", "erheblich", "drastisch", "schnell", and "eigens". As before, a word passes only if your business description uses the same word. "fast", "quick", "quickly", "kurz" and "simplify" are not on the list.
- **New check for German drafts:** "It uses an English word where German has a common one: “retrofitet”." Caught anywhere inside a word: "retrofit", "sensing", "tracking", "feature", "workflow", "insight", "benefit", "challenge". Caught as whole words: "call", "calls". The list is ours and not complete.
- **Instructions:** rule 14 now gives two examples; new rule 16. Nothing else in the file changed.
- The claims list's comment in the code now says APPROVED. docs/WORDING.md marks the new words, the new reason, rule 14 and rule 16 as approved.

| | Old | New |
| - | - | - |
| Hash of what is sent | `d8012d1038` | `bc1431f8bf` |
| Hash of the file | `adef1d2615` | `b937630c80` |
| Request hash (four drafts, `openai/gpt-oss-120b`) | `d653919fb8` | `7b874ff92b` |

All 1389 tests, among them the old request hash `d653919fb8`, passed on the old text before anything was changed.

## Your last run's drafts under the new checks

| Draft | On the run day | Now |
| - | - | - |
| warehouse-en | accepted | accepted |
| bakery-en | accepted | accepted |
| warehouse-de | accepted | **rejected** |
| bakery-de | rejected: “Echtzeit” | **rejected** |

warehouse-de, four reasons:

- It claims something about your offer that your description does not say: “speziell”.
- It claims something about your offer that your description does not say: “deutlich”.
- It uses an English word where German has a common one: “retrofitet”.
- It uses an English word where German has a common one: “motion-sensing”.

bakery-de, five reasons (the app and the eval's table show the first four; the eval prints all above the draft):

- It claims something about your offer that your description does not say: “Echtzeit”.
- It claims something about your offer that your description does not say: “speziell”.
- It claims something about your offer that your description does not say: “konzipiert”.
- It claims something about your offer that your description does not say: “schnelle”.
- It uses an English word where German has a common one: “Bestands-Tracking”.

The four drafts are unchanged, letter for letter. The four saved answers in fixtures/groq are judged as before (two accepted, two rejected) and get none of the new reasons.

## Older tests whose expected result or input changed

| Test | Old | New | Why |
| - | - | - | - |
| draftClaims, "rejects the German bakery draft for its claims, and for nothing else" (now "…for its claims and its English word…") | 3 claims | the same 3, and “Bestands-Tracking” | new word "tracking" |
| draftClaims, "lets both warehouse drafts pass" (now "lets the English warehouse draft pass, and rejects the German one…") | both accepted | German one rejected: “motion-sensing” | new word "sensing" |
| draftClaims, run after the claims check, "judges warehouse-de as the eval did" (now "…under today's checks") | accepted | rejected, 4 reasons | new words |
| draftClaims, same block, "judges bakery-de …" | 1 reason | 5 reasons | new words |
| draft, "has rules 13 and 14 right after rule 12" | old rule 14 | new rule 14 | text changed |
| draft, "has rule 15 right after rule 14 …" (now "rules 15 and 16 …") | 15 is last | 16 is last | text changed |
| draft, "is the pinned approved text" | old hashes | new hashes | text changed |
| emailEval, "has the pinned request hash" | `d653919fb8` | `7b874ff92b` | text changed |

All drafts in these tests are as they were. In tests/emailEval.test.ts, two tests send an English answer to the German bakery case; that refused draft now also gets “retrofits” and “motion-sensing”. Their expected results did not change. warehouse-en and bakery-en kept their results.

Added: tests/draftEnglish.test.ts (new), the new claim words in tests/draftClaims.test.ts, one test in tests/repoRules.test.ts (each English word is listed in docs/WORDING.md). The new tests were run before the code and failed.

## Checks

| | Before the round | After |
| - | - | - |
| Unit tests | 1389, all pass | 1525, all pass |
| Browser tests | 92: 87 pass, 5 skipped by design (PF-12 report; not run again before the change) | 92: 87 pass, 5 skipped |

`npm run verify` and `npm run e2e` green on the Mac.

## What you accept with these rules

- **More German drafts will be rejected, some unfairly.** "deutlich" and "schnell" are everyday words: "Über eine schnelle Rückmeldung freue ich mich" is rejected too, unless your description says it. A rejected draft is not shown; the person gets the template.
- **Names are only partly excepted.** The lead's company name and job title may be written as the record has them. A seller's own name or a person's name that holds a listed word (say a seller called "… Insights") would get every German draft that writes it rejected. A shortened company name ("Muster Tracking" for "Muster Tracking GmbH") is rejected too.
- **Still gets through:** claims in other words, German compounds of a claim word ("Echtzeitdaten", "Schnellkasse"), English words not on the list, and a capital after the greeting's comma.

## Choices I made

- A hyphenated word is one word: the reason names “motion-sensing”, not “sensing”. "call" counts in "Sales-Call", not in "Callcenter".
- The list of English words has no separate approval on record; docs/WORDING.md names the round file as its source.

## For you

1. Run the four-email test on this branch:

   `cd ~/Desktop/pipefinch && AI_ENABLED=true EMAIL_EVAL_GO=yes npm run eval:email`

   Its first line should show request hash `7b874ff92b`, model `openai/gpt-oss-120b`.
2. Merge `pf-13-claims` after its checks (not merged by me).

README.md and docs/CASE-STUDY.md are unchanged: there is no run with the new text yet.
