# PF-5b — Take `null` out of the answer formats (the real error is known now)

The owner's one real call (2026-12-03 22:57, request hash 60e6907237, openai/gpt-oss-20b, `--only T1`) printed, thanks to PF-5a C:

```
AI_APICallError | HTTP 400 | type invalid_request_error | code json_validate_failed | finish reason none |
message: Generated JSON does not match the expected schema. ... Error: jsonschema: '/industries_note' does not validate with
/properties/industries_note/type: expected string, but got null
```

What this tells us:
- The 4096 length limit gave the model room: it answered. Keep it.
- The model chose `null` for `industries_note` (correct for T1), and Groq's check refused it. The path says `/properties/industries_note/type: expected string`, so Groq treated our `anyOf: [{type: string, enum}, {type: null}]` as plain string.
- Groq's structured-outputs page shows "no value" as `"type": ["string", "null"]`, not as `anyOf`, and says strict mode "Never errors or produces invalid JSON"; the message we got is the best-effort one. So unions with `null` are not safe with Groq. `buyers[].role` has the same pattern and would fail next.

Fix: no `null`, no `anyOf`, no type arrays anywhere in an answer format. A plain allowed value means "no value".

## Before you start
- You are on `pf-5a-ai-fix`. `git switch -c pf-5b-no-null`.
- No real AI call yourself, ever. No push until D.

## A. Profile answer format (lib/icp/proposal.ts)
1. One constant for "no value": `NO_VALUE = "none"`, in one place.
2. `industries_note`: `z.enum([ANY_INDUSTRY, NO_VALUE])`. "none" means no note.
3. `buyers[].role`: `z.enum([...JOB_ROLES, NO_VALUE])`. "none" means a buyer with no role (allowed only with owner or cxo levels, as today).
4. Right after the model, map "none" back to today's internal meaning (`industriesNote` absent; role `null` in our own types), so ranking, the form, export, demo data and everything downstream stay as they are. Our internal types may keep `null`; only what is sent to Groq changes.
5. Instruction text (docs/wording/ICP-INSTRUCTIONS.md): unchanged; it is approved. The allowed values carry the choice. If you think a sentence would help, write it in the report as DRAFT; do not change the file.

## B. Email answer format
- Confirm it has no `null`, `anyOf`, `oneOf`, `allOf` or type array (a quick grep found none). If it has any, same treatment, same constant.

## C. Tests and records
1. tests/answerFormat.test.ts: remove `anyOf` from the allowed keywords. Fail on any `null` type, any type array, and any `anyOf`/`oneOf`/`allOf`, in both formats, at every level.
2. A test: a saved model answer with "none" in both places gives exactly the same Proposal as today's answer with `null`.
3. Saved answers in fixtures/groq: `null` becomes "none" where the answer format now requires it. Update request hashes and tests.
4. The eval scripts (only there, not the server log): on a failed call, also print the first 300 characters of Groq's `failed_generation` when present (it is the model's answer about an invented test business; never print the key or the prompt).
5. docs/DECISIONS.md: a dated line with the error above, the cause, the fix, and the Groq page sentence. Update the "Unclear in the docs" line about `anyOf` with `null`: settled, do not use it.

## D. Finish
- `npm run verify` and `npm run e2e` green. Commits "PF-5b <part>". Push `pf-5b-no-null` with `-u` (asks).
- Report → docs/rounds/PF-5b-REPORT.md: what changed, the new profile and email request hashes, and the exact one-call command for the owner:
  `AI_ENABLED=true ICP_EVAL_GO=yes npm run eval:icp -- --only T1`
  (say which request hash its first line should show).
