# PF-38 report — One cheap try with a better writer: Claude Haiku 5.5 through OpenRouter, for the email drafts only

Written for the reviewer (and the owner). No AI call, no provider call and no paid service in this round. The only runs were `npm run eval:email -- --dry` (saved answers, no call) and the tests, whose requests are caught by stand-ins for `fetch`. The OpenRouter key in the tests is invented.

Branch `pf-38-haiku-drafts`, from `main` after PR #26 (PF-37). Pushed, not merged. `npm run verify`: exit 0 (tsc OK, lint 0 errors 0 warnings, 74 test files, 2048 passed, build OK). `npm run e2e`: exit 0 (127 passed, 5 skipped).

## What changed

**The package.** My own `npm install` was refused; the owner installed `@openrouter/ai-sdk-provider` 3.1.0 himself, and it is committed with Part A (`85ab149`). Its npm entry lists the peer dependency `ai ^7.0.0`, which is this project's. OpenRouter's docs page does not say which AI SDK version it supports; the npm entry is the evidence.

**A. Records.** DECISIONS has the dated lines (live check 2, the owner's choice, OpenRouter's documentation with its links). EMAIL-2-PLAN has "Live check 2 (scored)": 3 of 5 accepted, bars 1 to 4 missed, with the reasons from the round file and no draft text.

**B1. The provider is a setting.** `DRAFT_PROVIDER` (`groq`, the default, or `openrouter`), `DRAFT_MODEL` (OpenRouter only; `anthropic/claude-haiku-5.5` if unset) and `OPENROUTER_API_KEY`, read from the server's environment only (lib/ai/draftProvider.ts). With none set, nothing changes: same model, same key, same request, same hash. Any other `DRAFT_PROVIDER` value is refused by name. The profile step stays on Groq (its code does not know the setting; a test reads the file).

**B2. Privacy on every request.** Every OpenRouter request carries `provider: { data_collection: "deny", zdr: true, require_parameters: true }`. Sources and quotes below. Tests catch the first request, the one the library sends again, each of the five requests of an eval run, and the prepared-drafts run, and compare `provider` with those three literals. Taking `require_parameters` out of the code turns three tests red.

**B3. Money.** The estimate, a hard cap of $0.50 per run, and a clean stop on 402 (below).

**B4. Privacy page.** One DRAFT sentence in "Owner mode, with live features": it says that if the owner has set OpenRouter for drafts on their own computer, the details go to OpenRouter and the company that runs the model instead of Groq, with no data collection and Zero Data Retention, that the profile suggestion stays with Groq, and that the public site has no such setting. The page cannot read the settings (only the layout may read the environment), so the sentence states the condition.

**B5. The eval's first line** names the provider and the model.

**The reviewer's three additions.**
1. **402 and 403 both stop a run cleanly** (the eval and `demo:drafts`): one request, a plain line pointing at the credits and the key's limit on openrouter.ai, nothing more asked, exit 1. Tested with a 402, a 403, and a 200 answer that carries a 402.
2. **`require_parameters: true`, and only supported settings.** The model's endpoints page (read today, five endpoints) lists `max_tokens` and `response_format` on all five and **not `temperature`, `seed` or `top_p`** on any. So an OpenRouter request holds the model, the messages, `max_tokens` 4096, `response_format` (our JSON schema) and `provider`; **no seed, no temperature, none of Groq's options**. The proof is a test that reads a real request body and fails on any key that is not one of those or in `OPENROUTER_SUPPORTED_PARAMETERS` (`max_tokens`, `response_format`), and on 16 named parameters that must be absent. **Break check done:** adding `temperature` and `seed` to the OpenRouter settings turned two tests red; I restored the file.
3. **A 200 answer with an `error` in its body is a failed call.** The package raises it; our code reads the error's own `code` as the status, so a 402 or 403 in it stops the run, a 500 counts as "unreachable", and the answer is not sent again (one request in the test). The failure line now shows a numeric `code`.

## OpenRouter's privacy option, with its quote

