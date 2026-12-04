# PF-6b report — two fixes after the AI answers, a finer score, one warning

**Status:** built on branch `pf-6b-fixes`. `npm run verify` green (tsc, lint 0 errors, 1057 tests, build), browser tests 22 of 22 (desktop and phone). No AI, lead or email provider was called. The instruction text, the AI request and the answer keys did not change: the request hash is still `4aee38700a`.

## G. The two fixes

1. **Quote with several pieces (H1):** `"practice owners" and "practice managers"` is now accepted, because each piece is in the description. Between the pieces only punctuation and "and", "or", "und", "oder" may stand. Any other word still refuses the quote.
2. **Industries the customer names (T1):** after the AI answers, code adds a list industry that stands word for word inside the AI's industries quote, up to 5. No synonyms.

How I read rule 2 (change any of these if you meant otherwise):

- The plural "s" may be added to a list name, not removed: "restaurant" does not add "restaurants".
- A hyphenated word is one word: "non-banking" adds nothing.
- "investment banking" adds only itself, not "banking" too.
- An industry the AI lists under "never sell to" is not added.
- It does not run when "any industry" is set, or when the quote is not in the description.

**What it can get wrong:** it reads words, not meaning. A quote such as "firms outside retail" would add "retail". The page shows added industries under the same quote, and the eval's printed profile does not mark which ones code added.

If a quote covered a whole test description, the rule would find: T1 restaurants, T3 automotive, H1 medical practice, H2 insurance, nothing for T2, T4, T5, H3. Nothing was tuned to these.

**Effect on the 03:20 run:** if the model quoted T1 and H1 as reported, that run would now score 46 of 48 (T1 to T5 3 of 5, held-out 3 of 3). This is not a measured result: T1 is fixed only if its industries quote included "small restaurants", and the next run's answers may differ.

## H. The field score

Printed under the two match lines:

```
Field score, T1 to T5: 27 of 30 checks passed
Field score, held-out H1 to H3: 16 of 18 checks passed
Field score, all 8: 43 of 48 checks passed
```

A business with no answer counts as 0 of 6. With `--only`, one line.

**About the 43 of 48 test:** the run's real answers are not in the repo. The test uses altered copies of the invented saved answers that give the same counts. The failed checks I used for T3 (sizes) and T4 (levels) are made up; please do not read them as what the run did.

## I. The clash warning

Shown under both industry fields, once for each shared industry. The search is not blocked. DRAFT words (docs/WORDING.md):

> You chose {industry} and also 'never sell to' {industry}. Leads in {industry} will be left out.

Screenshots: e2e/screenshots/pf-6b/clash-desktop.png and clash-phone.png (not committed, only on this Mac).

## Changed on purpose (tests)

Two older tests in tests/evalExplain.test.ts pinned the exact lines under the eval table. Part H adds lines in that spot, so their expectations now include the field score. Nothing they checked before was removed.

## Your next run

The request hash stays `4aee38700a`. One run is eight calls, about eight minutes:

```
AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp
```
