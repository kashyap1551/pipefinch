# PF-5a — Why every real AI call failed, and the fix (small round, one lane)

The owner's first real profile run (2026-12-03, request hash 3f8ecc3401, model openai/gpt-oss-20b) returned `bad_response` for all five businesses. No details were printed. Same failure for all five → our request or our parsing, not answer quality.

## Before you start
- You are on `pf-4-drafts` (not pushed). `git switch -c pf-5a-ai-fix`.
- No real AI call yourself, ever. No push until the last step.

## A. Find the cause from the docs and the code (no calls)
1. Read Groq's structured-output docs (https://console.groq.com/docs/structured-outputs and any linked page on supported JSON Schema features for strict mode) and the AI SDK Groq provider docs (https://ai-sdk.dev/providers/ai-sdk-providers/groq).
2. Print the JSON Schema the AI SDK actually sends for BOTH answer formats (profile and email draft) — convert the zod schemas the way the SDK does — and check each keyword against Groq's strict-mode rules: required fields, `additionalProperties: false`, optional vs nullable fields, unions/`anyOf`, enum size, `minLength`/`maxLength`/`pattern`/`format`, number limits, nesting depth, property-name rules.
3. Also check `lib/ai/failure.ts`: which SDK errors map to `bad_response`, and what an HTTP 400 from Groq looks like there.
4. Write the likely cause(s) in the report with the doc sentence for each.

## B. Fix
- Make both answer formats valid for Groq strict mode (e.g. every field required, "no value" as an explicit null or empty array instead of optional, no unsupported keywords); keep the same meaning and all code checks after the model. Update saved answers, tests, request hashes.
- If strict mode cannot express something we need, fall back for that field to non-strict structured output plus our zod check, and say so (dated decision).

## C. Make the next failure explain itself
- The eval scripts and the server log print, on failure: the SDK error class, HTTP status, Groq's error `type`/`code` and message (truncated to 300 characters), and the finish reason. Never the key, never the full prompt.
- Add `--only T1` (any id) to `eval:icp`, and `--only <saved-answer id>` to `eval:email`, so a real check can be ONE call.
- Add a "schema check" test that fails if a future change puts an unsupported keyword into either answer format.

## D. Finish
- `npm run verify` green, e2e green. Commit `PF-5a <part>: …`. Then push `pf-4-drafts` and `pf-5a-ai-fix` with `-u` (asks the owner).

## Report → docs/rounds/PF-5a-REPORT.md
Status line; the cause(s) with doc quotes; what changed in each answer format; new request hashes (profile and email) and the exact one-call command for the owner:
`AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp -- --only T1`
Then stop.
