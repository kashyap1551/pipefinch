# Fixtures

Every person, company, address and key here is **invented**. Only reserved example domains are used (example.com, example.org, example.net).

Shapes follow the official documentation (source URLs in docs/DECISIONS.md). Where the documentation does not show a shape, the fixture is our assumption:

- `demo/preparedDrafts.json`: two **hand-written test drafts** in the shape of lib/demo/preparedDrafts.json, for the browser tests only. No AI wrote them, and they say so. A build shows them only when `PIPEFINCH_TEST_DRAFTS=invented` (read by next.config.ts, set in playwright.config.ts alone); never set it on a host.
- `groq/`: invented model answers, in the shape of the AI SDK's model result (`LanguageModelV4GenerateResult`, bundled with `@ai-sdk/provider`); token counts are made up. `T1`–`T5` answer the five test businesses; `bad-quote` (a quote that is not in the description) and `bad-answer` (that, and a value that is not allowed) are wrong on purpose. No model was ever asked. `email-good-en` and `email-good-de` are drafts our checks accept; `email-made-up-fact` and `email-banned-phrase` are wrong on purpose.
- `hunter/finder-200-no-email.json`: Hunter says no credit is charged when no email is found, but shows no example of that response. We assume status 200 with `data.email` null. To be confirmed on the first approved live call.
- `hunter/error-401.json`, `403`, `429`, `500`: the error envelope (`errors[].id/code/details`) is documented; the `id` value `invented_id` is a placeholder because the docs do not list ids for these.
- `pdl/search-200.json`: `work_email: true/false` is how the docs describe locked contact fields on the free plan. Only the fields Pipefinch asks for are included (plus `location_country`, to prove the parser ignores it).
- `hunter/account-200.json` and `account-200-searches-only.json` (PF-40): the shape of `GET /v2/account` as the docs print it (https://hunter.io/api-documentation, "Account Information"); only `data.requests` is read. The first holds the single credits pool (`requests.credits`), the second has no pool, so `searches` is the Email Finder's quota. The `reset_date` is written as text; the docs print it unquoted, so its real format is unclear, and no code reads it.
