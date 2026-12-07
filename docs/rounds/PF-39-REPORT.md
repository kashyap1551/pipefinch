# PF-39 report

Branch `pf-39-email-parts-and-live-leads`, from `main` at 9608a7e (PR #27 merged). Pushed, not merged. `npm run verify`: exit 0 (tsc OK, lint 0 errors and 2 warnings, 75 test files, 2071 tests, build OK). `npm run e2e`: exit 0 (127 passed, 5 skipped). No AI call, no provider call, nothing deployed. `.env.example` was committed as it was, by name, without opening it.

## Short version

- **Part A is done.** The model now writes the email in five parts and our code puts each on its own line, so the closing phrase is always on its own line. The words are never touched.
- **Part C stopped on a question for you**, as the round says it should. Nothing for it is built. So parts B to E are a plan, a decision record and a checklist, not a switch. The public site is still the demo.
- **Two things I did differently from the round, flagged below:** the privacy page was not changed, and nothing for the reserve was coded.

## Part A: what changed

- **Answer format** (lib/email/draftParts.ts): `subject`, `greeting`, `reason`, `offer`, `ask`, `closing`, `factsUsed`, all required in what is sent. Our code builds `body` from the five parts in that order, one empty line between. Everything after that (checks, app, template, prepared drafts) sees `subject`, `body`, `factsUsed` as before.
- **Layout only:** inside a part, line breaks and runs of plain white space become one space; one full stop at the very end of the subject goes (not `?`, `!` or an ellipsis). No-break spaces stay, because they group thousands in numbers. A test compares the words before and after.
- **A missing or empty part is refused** with "It leaves out a part of the email: {part}." (DRAFT, in docs/WORDING.md). To name the part instead of the whole answer failing as unreadable, the answer is read a little more kindly than it is asked: a missing part reads as empty (`draftReader`; `answerFormat` takes an optional reader). The format that is sent still requires every field and carries no `default` (a test checks this). All existing checks run on the built body, unchanged.
- **Instruction text:** rules 1 and 20 replaced word for word as in the round, header line updated.
- **Saved answers:** the seven fixtures/groq/email-*.json are split into the five parts, words unchanged (the script checked word for word). `npm run eval:email -- --dry` (run offline): **7 of 7 as expected, with the same reasons.**
- **Records:** EMAIL-2-PLAN, "Live check 3 (scored)"; three dated lines in DECISIONS (live check 3, the owner's decision on the emails with what was built, the owner's decision on live leads); WORDING.md (the new DRAFT reason, the new hashes, the new answer format).

### Hashes

| What | Old | New |
| - | - | - |
| Instruction file | `1c80f15c5c` | **`7d1fa6be1b`** |
| Instruction text as sent | `1f2b67410c` | **`c82fc81955`** |
| Request hash, Groq (`openai/gpt-oss-120b`, five drafts) | `44e02048dc` | **`ee24daacb1`** |
| Request hash, OpenRouter (`anthropic/claude-haiku-5.5`, five drafts) | `58d82a2ba8` | **`febc63678f`** |

### Changed assertions (no expectation of accept or refuse and no reason was changed)

- tests/draft.test.ts: the answer format's field list (was `subject, body, factsUsed`); the two instruction hashes; rule 20's text; a new test for rule 1.
- tests/emailEval.test.ts and tests/openRouter.test.ts: the pinned request hashes (`44e02048dc` to `ee24daacb1`); the "claim" test now edits the `offer` part (was `body`); the OpenRouter "refused draft" test sends its filler as a `reason` part.
- tests/draftHook.test.ts: the answer-format test uses the five parts.
- tests/draftCheck, draftClosing, draftEnglish, draftHook: they read a saved answer through a new helper `savedDraft` (tests/helpers.ts), which builds the draft from its parts. Their expectations are untouched.
- tests/demoDraftsRun.test.ts: its mock model answers in parts (`plainParts`); entries of the prepared file stay in draft form. Its "900 customers" case is now sent as the `offer` part.
- New: tests/draftParts.test.ts (22 tests: order, one line each, layout, no word changed, the full stop, missing and empty parts for each of the five, the sent format).

Note: the 33 prepared drafts in lib/demo/preparedDrafts.json were not touched; their stored request hash is the old one and nothing compares it.

## Part B and the plan

- The owner's decision is one dated line in DECISIONS (with the money rule).
- **docs/LIVE-FOR-CODE-PLAN.md** holds: the limits of part D; what the docs say for part C and why it stops; the setting names for Vercel (names only); what happens when each free allowance is used up; the DRAFT sentences for the privacy page; the tests to write when it is built.

## Part C: which way it took

The round's order: (1) read what is left from the providers; (2) a free shared store, only if (1) is impossible, and stop if its free plan needs a card.

**Option 1 is not possible for both.** Read on 2026-12-07:
- **Hunter: yes.** https://hunter.io/api-documentation, "Account Information": `GET https://api.hunter.io/v2/account`, "This call is free."; `data.requests.searches.remaining` (and `credits` when one pool); `reset_date`.
- **People Data Labs: no usable way.** No usage endpoint (https://docs.peopledatalabs.com/llms.txt). Only a response header, `x-totallimit-remaining` (https://docs.peopledatalabs.com/docs/usage-limits.md), read with a `HEAD` or `GET` on `/v5/person/enrich`. **Whether that read is billed: not stated. Whether the total resets monthly on the Free plan: not stated** (the dashboard says "current term", undefined; https://docs.peopledatalabs.com/support/billing/check-credit-usage.md). Free plan: "Up to 100 monthly records" (https://docs.peopledatalabs.com/support/billing/compare-plans.md). At zero: `402` (https://docs.peopledatalabs.com/support/troubleshooting/out-of-credits.md).

**Option 2 (Upstash Redis through Vercel's Marketplace; Vercel KV no longer exists, https://vercel.com/docs/redis):** free plan 250 MB, 500K commands a month (https://upstash.com/pricing/redis). **Whether the free plan needs a card: not stated. What happens past the free limit: not stated. Whether a Hobby account needs a payment method to install it: not stated** (https://vercel.com/docs/marketplace-storage). The only card text is for upgrading to pay-as-you-go.

I could not show that no card or charge is possible, and the money rule needs that. So, as the round says, I stopped and built nothing for part C. Because the reserve and "Real leads left" depend on C, they are not built either.

**The question for you** (also in the plan, 3.3): 1) When you open Upstash Redis in Vercel's Marketplace and choose Free, does it ask for a card (on Vercel or on Upstash), and does it say what happens at 500K commands? 2) Or do you give an explicit go for one real header read on PDL (rule 2), to see whether it is free and matches the dashboard? 3) Or leave it: the site stays demo-only for everyone.

## DRAFT wording (for you to approve)

- New reason: "It leaves out a part of the email: {part}." (in the app now, in docs/WORDING.md)
- Prepared but NOT in the app: five privacy sentences and the line "Real leads left this month: about {n}", and "This month's free real leads are used up. Try an example, or rank your own list." (docs/LIVE-FOR-CODE-PLAN.md, sections 2 and 6).

## Where I differed from the round

1. **The privacy page (E1) was not changed.** Today it says live features "are meant for the owner's own computer", which is true; with nothing built, a change would make a public page say something untrue. The sentences are ready in the plan.
2. **LAUNCH-CHECKLIST (E2):** I added a section "Settings for code holders (NOT switched on)" with the names, the switches (`OWN_KEYS_ENABLED` stays off), the first check and the undo steps (remove the settings, replace every key ever set there), and left "Settings on the public host" as it is, since it stays true until the build.
3. The sub-readers of the docs were helper agents fetching public pages; no provider API was called.

## The owner's steps, one at a time

1. `DRAFT_PROVIDER=openrouter DRAFT_MODEL=anthropic/claude-haiku-5.5 npm run eval:email -- --dry` (no call). The first line must show `febc63678f`.
2. `AI_ENABLED=true EMAIL_EVAL_GO=yes DRAFT_PROVIDER=openrouter DRAFT_MODEL=anthropic/claude-haiku-5.5 npm run eval:email` (live check 4, five drafts, about $0.002 likely, $0.011 at most, cap $0.50).
3. Answer the part C question above (one of the three). Only after that, on Vercel with the reviewer: the setting names (docs/LAUNCH-CHECKLIST.md, "Settings for code holders"), a new access code made with `openssl rand -base64 32`, and a first check: one real search of 10 records on your own business. Nothing is to be set on Vercel before the build exists.

## Hashes to print

Groq `ee24daacb1`; OpenRouter `febc63678f`; instruction file `7d1fa6be1b`; instruction text as sent `c82fc81955`.
