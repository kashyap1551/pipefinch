# PF-5b report — `null` taken out of the AI answer formats

**Status:** built on branch `pf-5b-no-null`. `npm run verify` green (tsc, lint 0 errors, 879 tests, build), browser tests 12 of 12. **No AI call was made, so the fix is not proven.** One real call by the owner will show it.

## What changed

- **Profile answer format:** "no value" is now the plain word `"none"` (one constant, `NO_VALUE`), both for the "any industry" note and for a buyer's role. No `null` and no unions anywhere.
- **Inside Pipefinch nothing changed:** `"none"` is turned back right after the model. A test shows a saved answer with `"none"` in both places gives exactly the proposal that `null` gave.
- **Email answer format:** checked, it had none of these. Unchanged.
- **Schema check test:** now fails on any `null`, type array, `anyOf`, `oneOf` or `allOf`, at every level, in both formats.
- **Eval commands:** a failed call also prints the first 300 characters of Groq's `failed_generation`, when Groq sends it. The server log does not. The key is never printed. Repeats of 24 characters or more of what was sent show as `[sent text]`, so a long quote from the business description is hidden too.
- **Saved answers:** six profile ones now say `"none"`; one new one (`no-values.json`).
- **Tests changed on purpose, because the format was decided to change:** the request test now names the new allowed values, and invented model answers in four test files say `"none"` instead of `null`.
- The ICP instruction text was not touched.

## Request hashes (model openai/gpt-oss-20b)

| Run | Hash | Before |
| - | - | - |
| Profile, one call (T1) | `0f920cbcc9` | `60e6907237` |
| Profile, all five | `5f5372f6f1` | `634426a5c3` |
| Email, one call (`email-good-en`) | `a01bcc9dc6` | unchanged |
| Email, all four | `7481fac861` | unchanged |

## For the owner: the one call

`AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp -- --only T1`

The first line should show `0f920cbcc9`. (Another hash means your settings name another model.) Send the whole output, whether it works or not.

## What the docs did and did not say

- https://console.groq.com/docs/structured-outputs.md confirms the strict-mode sentence "Never errors or produces invalid JSON", and shows "no value" as `["string", "null"]`. It also lists `anyOf`.
- `failed_generation` is **not** on that page or on https://console.groq.com/docs/errors. I read it where the round file and developers' reports put it (for example https://github.com/mozilla-ai/otari/issues/3033). If Groq puts it elsewhere, the extra line will simply not appear.

## Risks to know

- We send `strict: true`, yet Groq answered like its looser mode. So Groq may not be holding the model to the format, and a different mismatch (a value outside a list, a missing field) could still be refused. If so, the new line should show what the model wrote.

## Suggested sentence for the instruction text (DRAFT, not added)

The text never tells the model when to write `"none"`. This could go after rule 7:

> DRAFT: When "any industry" does not apply, set "industries_note" to "none". For a buyer defined by level alone (owner or cxo), set "role" to "none".

Adding it changes the request hash.

## Needs you

- Make the one call above.
- The round file calls the ICP instruction text approved, but the file's title and the handoff still say DRAFT. Say if the label should go.
