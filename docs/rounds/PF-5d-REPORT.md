# PF-5d report — bigger model, three rules, three held-out businesses

**Status:** built on branch `pf-5d-model-rules`. `npm run verify` green (tsc, lint 0 errors, 961 tests, build), browser tests 12 of 12. **No AI call was made, so nothing says yet that the new text scores better.**

## What changed

- **A. Model:** the default is now `openai/gpt-oss-120b`. It also applies to email drafts. The answer limit (4096) and medium reasoning are unchanged.
- **B. Instructions:** your second approved text, word for word (a test compares it with the round file). The industry names are now separated by semicolons.
- **C. Notes:** a note that only says "none" is treated as empty. No synonym list for exclusions.
- **D. Held-out businesses:** H1 to H3 are in the test document, word for word as in the round file, and in the eval. They do not appear on any page. The T1 to T5 keys were not changed.
- **E. Eval output:** eight businesses, a minute apart, about eight minutes, with two counts: "T1 to T5: x of 5 match (target 4 of 5)" and "Held-out H1 to H3: y of 3 match (reported, not tuned)". `--only` works for all eight.

## Size and limits

- One request is now **8,092 to 8,180 characters** for the eight businesses (before, for five: 7,604 to 7,692).
- Estimate, at about 4 characters a token: about 2,050 tokens, plus 4,096 reserved for the answer, about **6,200 of the 8,000 tokens a minute**. One request a minute fits, two may not. That also holds for two profile suggestions in the app.
- Groq's rate-limits page (https://console.groq.com/docs/rate-limits.md) gives for `openai/gpt-oss-120b`: `30 | 1K | 8K | 200K` (requests a minute, requests a day, tokens a minute, tokens a day). It says: "Note that the limits shown below are the base limits for the Developer plan, and higher limits are available for select workloads and enterprise use cases." **The text read did not show the free plan's numbers**, and does not say whether the reserved 4,096 counts.
- If it does count, a full run uses up to about 50,000 of the 200,000 tokens a day: about four full runs a day.

## Hashes (model openai/gpt-oss-120b)

| Run | Hash |
| - | - |
| Profile, one call (`--only T1`) | `6d156bc977` |
| Profile, all eight | `4aee38700a` |
| Email, all four | `fe5398b835` |
| Instructions as sent | `e51de7b701` |
| Instructions file | `1070d2a3b4` |

## For the owner: the example env file

I may not open or change `.env.example`. The new comment line for `GROQ_MODEL` is:

`# Optional. Empty means openai/gpt-oss-120b.`

If your own local settings name a `GROQ_MODEL`, it wins over the new default. Leave it empty or set it to `openai/gpt-oss-120b`.

## For the owner: the two runs

One call first. The first line should show `6d156bc977` and `openai/gpt-oss-120b`:

`AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp -- --only T1`

Wait a minute, then all eight (about eight minutes). The first line should show `4aee38700a`:

`AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp`

Send the whole output of both.

## Risks to know

- **The T1 to T5 score will likely flatter the text.** Its rules were written after seeing how T1 to T5 failed, and use some of their words. H1 to H3 are the fairer signal, but they are only three.
- H1 to H3 stay fair only while no instruction change is made because of their results.
- Strict answers: Groq lists both models as supporting them, yet 20b broke the format in two of your five. 120b has held it in the five answers you reported.
- Email drafts now use the new model too. No test here says how good its drafts are.
- The dry run's saved answers for H1 to H3 are invented. They test the machinery, not the model.

## Changed on purpose (tests)

- Tests naming the old default model, the old instruction hashes, the old approved text and the comma-separated list now name the new ones.
- "Only T1 lets a buyer without a role count" is now "only T1, H1 and H3", as the new keys say.
- Eval tests expect eight businesses, the two count lines and the new "about eight minutes" sentence.

## Needs you

- The two runs above.
- The comment line in `.env.example`.