Source: https://openrouter.ai/docs/features/provider-routing, read 2026-12-07.
- `data_collection`: `"deny"` — "use only providers which do not collect user data". (The default is `"allow"`.)
- `zdr`: `true` — "When `zdr` is set to `true`, the request will only be routed to ZDR endpoints." The request-level parameter "can only ensure ZDR is enabled, not override account-wide or guardrail enforcement", so the owner's account-wide setting also counts.
- `require_parameters`: `true` — "Only use providers that support all parameters in your request." With it off, a parameter no provider supports "is ignored".

**Unclear in the docs, and I did not guess:** which HTTP status a request gets when these options leave no provider (503 "There is no available model provider that meets your routing requirements" is the closest documented). It would show as "unreachable". Also unclear: whether the per-endpoint parameter lists change at request time; they are today's reading.

## The cost estimate

At $0.10 per million input tokens and $0.50 per million output tokens (the reviewer's reading, 2026-12-07, and the model page's standard variant; other variants list $0.11 and $0.55; prices may change). For the five cases: about **6,893 input tokens; likely about $0.0019; at most $0.0109** if every answer used all 4,096 tokens it may. The cap is **$0.50**: before each call the run adds that call's worst case to what it has counted (every token used counted at the output price) and makes no call that could pass it. Tests: a tiny cap makes no call at all, a cap with room for one stops after it, and the estimate prints before the first call (and in `--dry`). The owner's key has its own $2 limit.

## The hashes

- Instruction text: unchanged (file `1c80f15c5c`, sent `1f2b67410c`).
- Eval request hash with Groq: **`44e02048dc`** (unchanged; every old pin still holds).
- Eval request hash with `DRAFT_PROVIDER=openrouter DRAFT_MODEL=anthropic/claude-haiku-5.5`: **`58d82a2ba8`**. The first line reads `Request hash: 58d82a2ba8 (provider openrouter, model anthropic/claude-haiku-5.5, 5 drafts)`.

## Changed assertions

None. Every existing test passes as it was; 29 tests were added (tests/openRouter.test.ts). The first line of the eval has a new shape (", provider groq,"); the old tests only check its start.

## Things I did beyond the round file (flagged)

- `npm run demo:drafts` follows `DRAFT_PROVIDER` too, because the owner's step 4 sets it: it names the provider, records the model and a request hash that includes the provider, blanks the right key, and stops on a 402 or 403. Its pacing is still Groq's token limits, so it is slower than needed with OpenRouter, not unsafe.
- With OpenRouter the eval does not wait a minute between two calls; that wait is Groq's token limit.
- The eval's own printed lines and the privacy sentence are listed as DRAFT in docs/WORDING.md (section PF-38).
- I could not open the example env file (rule 1): it should name `DRAFT_PROVIDER`, `DRAFT_MODEL` and `OPENROUTER_API_KEY`.

## DRAFT wording (the owner has to approve)

The privacy sentence and the eval's lines, in docs/WORDING.md under "PF-38". PF-37's two DRAFT sentences (the delete question, the closing-check reason) are still waiting too.

## The owner's steps

1. Create a key named `pipefinch` on openrouter.ai with a $2 limit, and add `OPENROUTER_API_KEY=…` to `.env.local` yourself.
2. `DRAFT_PROVIDER=openrouter DRAFT_MODEL=anthropic/claude-haiku-5.5 npm run eval:email -- --dry` (no call; the first line must show `58d82a2ba8`, and the cost estimate prints).
3. Then `AI_ENABLED=true EMAIL_EVAL_GO=yes DRAFT_PROVIDER=openrouter DRAFT_MODEL=anthropic/claude-haiku-5.5 npm run eval:email` (live check 3, five drafts).
4. `npm run demo:drafts` with the same settings, only after the reviewer has read live check 3.

## Things to know

- The package's own first request with a real key has not been seen by anyone: tests prove what we send, not what OpenRouter answers. If the first live call fails, the line under the table says why (status, code, message, the key blanked).
- Haiku 5.5 takes no `seed` and no `temperature`, so its drafts are not repeatable run to run. The scored run is one run anyway.
