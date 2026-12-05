# Decisions

One dated line per decision or scope change. External facts carry the official page they were read from (all read on 2026-12-03; no provider API was called).

## Data providers (Day 0)

- 2026-12-03 — Default people search: People Data Labs (PDL) Person Search API. Free plan: 100 records a month, contact data not included (https://docs.peopledatalabs.com/support/billing/compare-plans); 1 credit per profile returned (https://docs.peopledatalabs.com/support/billing/how-credits-work).
- 2026-12-03 — Free plan returns job title, role, levels, company name/website/size/industry/HQ country and the LinkedIn URL; work email and phones are locked (Day-0 test; matches the "Professional Resume with T/F Flags" bundle, https://docs.peopledatalabs.com/docs/person-data-field-bundles).
- 2026-12-03 — Default email finding: Hunter (Email Finder, Email Verifier). Free plan: 50 credits a month, API access included (https://help.hunter.io/en/articles/11060999-what-s-included-in-hunter-s-free-plan).
- 2026-12-03 — Apollo: its free plan's people search is paid-only even with a work email (Day-0 test, not re-checked). So Apollo only with the user's own PAID key, switched off until tested. No Apollo client yet.
- 2026-12-03 — Lesson from the Day-0 test: a person's country and their company's HQ country can differ. "Companies in Germany" filters on `job_company_location_country`, never `location_country`.

## Foundation (PF-1)

- 2026-12-03 — Next.js 16.5.0 (App Router), TypeScript strict, Tailwind 4, npm. ESLint held at 9.x: the scaffold installed ESLint 10, which eslint-config-next's plugins do not declare support for.
- 2026-12-03 — Added `tsx` (not in the task list) to run `npm run verify`, as in Career Co-pilot.
- 2026-12-03 — System fonts; the scaffold's Google fonts were removed so that build and page load nothing from another host.
- 2026-12-03 — Kill switches `DATA_ENABLED` and `AI_ENABLED` are on only for the exact value `true`. `lib/leads/source.ts` never calls a live search while data is off. Any future sender of provider requests must go through it.
- 2026-12-03 — Daily caps for our keys: PDL 20 records, Hunter 5 lookups, per UTC day (`PDL_DAILY_RECORD_CAP`, `HUNTER_DAILY_LOOKUP_CAP`). A setting that is not a whole number counts as 0, so a typo spends nothing. Caps do not apply to a user's own key (to be wired in later).
- 2026-12-03 — Allowed values for industry, size, role, level and country are PDL's canonical lists (lib/leads/vocab.ts).
- 2026-12-03 — A confirmed ICP needs at least one industry (max 3), one size band, one HQ country and one buyer role (max 3). A buyer with no levels means any level.
- 2026-12-03 — Exclusions: company domains and industries go into the PDL query (`must_not`). Title keywords are filtered by our code after the search, so those records still cost a credit.
- 2026-12-03 — The PDL request asks only for the fields Pipefinch keeps (`data_include`): no phones, no personal emails, no home location.
- 2026-12-03 — A PDL work email (paid plans) is kept with status `unknown`: PDL gives no verification result with it.
- 2026-12-03 — A record without a full name or company name is skipped, and still counted as billed.
- 2026-12-03 — Hunter status mapping. Finder: `valid` → verified; `accept_all`, or `valid` on an accept-all domain → guessed; `unknown` → unknown; no verification and `provenance: inferred` → guessed. Verifier: `valid` → verified; `accept_all` → guessed; `webmail`, `unknown` or a new value → unknown; `invalid`, `disposable` → the address is removed.
- 2026-12-03 — Provider error texts are never passed on to the user; only the short error name is kept.
- 2026-12-03 — Git author for this repository is set locally (not globally) to the owner's name and account email. Change it before the first push if another address should appear.

## Rounds and publishing (PF-1b)

- 2026-12-03 — Rounds run from docs/rounds via /next-round; builder allow list added.
- 2026-12-03 — GitHub refused the first push of `main` (GH007, private email address). Git author and history left unchanged until the owner chooses a fix (docs/rounds/PF-1b-REPORT.md).
- 2026-12-03 — GitHub's email block checks the most recent commit of a push; the private address form is `ID+USERNAME@users.noreply.github.com` (https://docs.github.com/en/account-and-profile/how-tos/email-preferences/blocking-command-line-pushes-that-expose-your-personal-email-address, https://docs.github.com/en/account-and-profile/reference/email-addresses-reference).
- 2026-12-03 — Claude Code rules: `*` matches any text, and `Bash(ls*)` also matches `lsof` (used in tests/claudeGuards.test.ts; https://code.claude.com/docs/en/permissions). `acceptEdits` also auto-approves `mkdir`, `touch`, `rm`, `rmdir`, `mv`, `cp`, `sed` inside the working folder (https://code.claude.com/docs/en/permission-modes).
- 2026-12-03 — Commits use GitHub's noreply address; history re-signed before the first push. Every commit ID and commit date changed; the files did not.
- 2026-12-03 — Repository is public.
- 2026-12-03 — Claude Code rules checked again: deny is read first, then ask, then allow, and an allow rule cannot make an exception to a deny rule; a final ` *` that is the only wildcard also matches the bare command; page-fetch rules match the exact host only; patterns that limit a command's options are fragile (https://code.claude.com/docs/en/permissions). An explicit ask rule still prompts in `acceptEdits` (https://code.claude.com/docs/en/permission-modes).
- 2026-12-03 — Rules tightened for spellings that still got through: deny `git switch --force`, `git checkout -f`/`--force` and `git push -d`; `git pull --ff-only` is allowed only bare or with `origin`, because other options could follow it (flag spellings read from `-h` of git 2.39.5 on the owner's machine).

## Core engine (PF-2N, unattended night round)

Made by the builder without the owner; each is open to change.

- 2026-12-03 — Fit rule (docs/RANKING.md, DRAFT): high = every point met; medium = buyer role met and exactly one other point not met or without evidence; low = everything else. Level is not checked when the buyer accepts any level. A value that is missing or not on our lists is "no evidence".
- 2026-12-03 — Excluded leads are not ranked; they are listed separately with the field that matched.
- 2026-12-03 — Data off: search gives demo leads (own key or not); email lookup is refused. The shared keys are used only with the owner's access code (header `x-pipefinch-access-code`). Without a code, search gives demo leads and email lookup is refused; a wrong code is refused; with no code configured the shared keys are never used.
- 2026-12-03 — A user's own key (headers `x-pipefinch-pdl-key`, `x-pipefinch-hunter-key`) needs no access code, skips our caps, and is not stored or logged. The routes log nothing and swallow unexpected errors.
- 2026-12-03 — Search cap: the whole requested size is reserved first, or the search is refused; afterwards it is reduced to the records returned. An error answer gives the units back (PDL bills per record returned). No answer, or a 200 we cannot read, keeps them taken.
- 2026-12-03 — Email cap counts lookups: one that finds nothing counts; an error answer is given back; no answer keeps it taken.
- 2026-12-03 — The cap counter is in server memory: it resets on restart and each server process counts for itself.
- 2026-12-03 — Requests leave only through lib/net/send.ts: https, the two provider hosts only, no redirects, 20-second limit. New error kind `unreachable` for both providers.
- 2026-12-03 — Email lookup takes exactly one person per request, with `picked: true`; only first name, last name and company domain are sent.
- 2026-12-03 — CSV import never guesses: a bare country or city is not the company's headquarters; full names are not split; role and level are not read from job titles; a size range other than ours is left empty; only Pipefinch's own email status column is believed.
- 2026-12-03 — CSV export puts company size, headquarters, role, levels, dates, fit, reasons and email status in "Pipefinch …" columns. Formula protection also covers the text after a semicolon, tab or line break inside a cell, because German Excel splits at semicolons.

## Review fixes (PF-2R)

- 2026-12-03 — Reviewer: role and level may be read from the job title with a written rule (lib/ranking/titleRules.ts, printed in docs/RANKING.md, table DRAFT). Only for what the record does not state; the reason names `person.jobTitle`, is marked `inferred` and says "from job title". The lead record itself is not changed, so an export does not write a read role or level into "Pipefinch role" or "Pipefinch levels". This replaces the PF-2N line "role and level are not read from job titles" (the CSV import still fills nothing in).
- 2026-12-03 — Builder: role and level are two ordered lists, first match wins in each. A value the record states but we do not know is not overridden. "Intern" alone is not matched (in German it means "internal").

- 2026-12-03 — Reviewer: tighter Medium. A known buyer level outside the profile's levels is Low, even with the right department; an unknown level with the right department stays Medium. Replaces that part of the PF-2N fit rule.
- 2026-12-03 — Builder: both Medium leads of the demo page had a known level and became Low. One invented demo lead (Noah Exemple) now states no role and no level, so the page still shows a Medium and one reason read "from job title".

- 2026-12-03 — Reviewer: the v1 public deployment is demo only (`DATA_ENABLED` off there). Live data runs only on the owner's own machine (`npm run dev` with `.env.local`). This makes the in-memory daily caps acceptable for v1: PDL's own monthly limit is the hard stop, and no money can be spent on free plans.
- 2026-12-03 — Reviewer: new switch `OWN_KEYS_ENABLED` (on only for the exact value `true`). A user's own key is accepted only with `DATA_ENABLED` and `OWN_KEYS_ENABLED` both on; the shared keys still need the access code. Replaces the PF-2N "own key needs no access code" line only in that own keys must now be switched on.
- 2026-12-03 — Builder: with data on and own keys off, a request that sends an own key is refused (kind `own_keys_off`, 403), not ignored, so the shared key is never spent in its place. With data off nothing changes. Three DRAFT messages no longer suggest using an own key.
- 2026-12-03 — Reviewer: the access code needs at least 24 characters. The server refuses to start with a shorter one (instrumentation.ts), naming the variable and never the value; builder: a short code also opens nothing if it gets through. Use a long random code. Unset stays allowed: then the shared keys are never used.

- 2026-12-03 — Reviewer: an imported lead with only a full name is split into first and last name only when it is exactly two words; otherwise no lookup is offered and the page says why (lib/email/lookup.ts). Builder: a "word" is letters with hyphens or apostrophes; a form of address (Dr, Prof, Mr, Mrs, Ms, Herr, Frau) does not count; half a name is not completed; only imported (csv) records are split; the record itself is not changed. A lead without a company web address gets its own sentence. No lookup button exists yet, so today the sentence appears on a lead card only.

## Customer-profile builder (PF-3)

- 2026-12-03 — Packages added, as the round lists: `ai` 7.0.188 and `@ai-sdk/groq` 4.0.90 (same major versions as Career Co-pilot).
- 2026-12-03 — Builder: `GROQ_MODEL` is optional; unset means `openai/gpt-oss-20b`. Settings in one object (lib/ai/settings.ts): temperature 0, seed 20261203, reasoning effort medium, strict structured output; one answer may take 30 seconds, the SDK's two retries included.
- 2026-12-03 — Reviewer: a profile may say "any industry" with no industries (`industriesNote`). Industry is then met for every lead that is not excluded. Builder: that includes a lead whose record states no industry (an exception to "no evidence never counts as met", marked "any industry accepted" on the reason and in the export); the search then sends no industry filter, only the exclusions; naming industries and "any industry" at once is refused. This replaces the PF-1 line "A confirmed ICP needs at least one industry".
- 2026-12-03 — Builder: in the AI's answer format the note is spelled `industries_note`, as in the unchanged instruction text; in our code it is `industriesNote`. If an answer names industries and also says any industry, the named ones win (the narrower search).
- 2026-12-03 — Builder: limits (3 industries, 3 buyer roles) and duplicates are handled by our code, not written into the answer format: the Groq pages read do not say whether strict mode accepts length limits. A role named twice becomes one buyer with both sets of levels.
- 2026-12-03 — Builder: a quote must be an exact piece of the description (capitals and white space ignored), else the field is emptied to "not enough information". A field with a quote but no value is shown the same way.
- 2026-12-03 — Builder: the AI proposes exclusions as industries only (the one exclusion that has a list of allowed values). The profile page offers no company-domain or title-word exclusions yet.
- 2026-12-03 — Builder: choosing an example shows its fixed, hand-written profile at once, with AI on or off, and says no AI was used. The button always asks the server; with AI off the server answers "AI is switched off" and the page offers the examples.
- 2026-12-03 — Builder: scoring follows the six written rules literally. Rule 6 counts as failed when our checks had to empty a field for lack of a quote. Open for the owner before the first measured run: see docs/rounds/PF-3-REPORT.md.
- 2026-12-03 — Builder: `npm run eval:icp` without `--dry` needs `ICP_EVAL_GO=yes` in the shell (read before any settings file) and `AI_ENABLED=true`; with both it loads the owner's local settings file and waits a minute between two calls. No real run has been made.
- 2026-12-03 — Not decided: the AI route has no access code and no daily limit of its own. `AI_ENABLED` must stay off on the public deployment until that is settled.

## Fixes after PF-3 (PF-4 A)

- 2026-12-03 — Reviewer: only the body of the instruction text is sent, never its title line. "using only the allowed values given below" became "using only the values the answer format allows", and rule 3's "listed" likewise. Still DRAFT. Replaces "an unchanged copy" of docs/drafts/ICP-INSTRUCTIONS.md.
- 2026-12-03 — Reviewer: in the AI's answer format only size bands, roles and levels are fixed lists. Industries, countries and exclusions are plain text there and are mapped in code (exact match after lowercasing and trimming, plus a small alias table, lib/leads/vocabMap.ts). What does not map is dropped and named in the notes. A request is now about 3,700 characters (was about 13,000). This settles the "Unclear in the docs" line about 586 allowed values. Builder: one consequence is that the model no longer sees the names on our industry list.
- 2026-12-03 — Reviewer, fixed before the first measured run: the role rule fails if any "must not" role is proposed; a buyer may have no role only when its levels include owner or cxo (ICP type, ranking, T1 key); a buyer with no levels fails the level rule (docs/quality/TEST-BUSINESSES.md).
- 2026-12-03 — Builder: a buyer without a role takes anyone at one of its levels, whatever the department (docs/RANKING.md, DRAFT). The search asks the lead database for that level without a role. For T1 it counts as the core role only with level owner, as the table says.
- 2026-12-03 — Reviewer: "any industry" stays "met" with the reason "any industry accepted". Kept.
- 2026-12-03 — Reviewer: `POST /api/profile` needs the owner's access code, like search, and counts against a daily cap for our Groq key (`AI_DAILY_CALL_CAP`, default 20, the same in-memory store). Replaces the PF-3 "Not decided" line. Builder: without a code the route answers "needs the access code" and the page offers the examples; a wrong code is refused even with AI off. A call that was sent stays counted, whatever came back; one counted call may be up to three requests, because the AI library retries.

## Email drafts (PF-4 B)

- 2026-12-03 — Reviewer: the second AI job is a short first email (EN or DE): at most 120 words, one clear ask, no flattery, no invented familiarity, no claims about the seller beyond the seller's description, formal "Sie", no links, no attachments. Code checks every draft and a rejected one is never shown as usable. With AI off, code builds a labelled template. A real eval run needs `EMAIL_EVAL_GO=yes` from the owner.
- 2026-12-03 — Builder: only these record fields are sent to the model, and only they may be cited: name (full, first, last), job title, role, levels, company name, size, industry, HQ country and city. No email address, profile link, web address or date leaves the server. The seller's description and the profile's buyers go with them.
- 2026-12-03 — Builder: without the owner's access the route gives the template (labelled), not an error; a wrong code is refused. Drafts and profile suggestions count against the same daily AI cap.
- 2026-12-03 — Builder: the checks. In English every capitalised word inside a sentence must stand in the facts or the description. German capitalises every noun, so there only these are recognised: greeting names, forms of address, company legal forms, "… bei X", and the lists of cities, countries, industries and job titles in lib/email/draftWords.ts. **What can get through:** in German an invented company without a legal form and not after "bei", a city not on the list, a person named outside the greeting, a number written as a word; in English a single invented word at the start of a sentence. Read every draft before using it.
- 2026-12-03 — Builder: stricter than asked: a number must stand in the record or the description (except a call length up to 60 minutes); any link, web or email address is refused; so is Mr, Ms, Herr, Frau, Dr or Prof unless the record has it, because the record states no gender.
- 2026-12-03 — Builder: model, settings and strict structured output are those of the profile suggestion (lib/ai/settings.ts). No new fact about Groq or the AI library was needed; no call was made.

## Demo leads for the examples (PF-4 C)

- 2026-12-03 — Reviewer: for each of T1–T5, 8 invented leads at invented companies, built to land as roughly 2 High, 3 Medium, 3 Low against that example's profile, with one whose HQ country differs from the person's country and one without a role. Builder: exactly 2, 3 and 3, pinned in tests/exampleLeads.test.ts.
- 2026-12-03 — Builder: the lead record has no country for a person (by design), so "another country" shows only in the job title (for example "Owner, Operations Austria" at a company headquartered in Italy). Fit is judged on the headquarters.
- 2026-12-03 — Builder: the 20 earlier demo leads stay and are used by the home page and for any other profile. A demo search ranks an example's own leads when the page names that example (`demoSet` on `POST /api/search`); a live search ignores it.

## Working screens (PF-4 D)

- 2026-12-03 — Reviewer: results can be picked; each picked lead offers "Find email", "Draft email" (EN/DE) with the facts used and the consent note, "Copy" and, with a LinkedIn address, "Open on LinkedIn"; picked leads download as CSV for HubSpot or Pipedrive; /import reads a file, shows the skipped rows and ranks the rest; an access-code field unlocks live search, email lookup and AI where the server allows them, kept in page memory only.
- 2026-12-03 — Builder: the confirmed profile, the description, an imported file and the access code live in React memory shared by the pages (app/session.tsx). Moving by the page's links keeps them; a reload forgets them. Nothing is put in storage, cookies or addresses.
- 2026-12-03 — Builder: a demo lead's email result is invented in the browser (verified, guessed or not found; lib/demo/emails.ts) and says so; nothing is sent for it. Any other lead goes to `POST /api/email`, one person at a time; no address is ever made up for it. A record that already has an email address shows it and offers no lookup.
- 2026-12-03 — Builder: a draft request carries no email address, profile link, company web address or date, also from the browser to our server (lib/email/draftRequest.ts). After any error, a rejection included, the page shows the code-made template with the problem above it.
- 2026-12-03 — Builder: "Open on LinkedIn" appears only for a secure address on linkedin.com (a demo lead's invented example address also), so an imported file cannot send the button elsewhere.
- 2026-12-03 — Builder: the CSV file is read in the browser and not uploaded; limit 2 MB; a file that is not valid UTF-8 is read as windows-1252 (German Excel).
- 2026-12-03 — Builder: with an access code typed, a search asks for 1, 5, 10 or 20 leads, 5 to start with, because each lead of a live search costs a credit. Without a code it asks for 20 (demo).
- 2026-12-03 — Builder: the browser test server has an invented access code, with data and AI off, to try a right and a wrong code.

## First real AI run failed (PF-5a)

- 2026-12-03 — Owner: first real profile run (request hash 3f8ecc3401, openai/gpt-oss-20b) gave `bad_response` for all five businesses; no detail was printed. Builder, no call made: neither answer format breaks a strict-mode rule Groq documents. **Likeliest cause, not proven:** we sent no length limit, and Groq's reasoning page gives 1024 as the default, with reasoning part of the output; at medium effort the answer would not fit.
- 2026-12-03 — Builder: every AI request now sets a length limit of 4096 (lib/ai/settings.ts), the figure in the reasoning page's curl example. The AI library sends it as `max_tokens`, which Groq's API reference calls deprecated in favor of `max_completion_tokens`. Reasoning effort stays medium.
- 2026-12-03 — Builder: `$schema` is no longer sent in either answer format: it is not among the keywords Groq lists (lib/ai/answerFormat.ts). Both formats stay strict; no field needed the non-strict fallback. `anyOf` with `null` stays, as the page lists `anyOf`.
- 2026-12-03 — Builder: tests/answerFormat.test.ts allows only `type`, `properties`, `required`, `additionalProperties`, `items`, `enum`, `anyOf`. It is deliberately narrower than Groq may be (`$ref`, `$defs` and `description` are not used, so not allowed): add one only with its source.
- 2026-12-03 — Reviewer: a failed AI call prints the SDK error class, HTTP status, Groq's error type, code and message (300 characters) and the finish reason, in the evals and the server log (lib/ai/failure.ts). Builder: never the key, the answer or `failed_generation`; a stretch of 24 characters or more that repeats what was sent is blanked, and in a draft the person's and company's names. A shorter echo of the description could remain. Replaces "nothing is logged" for failed AI calls.
- 2026-12-03 — Reviewer: `--only <id>` for both evals (`eval:icp`: T1–T5; `eval:email`: a saved answer's name, which picks its case). Builder: a real `--only` run sends exactly one request (no retries); an unknown id calls nothing.
- 2026-12-03 — Builder: the pinned settings test (tests/aiModel.test.ts) was changed to name the new length limit, as the decided setting.

## Second real AI run: no `null` in an answer format (PF-5b)

- 2026-12-03 — Owner: one real call (`--only T1`, request hash 60e6907237, openai/gpt-oss-20b) printed: `AI_APICallError | HTTP 400 | type invalid_request_error | code json_validate_failed | finish reason none | message: Generated JSON does not match the expected schema. ... Error: jsonschema: '/industries_note' does not validate with /properties/industries_note/type: expected string, but got null`.
- 2026-12-03 — Reviewer: **cause:** the model answered `null` for `industries_note` (right for T1) and Groq's check refused it. The path shows that Groq read our `anyOf` of a string and `null` as a plain string. `buyers[].role` had the same pattern. Groq's page says of strict mode "Never errors or produces invalid JSON"; the message we got is the kind it describes for best-effort mode. So unions with `null` are not safe with Groq. The 4096 length limit gave the model room to answer: it stays.
- 2026-12-03 — Reviewer: **fix:** no `null`, `anyOf`, `oneOf`, `allOf` or type array in any answer format; the plain value `"none"` means "no value" (`NO_VALUE`, lib/icp/proposal.ts). Builder: our own code turns it back right after the model (a buyer's role is `null` inside Pipefinch, the "any industry" note is absent), so the form, ranking, export and demo data are unchanged. The email format had none of these and did not change. Replaces the PF-5a line "`anyOf` with `null` stays" and the `anyOf` and `null` allowances of tests/answerFormat.test.ts.
- 2026-12-03 — Reviewer: when Groq returns `failed_generation`, the two eval commands print its first 300 characters. Builder: the server log never does; the key is blanked, and by the same rule as the error line so are stretches of 24 characters or more that repeat what was sent (so a long quote from the description shows as `[sent text]`) and, in a draft, the person's and company's names. Replaces "never `failed_generation`" (PF-5a) for the evals only.
- 2026-12-03 — Builder: tests whose invented model answers said `null` now say `"none"`; the request test names the new allowed values. The ICP instruction text was not touched.

## Profile instructions after the first full run (PF-5c)

- 2026-12-04 — Owner's first full profile run (2026-12-03, about 23:50, request hash 5f5372f6f1, openai/gpt-oss-20b): it worked technically and **matched 0 of 5 keys**. Causes read from the five answers: industries failed 5 of 5, as the model never saw our 147 names (plain text in the answer format, no list in the request) yet was told to use only allowed values; sizes failed 5 of 5, always "not enough information", as "never guess" was read as "never infer"; buyers lacked levels (T2), were missing entirely (T3) or had "hospitality" as the role of café owners (T1); T3 also scored `quotes: no`.
- 2026-12-04 — **The owner approved the new profile instruction text** in chat (docs/wording/ICP-INSTRUCTIONS.md). It is no longer a DRAFT. The first-email text still is.
- 2026-12-04 — **The answer keys in docs/quality/TEST-BUSINESSES.md were not changed.**
- 2026-12-04 — Reviewer: our code puts the names of `INDUSTRIES` (lib/leads/vocab.ts), as written, comma-separated on one line, where the text says `{INDUSTRY_LIST}`. Builder: three names hold a comma themselves ("glass, ceramics & concrete", "health, wellness and fitness", "leisure, travel & tourism"); kept as decided.
- 2026-12-04 — Builder, T3 `quotes: no`: **cause not found.** A quote ending with the description's last full stop passes the check, and the eval printed only the profile after the checks, so the refused quote was not kept. Two faults found in the check and fixed: quotation marks around a quote, or punctuation after it that the description does not have there, made it fail (they are now taken off, the words still have to be there); a lone full stop counted as a quote (a quote now needs a letter or number).
- 2026-12-04 — Builder: under its table the profile eval prints one line for each failed rule; for `quotes` it names the emptied field and the model's quote (first 200 characters). `POST /api/profile` now returns those refused quotes too (`refused`); the page does not show them.
- 2026-12-04 — Builder: the saved answer fixtures/groq/T1.json now follows rule 6 (owners: role "none", level owner).

## Bigger model and held-out businesses (PF-5d)

- 2026-12-04 — Owner's run, `openai/gpt-oss-20b` with the PF-5c text (request hash 7ddeb62576): **1 of 5**. T2 and T5 failed with `json_validate_failed`: `/buyers` came back as a list, not `{values, evidence}`. So Groq is not holding this model to the answer format, even with `strict: true`.
- 2026-12-04 — Owner's run, `openai/gpt-oss-120b`, same text (request hash 5624f68416): **2 of 5** (T1, T5), all five answers in the right shape. Misses: no size where the description has no size words (T2, T3); no buyer where none is named (T2); "never sell to" written as "staffing agencies" and "HR firms", not names from our list (T4).
- 2026-12-04 — **Owner decided:** the default model is `openai/gpt-oss-120b` (replaces "unset means `openai/gpt-oss-20b`", PF-3). `GROQ_MODEL` still overrides it. The length limit of 4096 and medium reasoning stay. The email drafts use the same default.
- 2026-12-04 — **The owner approved the second profile instruction text** (docs/wording/ICP-INSTRUCTIONS.md): changed rules on company size (5), buyers when none is named (6) and exclusions (8), and a sentence saying the industry names are separated by semicolons (4).
- 2026-12-04 — Owner: the industry names are joined with "; " (replaces the comma line of PF-5c; three names hold a comma themselves).
- 2026-12-04 — Reviewer: a note from the model that is only "none" (any capitals) counts as empty. No synonym list for exclusions: that would be tuning to the test.
- 2026-12-04 — **Owner decided: three held-out businesses, H1 to H3**, keys fixed by the reviewer before any run (docs/quality/TEST-BUSINESSES.md). Never used to tune the instructions; reported apart from T1 to T5, whose keys did not change. The 4-of-5 target stays on T1 to T5.
- 2026-12-04 — Builder: H1 to H3 are only in the eval (lib/eval/cases.ts), not examples on any page. Their saved answers (fixtures/groq/H1.json to H3.json) are invented, so the dry run covers all eight. One run is eight calls, a minute apart.

## Users choose industries themselves (PF-6a)

- 2026-12-04 — **Owner decided in chat, all four:** an empty profile form without the AI ("Fill it in myself"); a searchable picker over the 147 industries, grouped; up to **5** industries instead of 3; industries picked before the AI win over the AI's. No change to the instruction text, the request or any answer key.
- 2026-12-04 — Builder: the confirmed profile and the form allow 5 (`MAX_INDUSTRIES`); the AI's proposal is still cut at 3 (`MAX_PROPOSED_INDUSTRIES`, new). The test that said "at most three industries" now says five, because the owner changed the rule.
- 2026-12-04 — Builder: the groups are Pipefinch's own (lib/leads/industryGroups.ts), only shown in the picker. Eleven: the ten of the round file plus "Arts, sport and leisure". Their names are DRAFT.
- 2026-12-04 — Builder: the picks replace the industries of an AI proposal and of the empty form, at the moment the form opens. They do not change a fixed example, or a form already open. A picked industry that the AI also lists under "never sell to" is left in both lists: the round file says everything else stays.
- 2026-12-04 — Builder: the picker follows the WAI-ARIA combobox pattern (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/, read 2026-12-04): `combobox` on the text box with `aria-controls`, `aria-expanded`, `aria-activedescendant`, `aria-autocomplete="list"`; `aria-selected` on the highlighted option; Down, Up, Alt+Down, Enter, Escape (closes, then clears). While there is text the first match is highlighted, but unlike the page's "automatic selection" leaving the box does not choose it. The page says nothing about groups inside the list; the axe scan of the grouped list found no violation.
- 2026-12-04 — Builder: the form's "never sell to" list now stops at 100, the profile's own limit.
- 2026-12-04 — PDL credits with more industries (docs read 2026-12-04): "We charge **per record retrieved**. Each person record in the `data` array of the response counts as a single credit against your total package." (https://docs.peopledatalabs.com/docs/reference-person-search-api); "Search APIs (Person, Company): 1 credit per profile returned" (https://docs.peopledatalabs.com/support/billing/how-credits-work); "Any array in a query (such as a `terms` array) will have a hard limit of 1000 elements." (https://docs.peopledatalabs.com/docs/input-parameters-person-search-api). No page read links the number of filter values to the cost.

## Two fixes after the AI answers, a finer score, a clash warning (PF-6b)

- 2026-12-04 — Owner's run, `openai/gpt-oss-120b`, second approved text, all eight (about 03:20, request hash 4aee38700a): **T1 to T5 2 of 5** (T2, T5), **held-out 2 of 3** (H2, H3). As the round file reports it; the answers themselves are not in the repo. Two of the misses came from our code: H1's buyers were emptied because the model quoted `"practice owners" and "practice managers"`; T1's industries were only "hospitality" although the description says "restaurants".
- 2026-12-04 — Reviewer: **a quote with several quoted pieces** is checked piece by piece and accepted when every piece is in the description. Builder: between and around the pieces only punctuation and the joining words "and", "or", "und", "oder" may stand; any other word refuses the quote, even a word the description has. The quote is kept and shown as the model wrote it.
- 2026-12-04 — **Product rule (reviewer): code adds industries the customer's own words name.** After the AI answers, a name on the industry list that stands word for word (any capitals, a plain plural "s" allowed) inside the AI's own industries quote is added, up to 5 in all. Never from the exclusions quote; never when "any industry" is set. No synonyms, no change to the request or any answer key. The AI's own industries are still cut at 3.
- 2026-12-04 — Builder, how that rule is read: the "s" may be added to a list name, not taken from it ("restaurant" does not name "restaurants", or "chemical" "chemicals"); a hyphenated word is one word ("non-banking" names nothing); where a shorter name stands inside a longer one, only the longer counts ("investment banking"); a name never runs across two quoted pieces; an industry the answer lists under "never sell to" is not added; the quote must pass the quote check, and then counts even when the AI's own values could not be placed.
- 2026-12-04 — Reviewer: the profile eval also prints a **field score** under the two match lines: checks passed out of one per rule and business (48 for all eight), T1 to T5 and H1 to H3 apart. The match lines stay the main score. The 03:20 run would have been 43 of 48. Builder: a business without an answer counts as no check passed; one business alone gets one line. Two older tests that pinned the last lines under the table (tests/evalExplain.test.ts) now expect the field score there too: the output changed because the round asks for it; their other expectations are as before.
- 2026-12-04 — Reviewer: when an industry is both chosen and under "never sell to", the confirm form warns next to both fields and does not block the search. The sentence is DRAFT. Builder: one warning for each shared industry; screen readers hear it once.

## Email drafts after the first real run (PF-6c)

- 2026-12-04 — Owner's email eval, `openai/gpt-oss-120b` (about 04:10, request hash fe5398b835): **1 of 4 accepted**. As the round file reports it; the drafts are not in the repo. warehouse-en and bakery-en were refused for the number "15", bakery-de for the job title "Inhaber", which the record does not state. The accepted German draft said "retrofitet".
- 2026-12-04 — Cause of the "15", reproduced by a test: the call-length exception let only "-" or a space stand between the number and "minute". The dashes U+2010, U+2011, U+2012, U+2013 and U+2014 were refused; no-break spaces already worked. That this is what happened in the run is likely but not proven: refused drafts were not printed.
- 2026-12-04 — **The number rule was not loosened.** Every dash and space now counts as "-" and " " in that one exception, so "15‑minute" passes as "15-minute" always did. A number above 60 minutes, and a number before any other word, is still refused.
- 2026-12-04 — Builder, beyond the call length, **only stricter**: with a no-break space between two words, an invented job title, company, employer or greeting name got through in German; with the hyphen U+2011, "Co‑Founder" passed for a record saying "Founder". These checks now read no-break spaces as spaces and U+2010 to U+2012 as "-". Cities, countries, industries and banned phrases were not affected. Left alone: in English a capitalised word after a full stop and a no-break space is still refused as a name (a refusal too many, never one too few); an en or em dash inside a title ("Co–Founder") is read as punctuation.
- 2026-12-04 — Email instructions: rules 13 (mention the job only by the job title exactly as given) and 14 (natural business German, no English word where a common German one exists) added word for word from the round file. New hashes: `2b0a7ba0c9` sent, `0cc71cd0a7` file, request `262b5e03ef` (`openai/gpt-oss-120b`, four drafts).
- 2026-12-04 — **Not done:** the round file also asks to replace the title line's DRAFT label with "approved by the owner, 2026-12-04". Claude Code's permission check refused that edit, and the builder did not make it another way. The title line and docs/WORDING.md still say DRAFT, and this line is not an approval. The title line is not sent, so the request is not affected.
- 2026-12-04 — The email eval prints every draft, accepted or refused, with subject and text, a refused one under all its reasons (the table still names four). They are about invented leads only. The app still never hands out a refused draft.
- 2026-12-04 — **Owner approved the first-email instruction text:** rules 1 to 12 on 2026-12-03 (answer "approve email text as is"), rules 13 and 14 on 2026-12-04. The builder did not hear this from the owner directly: it is recorded as the reviewer relayed it in docs/rounds/PF-7N.md (note of 04:25). The title line now says approved. New file hash `f9016cf9e7`; what is sent is unchanged (`2b0a7ba0c9`, request `262b5e03ef`). The two tests that pinned the old title line and file hash now expect the new ones. The lines above that call this text a draft are from before.

## Night round (PF-7N)

- 2026-12-04 — Round file: a privacy page at /privacy, linked in the footer of every page. Builder: its sentences live in app/privacy/text.ts and are all DRAFT. tests/privacy.test.ts fails when the code starts to call a service the page does not name.
- 2026-12-04 — Builder: the round file words the public demo as "nothing sent anywhere". The code does send things to Pipefinch's own server (the description, the confirmed profile, a lead for a draft or an email lookup), so the page says "nothing is sent on to any other company" and lists what reaches our server. It also says a hosting company may keep its own technical logs, which no code of ours controls.
- 2026-12-04 — The round file asks for the owner's full name on the page ("who runs it"). It is the only person's name in the app's own words; it is the author's, not lead data. There is no contact address yet.
- 2026-12-04 — Round file: a workspace in the browser's storage (/workspace). Builder: one key, `pipefinch.workspace.v1`; "Delete everything" removes every key that starts with `pipefinch.` and no other. At most 20 profiles, 200 leads per list, 100 drafts and 100 log lines; the oldest go first. The same profile with the same description is one entry. Only the named fields are written, so an access code or a key cannot ride along (tests/workspace.test.ts, e2e/workspace.e2e.ts).
- 2026-12-04 — Builder: saving is automatic. Picks and looked-up email addresses are NOT saved; a record's own email address is part of the record and is. Lists ranked from an imported CSV or a live search are saved too, which puts real people's data into that browser's storage: the import note and the privacy page say so. This changes what PF-4 promised ("forgotten when you reload"); the file itself is still never uploaded.
- 2026-12-04 — Builder: opening a saved profile makes it the confirmed profile of the page, and its saved list can be worked with as before (pick, draft, download).
- 2026-12-04 — Builder: the repo test for example-only email addresses now skips image files. It had read a git-ignored browser-test screenshot as text and found a chance byte sequence that looked like an address. Its rule for every text file is unchanged.
- 2026-12-04 — Round file: a landing page at `/`; the tool moves to a route such as `/start`. Builder: the old home page (invented leads against a fixed profile) is now `/start`, unchanged in content; `/profile`, `/import` stay. "Try the demo" opens `/profile?example=T1`, which fills in that fixed example and sends nothing; `/profile` is now built for each request because it reads that one value. Three browser tests changed for the move only: home.e2e and profile.e2e open `/start` instead of `/`, and privacy.e2e visits the two new pages too.
- 2026-12-04 — Builder: one set of tokens in app/globals.css; dark follows the system, and a System/Light/Dark list in the top bar overrides it. The choice is saved under `pipefinch.theme` and set by a small script in the head before the first paint (pattern: node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md). Contrast of every text pair (4.5 to 1) and edge pair (3 to 1) is checked in both themes by tests/theme.test.ts (WCAG 2.1, https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio, formula as known; the page was not opened tonight). Thin dividing lines inside cards are decoration and are not held to 3 to 1. Borders of fields and buttons are darker than before.
- 2026-12-04 — Round file: "Send to my CRM" by webhook. Builder: the shape is docs/CRM-WEBHOOK.md (a test keeps the two the same). **Email addresses are not sent**: the round's list of fields does not name them. The request goes from the browser with no cookie, no referrer and no key, and refuses redirects. Only https; an address with a user name or password in it is refused. The log keeps the date and the number of leads of a successful send, never the address.
- 2026-12-04 — Builder: because the browser sends it, the receiving address must allow requests from the Pipefinch page (CORS). A service meant for server-to-server calls only will fail. After a request with no readable answer the page says the leads may or may not have arrived. The n8n steps in docs/CRM-WEBHOOK.md are written in general terms and were **not** checked against n8n's documentation or a running n8n; the same is true of any HubSpot webhook.
- 2026-12-04 — Round file: in a download, a lead with a full name and neither first nor last name is split: first word = first name, the rest = last name (lib/leads/names.ts). One word gives only a first name; "Ludwig van Beispiel" gives "van Beispiel" as last name. The record is not changed, and a record that states either name keeps what it states. This replaces the PF-2N words "full names are not split" for downloads and answers the PF-4 question about two-word names. The rule is wrong for a double first name or a title in front ("Dr. Jane Sample" gives first name "Dr.").
- 2026-12-04 — Builder: because the rule is a guess, a new column "Pipefinch name split" says "from full name" on those rows (the column name and its value are DRAFT). Import uses it to take the split out again, unless the names were changed in the file, so a download still reads back as the record was. The browser test of the import page expected empty name cells; it now expects the split and the mark, because the round changes that behaviour.
- 2026-12-04 — Builder: the split is for downloads only, as the round words it. "Send to my CRM" sends first and last name as the record states them (empty for such a lead), and the email lookup keeps its stricter rule (exactly two plain words).
- 2026-12-04 — Round file: with no environment variables at all, Pipefinch is the public demo. It already was; tests/demoDefault.test.ts now pins it for every switch, the server start and the four routes, and docs/LAUNCH-CHECKLIST.md says what the host gets (nothing). Builder: no server was started with an empty environment in a browser, because on the owner's machine Next.js would load the local settings file.
- 2026-12-04 — Round file: README.md rewritten, and docs/CASE-STUDY.md (DRAFT for the owner) written from the repository's records only. Builder: the round file's list of profile runs ends with "3 of 5 + 3 of 3, 46 of 48 checks". The only record of that figure is the PF-6b report's projection for the 03:20 answers, so the case study says it was not measured. The README's old line that no AI had ever been called is gone: the owner's evals have called Groq.

## Groq and AI SDK: facts and sources

Read on 2026-12-03. No Groq call was made. The long structured-outputs page was only partly returned word for word by the reading tool.

| Taken | Source |
| - | - |
| `openai/gpt-oss-20b` supports Structured Outputs with `strict: true`; strict mode needs every field `required` and `additionalProperties: false`; no streaming or tool use with it | https://console.groq.com/docs/structured-outputs |
| Model id `openai/gpt-oss-20b`; context window 131,072 | https://console.groq.com/docs/model/openai/gpt-oss-20b |
| `reasoning_effort` low, medium, high for gpt-oss (default medium); temperature 0 to 2; `seed` is best effort, not guaranteed | https://console.groq.com/docs/api-reference, https://console.groq.com/docs/reasoning |
| Errors 400, 413, 429, 498, 500, 502, 503 | https://console.groq.com/docs/errors |
| For `openai/gpt-oss-20b`: 30 requests and 8,000 tokens a minute, 1,000 requests and 200,000 tokens a day. **The page did not show clearly that these are the free plan's numbers** | https://console.groq.com/docs/rate-limits |
| `createGroq`, key sent in the `Authorization` header, provider options `reasoningEffort`, `structuredOutputs`, `strictJsonSchema` | bundled with the installed package: node_modules/@ai-sdk/groq/docs/09-groq.mdx |
| Strict mode: every property `required`, `additionalProperties: false`; types string, number, boolean, integer, object, array, enum; `anyOf`; "no value" as a union with `null`. No other keyword rule and no size or depth limit is stated (PF-5a, the page's text read in full) | https://console.groq.com/docs/structured-outputs.md |
| Strict mode "Never errors or produces invalid JSON"; best-effort mode "Can sometimes produce malformed JSON syntax or trigger 400 errors due to schema validation failures"; "no value" is shown as `"type": ["string", "null"]`; `anyOf` is listed too (PF-5b, read word for word) | https://console.groq.com/docs/structured-outputs.md |
| `max_completion_tokens` default 1024, "may be too low for complex reasoning"; reasoning is part of the token output; `reasoning_format` not supported for gpt-oss (PF-5a) | https://console.groq.com/docs/reasoning.md |
| `max_tokens` "Deprecated in favor of `max_completion_tokens`"; values of `reasoning_effort` outside a model's set are refused with 400 (PF-5a) | https://console.groq.com/docs/api-reference |
| `openai/gpt-oss-20b` max output 65,536 tokens (PF-5a) | https://console.groq.com/docs/model/openai/gpt-oss-20b |
| Model id `openai/gpt-oss-120b`; context window 131,072; max output 65,536 tokens (PF-5d, read 2026-12-04) | https://console.groq.com/docs/model/openai/gpt-oss-120b |
| `strict: true` is listed as supported for `openai/gpt-oss-120b` and `openai/gpt-oss-20b` (PF-5d, read 2026-12-04; the reading tool returned only part of the page) | https://console.groq.com/docs/structured-outputs.md |
| `reasoning_effort` low, medium, high for GPT-OSS 120B (PF-5d, read 2026-12-04) | https://console.groq.com/docs/reasoning.md |
| `openai/gpt-oss-120b`: 30 requests and 8K tokens a minute, 1K requests and 200K tokens a day, the same as 20b. "Note that the limits shown below are the base limits for the Developer plan, and higher limits are available for select workloads and enterprise use cases." **The text read did not show the free plan's numbers** (PF-5d, read 2026-12-04) | https://console.groq.com/docs/rate-limits.md |
| Error body `error.message`, `error.type` (no `code` or `failed_generation` on the page; we print `code` when one comes) (PF-5a) | https://console.groq.com/docs/errors |
| The Groq provider sends `maxOutputTokens` as `max_tokens` and no limit when unset; `jsonSchema()` and `Output.object` | bundled with the installed packages: node_modules/@ai-sdk/groq/src/groq-chat-language-model.ts, node_modules/ai/src |
| `generateText` with `instructions`, `Output.object`, `timeout`; `MockLanguageModelV4` from `ai/test` | bundled with the installed package: node_modules/ai/docs (testing, structured data, generate-text reference) |
| `outputFileTracingIncludes`, so the instruction files ship with the profile and draft routes | bundled with Next.js: node_modules/next/dist/docs/app/api-reference/config/next-config-js/output.md |

## People Data Labs: facts and sources

| Taken | Source |
| - | - |
| Endpoint `https://api.peopledatalabs.com/v5/person/search`; billed per record in `data`; default limit 10 requests a minute; response `status`, `data`, `total`, `scroll_token`; `titlecase` | https://docs.peopledatalabs.com/docs/reference-person-search-api |
| `query` (Elasticsearch 7.7) or `sql`, not both; allowed query types include `term`, `terms`, `bool`; arrays max 1000; `size` 1–100, default 1; `data_include`; `titlecase` | https://docs.peopledatalabs.com/docs/input-parameters-person-search-api |
| POST with a JSON body and `Content-Type: application/json`; `bool` with `should` and `must_not` | https://docs.peopledatalabs.com/docs/examples-person-search-api |
| Key in header `X-Api-Key` | https://docs.peopledatalabs.com/docs/authentication |
| Errors 400, 401, 402 `payment_required`, 404 `not_found`, 405, 429 `rate_limit_error`, 5xx `api_error`; body `status`, `error.type`, `error.message` | https://docs.peopledatalabs.com/docs/errors |
| Field names and meanings (`full_name`, `job_title_*`, `job_company_*`, `job_start_date`, `job_last_verified`, `linkedin_url`, `work_email`, `location_country`); free plans see contact fields as true/false | https://docs.peopledatalabs.com/docs/fields |
| Which fields are values and which are true/false flags | https://docs.peopledatalabs.com/docs/person-data-field-bundles |
| Missing values are `null`, missing lists `[]` | https://docs.peopledatalabs.com/docs/data-formatting |
| Strings are lowercase by default; dates are `YYYY`, `YYYY-MM` or `YYYY-MM-DD` | https://docs.peopledatalabs.com/docs/data-types |
| Example record (addresses without `https://`, repeated levels) | https://docs.peopledatalabs.com/docs/example-record |
| `job_company_website`, `job_company_location_country` and the other filter fields are exact-match (`keyword`) fields | https://docs.peopledatalabs.com/docs/elasticsearch-mapping |
| Company sizes | https://docs.peopledatalabs.com/docs/company-sizes |
| Job title levels | https://docs.peopledatalabs.com/docs/job-title-levels |
| Job title roles | https://docs.peopledatalabs.com/docs/job-title-roles |
| Industries | https://docs.peopledatalabs.com/docs/industries |
| Countries | https://docs.peopledatalabs.com/docs/location-countries |
| Rate limit headers and `x-totallimit-remaining` (not used yet) | https://docs.peopledatalabs.com/docs/usage-limits |
| Free plan 100 records, contact data not included | https://docs.peopledatalabs.com/support/billing/compare-plans |
| 1 credit per profile returned by Search | https://docs.peopledatalabs.com/support/billing/how-credits-work |
| 402 means out of credits | https://docs.peopledatalabs.com/support/troubleshooting/out-of-credits |

## Hunter: facts and sources

| Taken | Source |
| - | - |
| `GET https://api.hunter.io/v2/email-finder` with `domain`, `first_name`, `last_name`; response `data.email`, `score`, `accept_all`, `provenance` (`found`, `inferred`, more may come), `verification.date/status` (`valid`, `accept_all`, `unknown`); no credit when nothing is found | https://hunter.io/api-documentation/v2 |
| `GET https://api.hunter.io/v2/email-verifier` with `email`; `data.status` (`valid`, `invalid`, `accept_all`, `webmail`, `disposable`, `unknown`); 202 still running, 222 retry later | https://hunter.io/api-documentation/v2 |
| Key in header `X-API-KEY` | https://hunter.io/api-documentation/v2 |
| Errors: 400, 401, **403 = rate limit**, 404, 422, **429 = usage limit**, 451 `claimed_email`, 5xx; body `errors[].id/code/details` | https://hunter.io/api-documentation/v2 |
| With a single credit pool a search costs 1 credit, a verification 0.5 | https://hunter.io/api-documentation/v2 |
| Free plan 50 credits a month | https://help.hunter.io/en/articles/11060999-what-s-included-in-hunter-s-free-plan |

## CSV columns: facts and sources

Checked again in PF-2R on 2026-12-03. HubSpot and Pipedrive pages were opened. **Apollo's help site refused automated reading (HTTP 403)**, so its names still rest on web search excerpts. No file has been test-imported into any of the three.

| Taken | Source |
| - | - |
| HubSpot default contact properties `First name`, `Last name`, `Email`, `Job title`, `LinkedIn URL`, `Industry`, `Company name` | https://knowledge.hubspot.com/properties/hubspots-default-contact-properties |
| HubSpot default company properties `Company name`, `Company domain name`, `Industry`, `Number of employees`, `Website URL`, `Country/Region` (the company's), `City`, `LinkedIn company page`; `Industry` has about 150 pre-defined options, and the page gives one example, `Airlines/Aviation` | https://knowledge.hubspot.com/properties/hubspot-crm-default-company-properties |
| HubSpot import: each column header corresponds to a property; for default pick lists such as `Industry` a value must match an option's English label or internal value | https://knowledge.hubspot.com/import-and-export/set-up-your-import-file, https://knowledge.hubspot.com/import-and-export/troubleshoot-import-errors |
| The list of HubSpot's Industry options was **not** found on knowledge.hubspot.com. One page points to a Google spreadsheet of possible values, on a site the builder may not open | https://knowledge.hubspot.com/records/enrich-your-contact-and-company-data |
| Pipedrive import fields: person `Name`, `phone`, `email`, `label`, `marketing status`; organization `Name`, `address`, `website`, `LinkedIn profile`, `industry`, `annual revenue`, `number of employees` | https://support.pipedrive.com/en/article/import-fields |
| Pipedrive: a person needs a name, or first name and last name; columns are mapped automatically by column name, else by hand | https://support.pipedrive.com/en/article/importing-data-into-pipedrive-with-spreadsheets, https://support.pipedrive.com/en/article/importing-mandatory-fields, https://support.pipedrive.com/en/article/importing-mapping-your-fields |
| Pipedrive: people have no job title field by default; no default LinkedIn field for people is listed on the pages read | https://support.pipedrive.com/en/article/data-fields-in-pipedrive, https://support.pipedrive.com/en/article/import-fields |
| Apollo (search excerpts only): enrichment downloads use headers such as `Person Linkedin Url` and `Company Name` | https://knowledge.apollo.io/hc/en-us/articles/4409226361229-Use-CSV-Enrichment |
| Apollo (search excerpts only): the contact export's fields include `First name`, `Last name`, `Title`, `Company name`, `Website`, `Industry`, `Email`, `# employees`, `Company country`, `Person linkedin url`, `Company linkedin url`. Import ignores capitals, and reads all of these | https://knowledge.apollo.io/hc/en-us/articles/4409237712141-Export-Contacts-to-a-CSV |
| LinkedIn Sales Navigator offers no CSV export of leads or accounts (read in PF-2N) | https://www.linkedin.com/help/linkedin/answer/a102031/export-account-and-lead-information-from-sales-navigator |

Not settled by the pages: which header spellings Pipedrive maps by itself (including our "Person - " and "Organization - " prefixes), and whether Pipedrive's organization industry takes any text.

- 2026-12-03 — PF-2R: the company's LinkedIn page now goes into HubSpot's own column `LinkedIn company page` (it was in a "Pipefinch …" column, which import still reads).
- 2026-12-03 — Reviewer: HubSpot's `Industry` is filled only where our value has an exact HubSpot equivalent; our value is kept in `Pipefinch industry` (builder: always, mapped or not). Builder: only `Airlines/Aviation` could be verified, so for every other industry HubSpot's column stays empty until the owner supplies HubSpot's list.
- 2026-12-03 — Pipedrive's `Person - Job title` and `Person - LinkedIn URL` stay; the owner needs custom person fields for them.
- 2026-12-05 — **Owner decided** (in chat, as the round file PF-15 reports it): in both files "Pipefinch company HQ city" writes a city the record holds in small letters with capitals (`cityName`, lib/leads/display.ts): each word and each part after a hyphen, but "am, an, der, die, das, im, ob, on, upon, de, del, la, le, di, von, van" stay small unless they start the name; a city with any capital is left as it is. Builder: a word also starts after "(" or "/". The record, the ranking, the email checks and the import did not change, so a file read back holds the city as the file writes it; the round-trip test in tests/csvExport.test.ts now expects that for the city, and every other field as before.

## Unclear in the docs (to settle on the first approved live call)

- Groq does not say how many allowed values or how large an answer format strict mode accepts. Since PF-4 ours carries only the short lists. Since PF-5c the instructions hold the industry names; since PF-5d one request is about 8,100 characters.
- Settled on 2026-12-03 by a real call (PF-5b): do not use `anyOf` with `null` with Groq, although its page lists `anyOf`. "No role" and "no industry note" are the plain value `"none"`.
- Groq does not say why a request sent with `strict: true` can still be refused as `json_validate_failed`, which its page describes for best-effort mode only. Seen again on 2026-12-04 with `openai/gpt-oss-20b`; the owner's five `openai/gpt-oss-120b` answers all had the right shape.
- `failed_generation` is on neither the structured-outputs nor the errors page. Pipefinch reads `error.failed_generation` only when it is there; the name rests on the round file and on developers' reports (for example https://github.com/mozilla-ai/otari/issues/3033), not on Groq's documentation.
- Groq does not say what happens when a strict answer reaches the length limit, whether `max_tokens` still sets that limit for gpt-oss, or whether the requested limit counts against the 8,000 tokens a minute.

- PDL says Search returns 200 for any valid request, even with no records (reference page), and also that 404 means no records (errors page). Pipefinch handles both.
- PDL does not say in one place which field bundle the free plan gets; the fields page only says contact fields appear as true/false.
- PDL does not show what `titlecase: true` does to enum values; the parser lowercases them, so either way works.
- Hunter shows no example of an Email Finder answer with no address. Pipefinch reads 200 with `data.email` null as "no match".
- Hunter does not list the error `id` values for 401, 403 and 429.
- Hunter counts a lookup differently from a verification (1 and 0.5 credits). Our Hunter cap counts lookups; how a verification counts against it is not decided.

## PF-8: a CRM-like interface and an international demo

- 2026-12-04 — Owner (round file PF-8): the interface looks and works like a familiar CRM or sales tool (sidebar, leads table, details panel, one accent colour, Inter), and the demo is no longer mostly German companies.
- 2026-12-04 — Builder: the five demo examples are now five markets (United States first, United Kingdom, India, Sweden, Germany; lib/demo/examples.ts), with 8 invented leads each. T1 to T5, which were also the examples, moved unchanged to lib/eval/businesses.ts: they are eval data. Instruction texts, request hashes and answer keys did not change.
- 2026-12-04 — Builder, beyond the round's words: a demo search with no example (a profile the user filled in) now ranks the 40 leads of all five markets, not the older set of 20 mostly German-speaking ones. That older set stays in lib/demo/leads.ts for the tests only.
- 2026-12-04 — Builder (PF-8): "Find email" and "Draft first email" sit in a lead's panel and need no tick; opening the lead is the choice of that one person. A lookup still sends one lead only, marked as picked. Ticking is for export and "Send to my CRM".
- 2026-12-04 — Builder (PF-8): the leads have their own page, /results; /settings is new; /profile redirects to /start. "Export" takes the ticked leads, or the shown ones when nothing is ticked, in the ranking's order (not the table's current sort). Filters and sorting stay in the browser.
- 2026-12-04 — Builder (PF-8): the list on screen, with its ticks, lookups and drafts, is held in page memory, so moving between pages keeps it. Changing the profile drops a searched list.
- 2026-12-04 — Builder (PF-8): the consent notes by the buttons are one short line each with "What is sent?". So that no fact is lost, /privacy gained the lines about "Send to my CRM", what to leave out of a description, demo lookups and "View on GitHub". No sentence was removed; one was reworded because deleting moved to Settings.
- 2026-12-04 — Builder (PF-8): the "Demo data" badge reflects the data switch at the time the page was made; for prebuilt pages that is the time of the build. On the public host, with no settings, it shows.
- 2026-12-04 — Builder (PF-8): font Inter through `next/font/google`, downloaded at build time and served by the site (node_modules/next/dist/docs/app/getting-started/fonts.md). A browser test checks that no other host is asked.
- 2026-12-04 — Builder (PF-8): the template email no longer writes a second full stop after a company name that ends in one ("… Inc.").

## Launch polish (PF-9)

- 2026-12-04 — **Owner approved the words** (in chat, as the round file PF-9 reports it): every DRAFT sentence in docs/WORDING.md as it is, with docs/CRM-WEBHOOK.md, the banned phrases, the test businesses file and the three DRAFT rows under "AI instruction texts", and with one change, also approved: "{point}: cannot be judged from: {value}" is now "{point}: cannot be judged from “{value}”". One test of tests/repoRules.test.ts that pinned the word DRAFT for the industry groups now expects the approval.
- 2026-12-04 — Round file PF-9, Leads page: the profile is a one-line summary that opens on a press, closed by default on a phone and open on a computer. Builder: "computer" starts at 768px (where the sidebar shows) and the three boxes share a row from 1024px; open or closed is shown by an arrow and `aria-expanded`, with no new words; "Saved in this browser." moved under the table; several notices share one box.
- 2026-12-04 — Round file PF-9, phones (below 640px): compact lead rows without industry and size. Builder: it stays one table; the name's cell spans the name, company and fit columns and holds the badge; long lines are cut with "…".
- 2026-12-04 — Round file PF-9: a saved list's automatic name is the first industry and country with "+N", at most 48 characters. Builder: the round's own example is longer, so the industry is cut and "+N · country" stays whole. Lists saved earlier keep their names.
- 2026-12-04 — Round file PF-9: a demo lead shows "LinkedIn: invented, no link" (DRAFT) in place of a link; real leads keep theirs.
- 2026-12-04 — **Owner decided: /privacy gives the owner's contact address**, as an email link (replaces "There is no contact address yet", PF-7N). It is the owner's own contact, not lead data, now in a public repository on their decision; builder: the tests read it from app/privacy/text.ts and do not repeat it.
- 2026-12-04 — **Not done:** PF-9 part F (a comment line in the example env file). CLAUDE.md rule 1 forbids opening env files and wins over the round file; left to the owner.
- 2026-12-04 — Owner's email eval after rules 13 and 14, as reported in the round file PF-9 (19:4x Berlin time, `openai/gpt-oss-120b`, request `262b5e03ef`): **4 of 4 accepted**. The console output is not in the repo. The reviewer's reading found "retrofitet" again, lower-case subjects (a lower-case "ihre" is not the formal "Ihre") and one stiff German draft. No text or check changed; a check for subject case and Ihre/Ihnen is a possible next step.
- 2026-12-04 — Recorded from the round file PF-9: the owner's profile run after PF-6b (`openai/gpt-oss-120b`, all-eight request `4aee38700a`, T1 alone `6d156bc977`): **T1 to T5 3 of 5, held-out 3 of 3, 46 of 48 checks**. The 4-of-5 target was not reached; the owner accepted it and moved on. The date of the run and of the acceptance is not recorded, and the console output is not in the repo. This replaces the PF-7N note that the figure was only a projection.
- 2026-12-04 — Builder: docs/CASE-STUDY.md (still DRAFT) links two light screenshots from docs/rounds/pf-9/, because the earlier browser-test screenshots are not kept in git. The reviewer's check of the live demo is recorded in docs/LAUNCH-CHECKLIST.md.
- 2026-12-04 — PF-9 fix (round file PF-10, part 0): on CI's Linux a searched list's first row was too low on a phone (429.5px, limit 422). Builder: below 640px the "{shown} of {total} leads" count stands beside the list's name, and the notice and spacing above the table are tighter. No word and no test limit changed. On the Mac the first row now starts at 357.5px (example) and 373.5px (searched and saved lists). The two phone pictures in docs/rounds/pf-9/ were taken again.

## Email subjects, a local CRM try, the README (PF-10)

- 2026-12-04 — **Owner approved** (in chat, as the round file PF-10 reports it): rule 15 of the email instructions as written ("Write the subject like a normal sentence: start with a capital letter. In German, also capitalise nouns and the polite Sie, Ihnen, Ihr and Ihre."); a code check for all-lowercase subjects; a try of "Send to my CRM" with n8n on the owner's own computer; a README for the portfolio.
- 2026-12-04 — **Owner approved the sentence** "LinkedIn: invented, no link" (round file PF-10).
- 2026-12-04 — Email instructions with rule 15, SHA-256 first 10 hex: what is sent `d8012d1038` (was `2b0a7ba0c9`), the file `adef1d2615` (was `f9016cf9e7`). Request hash of the eval's four drafts with `openai/gpt-oss-120b`: `d653919fb8`. Builder: that hash is now pinned in tests/emailEval.test.ts; the same test first reproduced the owner's earlier `262b5e03ef`. The customer-profile text, its hashes and the test businesses did not change. No AI or provider call was made.
- 2026-12-04 — Round file PF-10: a draft whose subject holds letters but no capital letter is rejected (`subjectCase`, "Its subject has no capital letter.", DRAFT). The text of the email is not checked for a lower-case "ihre": it can be correct ("Bäckereien und ihre Kunden").
- 2026-12-04 — Round file PF-10: "Send to my CRM" also accepts `http://localhost…` and `http://127.0.0.1…`, only when the page itself runs on localhost or 127.0.0.1; everywhere else https only, and an address with a user name or password stays refused. Builder: the port may be any, or left out; on such a page one DRAFT sentence is added under the address field, in the send box and in Settings.
- 2026-12-04 — Builder, differing from the round file's words: "nothing goes to n8n's cloud" is not true of a plain `npx n8n`. n8n's documentation says a self-hosted n8n sends data to n8n's servers by default (telemetry, version notices, templates). The start line in docs/CRM-WEBHOOK.md therefore sets the six settings of n8n's "isolate n8n" page. Whether they have that effect was not tried.
- 2026-12-04 — Builder: README rewritten (DRAFT) with three pictures in docs/img/, taken by e2e/readme.e2e.ts. The repository has no licence file and the old README named none; none was added. One bullet of docs/CASE-STUDY.md was brought up to date with the new subject check.

### n8n: facts and sources

Read on 2026-12-04. Nothing was tried against a running n8n.

| Taken | Source |
| - | - |
| "Webhook" node: field "HTTP Method" (POST among the values); "Add Option" → "Allowed Origins (CORS)", a comma-separated list, `*` by default, for "cross-origin non-preflight requests"; "Test URL" and "Production URL"; "Listen for test event" shows the incoming data in the editor | https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook |
| The test webhook stays active for 120 seconds | https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/workflow-development |
| Default path segments `webhook` and `webhook-test` (`N8N_ENDPOINT_WEBHOOK`, `N8N_ENDPOINT_WEBHOOK_TEST`) | https://docs.n8n.io/deploy/host-n8n/configure-n8n/basic-configuration/use-environment-variables/endpoints |
| `npx n8n`; http://localhost:5678; Node.js 20.19 to 24.x; n8n 3.0 and later is not published to npm, so this installs 2.x | https://docs.n8n.io/deploy/host-n8n/install-options/install-with-npm, https://docs.n8n.io/changelog/v30-breaking-changes |
| Telemetry is on by default | https://docs.n8n.io/deploy/host-n8n/configure-n8n/security/control-telemetry |
| To stop an instance connecting to n8n's servers: `N8N_DIAGNOSTICS_ENABLED=false`, `N8N_VERSION_NOTIFICATIONS_ENABLED=false`, `N8N_TEMPLATES_ENABLED=false`, and empty `EXTERNAL_FRONTEND_HOOKS_URLS`, `N8N_DIAGNOSTICS_CONFIG_FRONTEND`, `N8N_DIAGNOSTICS_CONFIG_BACKEND` | https://docs.n8n.io/deploy/host-n8n/configure-n8n/basic-configuration/configuration-examples/isolate-n8n |

Not said on the pages read: how the Webhook node answers the browser's preflight (OPTIONS) request, and what a first start of a self-hosted n8n asks for.

## A check for invented product claims (PF-11)

- 2026-12-04 — Round file PF-11, after the owner's email run with rule 15 (about 20:55 Berlin time, `openai/gpt-oss-120b`, request `d653919fb8`, as pasted to the reviewer; the console output is not in the repo): **4 of 4 accepted, and both bakery drafts claim things the seller's description does not say.** A draft that uses a word of CLAIM_WORDS (lib/email/draftWords.ts, DRAFT) that is not in the seller's description is now rejected (`claim`, DRAFT sentence). The instruction texts, their hashes and the request hash did not change; no AI or provider call was made. Open, recorded and not fixed in code: "motion‑sensing" in the German warehouse draft, no blank line after its greeting and "Ich" after the comma; "stehen Sie täglich vor der Herausforderung" in the German bakery draft.
- 2026-12-04 — Builder: only the same word counts. Hyphen, space and joined spellings, a plural "s" and German adjective endings are the same word; a translation ("real-time" for "Echtzeit") or a related word ("automatic" for "automatically") is not, so such a draft is rejected even though the description comes close. "kein" and "keinen zusätzlich…" are listed beside "keine". A compound without a hyphen ("Echtzeitdaten") gets through.
- 2026-12-04 — Builder, beyond the round's words: the record's company name and job title, written exactly as the record writes them, are taken out before the claims check. Without this, every draft naming an "Integration Manager" would be rejected. The same word about the offer is still rejected.
- 2026-12-04 — Builder: the full texts of the run's drafts are not in the round file or the repository. The tests use invented drafts built around the quoted phrases, so whether the run's own four drafts would be judged the same is not verified.

## The run after the claims check (PF-12)

- 2026-12-04 — **Owner decided and approved** (in chat, as the round file PF-12 reports it): only the same word counts for a claim, no translations (PF-11 choice 1 kept); the lead's own company name and job title are not claims (choice 2 kept); the sentence "It claims something about your offer that your description does not say" and the CLAIM_WORDS list are APPROVED.
- 2026-12-04 — Owner's email eval after the claims check (about 22:00 Berlin time, on `pf-11-claims-check`, `openai/gpt-oss-120b`, request `d653919fb8`, as pasted to the reviewer; the console output is not in the repo): **3 of 4 accepted**. bakery-de was rejected for the invented claim “Echtzeit”. The four drafts as printed are in the round file and in tests/draftClaims.test.ts, where checkDraft judges each as the run did. The reviewer's reading: the English bakery draft no longer invents features; the German warehouse drafts of this run and the one before both hold English words ("motion‑sensing"; now also "retrofitet", against rule 14) and a capital after the greeting's comma ("Ich", then "Als"). Not fixed in this round; no text, check or hash changed. No AI or provider call was made by the builder.

## More claim words, English in German drafts, rules 14 and 16 (PF-13)

- 2026-12-04 — **Owner decided and approved** (in chat, "Claims first", as the round file PF-13 reports it): more words on CLAIM_WORDS (for example "specifically", "designed for", "significantly", "faster", "speziell", "konzipiert", "deutlich", "schnell"; not "fast", "quick", "quickly", "kurz", "simplify"); the reason sentence "It uses an English word where German has a common one" for a new check of German drafts; rule 14 of the email instructions with two examples, and a new rule 16 ("Describe what the offer does only as the seller's description does. …").
- 2026-12-04 — Email instructions with rule 14 changed and rule 16, SHA-256 first 10 hex: what is sent `bc1431f8bf` (was `d8012d1038`), the file `b937630c80` (was `adef1d2615`). Request hash of the eval's four drafts with `openai/gpt-oss-120b`: `7b874ff92b` (was `d653919fb8`, which the test reproduced from the old text before the change). The customer-profile text and its hashes did not change. No AI or provider call was made.
- 2026-12-04 — Round file PF-13: a German draft is rejected for an English word of ENGLISH_IN_GERMAN (lib/email/draftWords.ts, ours, not complete). The seller's description does not allow one; the lead's company name and job title, written as the record writes them, do. Builder: a word includes the parts a hyphen joins to it, so the reason names "motion-sensing" or "Sales-Call"; "call" and "calls" count as such a part, not inside "Callcenter". A person's name and the seller's own name are not excepted.

## The run with rules 14 and 16, two PF-10 sentences, the launch checklist (PF-14)

- 2026-12-05 — **Owner decided and approved** (in chat, as the round file PF-14 reports it): the PF-10 reason "Its subject has no capital letter." and the line under the CRM address field "On your own computer, an address starting with http://localhost works too." are APPROVED. README.md and the n8n steps of docs/CRM-WEBHOOK.md stay DRAFT until the owner has read them.
- 2026-12-05 — **Owner decided** (same place): no further change to the email instructions or checks before the launch on 10 December. The open points of the run below stay known limits.
- 2026-12-05 — Owner's email eval with rules 14 and 16 (about 00:10 Berlin time, on `pf-13-claims` at c32dbd5, `openai/gpt-oss-120b`, request `7b874ff92b`, as pasted to the reviewer; the console output is not in the repo): **3 of 4 accepted**. warehouse-de was rejected: “It uses an English word where German has a common one: “motion-sensing”.” The four drafts as printed are in the round file and in tests/draftClaims.test.ts, where checkDraft gives the same result for each.
- 2026-12-05 — The reviewer's reading of that run: the two new rules worked on it (no draft uses a word of the claims list; the German drafts use the words of rule 14's examples, "rüstet … nach" and "Bestandsverwaltung"). warehouse-de was rightly rejected for "motion‑sensing", copied from the seller's English description; it also writes "Supply‑Chain‑Unternehmen" (English, not on our list) and has no blank line after the greeting; its "ich" after the greeting's comma is correct German. bakery-de was accepted, with "am POS" (an English abbreviation, not on our list) and "Als" with a capital after the greeting's comma. bakery-en says the app can help "manage inventory more efficiently", a claim of how much it helps, of the kind rule 16 forbids; no word of our list catches it. warehouse-en opens with "I see you are Head of Operations …": only given facts, a little like invented familiarity, breaking no rule. No text, check or hash changed; no AI or provider call was made by the builder.
- 2026-12-05 — Launch checklist, the reviewer's checks on the live address (about 00:15 Berlin time, on a computer, main 4121d79, as the round file reports them): owner mode with a made-up code still showed invented leads; Light read well; a demo lead's panel said "LinkedIn: invented, no link"; "Privacy" showed the contact address as a mail link (not pressed). The reviewer saw all automatic checks green on pull requests #11 and #12 (2026-12-04 and 2026-12-05). Still the owner's: "Export CSV", a real phone, the n8n try.

## README and CRM words approved, phone check, token renewed (PF-16)

- 2026-12-05 — **Owner approved** (in chat, as the round file PF-16 reports it): README.md as it stands on main (adeee65), after the reviewer showed it to the owner in two parts; and the words in brackets in step 2 of "What happens" in docs/CRM-WEBHOOK.md, "(when Pipefinch runs on your own computer, an address starting with `http://localhost` or `http://127.0.0.1` works too)". Still DRAFT: that file's section "Try it with n8n on your own computer" (the owner reads it when doing the n8n try) and docs/CASE-STUDY.md. No word changed.
- 2026-12-05 — **Owner decided** (in chat, same place): leave the access code as it is for now; the to-do stays open. Done by the owner the same day: a check of the live demo on a real phone, and a renewed GitHub token (docs/LAUNCH-CHECKLIST.md). The n8n try is still open. Docs only: no code, instruction text or hash changed; no AI or provider call was made.
