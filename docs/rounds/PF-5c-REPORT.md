# PF-5c report — new profile instructions, with the industry list

**Status:** built on branch `pf-5c-instructions`. `npm run verify` green (tsc, lint 0 errors, 931 tests, build), browser tests 12 of 12. **No AI call was made, so nothing says yet that the new text scores better.**

## What changed

- **A. Instructions:** your approved text, word for word (a test compares it with the round file). The DRAFT label is gone for this file. The first-email text is still DRAFT.
- **B. Industry list:** all 147 names now go into the request, in one place in the code. Each listed name is read back as itself, as an industry and as an exclusion.
- **C. Quote check:** see below.
- **D. Results:** under the table, one line for each failed rule, for example `T2 sizes: none proposed; key core 201-500, 501-1000`. For `quotes` it names the emptied field and shows the quote the model gave.
- The answer keys and the five descriptions were not touched.

## T3 `quotes: no`: cause not found

- The last full stop is **not** the cause. A quote ending with it passes the check.
- The eval printed each profile **after** our checks. Every quote visible there had passed. The refused one belonged to a field shown as "not enough information", and was not kept.
- Two real faults in the check, fixed with tests:
  - A quote was refused when the model put quotation marks around it, or added a full stop or comma where the description goes on. Those marks are now taken off. The words must still be there.
  - A lone full stop counted as a quote. It no longer does.
- Neither is shown to be what happened to T3. If it fails again, the new line shows the field and the quote.
- What is still printed below the failure lines is the checked profile, **not** the model's raw answer.

## Request size and hashes (model openai/gpt-oss-20b)

- One request: **7,604 to 7,692 characters** for the five businesses (T2: 7,652). It was about 3,700.
- Estimate, at roughly 4 characters a token: about 1,900 tokens, plus 4,096 reserved for the answer, about **6,000 of the 8,000 a minute**. Groq does not say whether the reserved 4,096 counts.
- So one request a minute fits, two may not. The five-business run already waits a minute between calls, but an automatic retry inside that minute could be refused as too many. The same applies to two profile suggestions in the app.

| Run | Hash | Before |
| - | - | - |
| Profile, one call (T1) | `fa05fbc73a` | `0f920cbcc9` |
| Profile, all five | `7ddeb62576` | `5f5372f6f1` |
| Instructions as sent | `2bdd9405e9` | `77e56c9128` |
| Instructions file | `42b2cda609` | `4e244c5348` |

## For the owner: the two runs

One call first. The first line should show `fa05fbc73a`:

`AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp -- --only T1`

Wait a minute, then all five (a little over four minutes). The first line should show `7ddeb62576`:

`AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp`

Send the whole output of both.

## Risks to know

- **The five are no longer a fair test on their own.** The new text uses words that appear in the test descriptions ("small", "independent", "mid-sized", "large", "groups", "any industry", "head of", "VP", "CIO"). A good score on these five will likely overstate how well it does on a description it has not seen. A few fresh descriptions, with keys written before the run, would show that. I did not change the text.
- **Three industry names contain a comma** ("glass, ceramics & concrete", "health, wellness and fitness", "leisure, travel & tourism"). On a comma-separated line the model may read one as two. Half a name is left out and named in the notes. Separating the names with semicolons would remove this; it changes the hashes.

## Changed on purpose

- Four tests of the old instruction text were replaced or re-pinned: its hashes, the DRAFT title, "the first draft with two changes" (now "the approved text, word for word"), and the request size limit (5,000 to 8,500 characters, since the list now travels).
- The saved T1 answer now follows rule 6 (owners: no role, level owner).
- `POST /api/profile` now also returns any refused quote. The page does not show it.

## Needs you

- The two runs above.
- Say if the industry names should be separated by semicolons.
