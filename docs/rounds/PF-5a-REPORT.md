# PF-5a report — why the real AI calls failed

**Status:** fix built on branch `pf-5a-ai-fix`. `npm run verify` green (tsc, lint 0 errors, 862 tests, build), browser tests 12 of 12. **No AI call was made, so the fix is not proven.** One real call by the owner will show it.

## The cause

**Likeliest: the answer had no room.** We sent no length limit. Groq's reasoning page (https://console.groq.com/docs/reasoning), table of settings, gives `max_completion_tokens` a default of **1024**:

> "Maximum length of model's response. Default may be too low for complex reasoning - consider increasing for detailed step-by-step solutions"

The same page speaks of "reasoning chains that are part of the token output", and we ask for medium reasoning. So thinking and answer had to share 1024 tokens. This fits "the same failure for all five". Why it is not certain: the API reference states no default for this setting, and no detail of the failure was kept.

**What `bad_response` could mean** (lib/ai/failure.ts): either an answer our code could not read or that did not match the format (one cut off at the limit included), or Groq refusing the request with HTTP 400. Both looked the same. A wrong key or model name, a busy service and an outage have other names, so they are ruled out.

**The answer formats are very unlikely to be the cause.** I captured both as sent (offline) and checked them against https://console.groq.com/docs/structured-outputs:

| Point | Groq's page | Ours |
| - | - | - |
| Required fields, closed objects | "All fields must be `required` and objects must set `additionalProperties: false`" | Met at every level |
| "No value" | "Use union types with `null` to represent optional values" | No optional field. Two profile fields may be `null` (buyer role, "any industry") |
| Unions | "**Composition:** anyOf (union types)" | Used only for those two |
| Length, pattern, format, number limits | Not mentioned | None used |
| List of allowed values, depth, size, field names | No limit stated | Longest list 24 values; shallow; plain names |
| `$schema` (a header line in the format) | Not among the supported items; Groq's own example in its non-strict mode sends it | Was sent. Removed now |

If Groq refuses a format for a reason it does not document, the next failure will say so.

## What changed

- **Both requests:** a length limit of **4096** (the figure in the reasoning page's example). Reasoning stays medium.
- **Profile format and email format:** only the `$schema` line removed. Fields, meaning, strict mode and all checks after the model are the same. Nothing needed the non-strict fallback. Saved answers needed no change.
- **A failed call now explains itself** in the eval output and the server log, in one line. Invented example:
  `AI call failed: error AI_APICallError | HTTP 400 | type invalid_request_error | code json_validate_failed | finish reason none | message: …`
  It never prints the key or the answer. Long repeats of what was sent are blanked, and so are names in a draft. A very short repeat of the description (under 24 characters) could remain.
- **`--only`:** one business (`eval:icp`) or one saved answer's case (`eval:email`). A real run with it sends exactly one request, with no retry. An unknown name calls nothing.
- **Schema check test:** fails if either format gets anything outside Groq's list.
- One existing test was changed on purpose: the pinned AI settings now name the length limit.

## New request hashes (model openai/gpt-oss-20b)

| Run | Hash |
| - | - |
| Profile, one call (T1) | `60e6907237` |
| Profile, all five | `634426a5c3` (was `3f8ecc3401`) |
| Email, one call (`email-good-en`) | `a01bcc9dc6` |
| Email, all four | `7481fac861` |

## For the owner: the one call

`AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp -- --only T1`

The first line should show `60e6907237`. (Another hash means your settings name another model.) Send the whole output, whether it works or not.

## Risks to know

- The AI library sends the limit under the name `max_tokens`, which Groq calls deprecated. If Groq ignored it, the same failure would come back, now with its detail.
- Groq allows 8,000 tokens a minute for this model and does not say whether the 4096 we allow counts in full. If it does, two AI actions in the app within a minute could answer "The AI service is busy".
