# PF-6b — The two code fixes from the last eval, the finer score, and one warning

PF-6a built parts A to F but not G and H (they were added to the round file after it started). This round does them, plus one warning PF-6a's report asked for.

## Before you start
- You are on `pf-6a-industry-choice`. `git switch -c pf-6b-fixes`. No real AI call. No push until F.
- No change to the instruction text, the request, or any key.

## G. Two fixes after the AI answers (the request stays the same)
The owner's 8-business run (2026-12-04 ~03:20, hash 4aee38700a, gpt-oss-120b): T1 to T5 2 of 5 (T2, T5); held-out 2 of 3 (H2, H3). Two misses come from our code, not the model:
1. **H1 quote check:** the model quoted `"practice owners" and "practice managers"`. Both pieces are word for word in the description ("practice owners and practice managers"), but the check refused the whole quote and emptied the buyers. Fix: when a quote holds several quoted pieces, check each piece on its own; accept if every piece is in the description. Words that are not in the description still fail. Tests, including this case.
2. **T1 industry too broad:** the description says "restaurants", which is an exact name on our list, but the model chose only "hospitality". Fix (plain code, a general rule): after the AI answers, add any industry list name that appears word for word (case-insensitive, a plain plural "s" allowed) inside the AI's own **industries quote**, up to the limit of 5. Never from the exclusions quote; never when "any industry" is set. Record it in DECISIONS as a product rule ("code adds industries the customer's own words name"). Tests.
Do not change any key, and do not add synonyms.

## H. Eval: a second, finer score
Under the two match lines, print the field score: how many of the 48 checks (8 businesses x 6 fields) passed, for T1 to T5 and H1 to H3 separately. This run would have been 43 of 48. Keep the match lines as the main score.

## I. Warn about a clash
PF-6a's report: if an industry is both chosen (industries) and in "never sell to" (exclusions), its leads are silently left out. In the confirm form, show a plain warning next to both fields when they share an industry ("You chose X and also 'never sell to' X. Leads in X will be left out."; DRAFT), and do not block the search. Test it.

## F. Finish
- Unit tests for G and I; the eval test for H (the 43 of 48 example from the last run, using saved answers).
- `npm run verify` and `npm run e2e` green. Commits "PF-6b <part>". Push `pf-6b-fixes` with `-u` (asks).
- Report → docs/rounds/PF-6b-REPORT.md, ending with the owner's command for a fresh 8-business run (the request hash stays 4aee38700a):
  `AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp`
