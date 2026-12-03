# PF-4 report: fixes, email drafts, the working screens

**Status:** all four parts done on branch `pf-4-drafts` (work commits 66c8898, 2843121, b0826ca, 78e98a8; this report follows). `npm run verify` green: type check, lint 0 errors 0 warnings, 824 tests (576 before), build. Browser tests green: 12 of 12, desktop and phone, no accessibility violation. **No AI, lead or email provider was called.** Nothing was installed. `pf-3-icp` was pushed at the start; `pf-4-drafts` is not pushed.

## Parts

| Part | Result |
| - | - |
| A. PF-3 fixes | **Done.** Only the instruction body is sent. Industries and countries are mapped in code; what does not map is named in the notes. New scoring rules, dated. A buyer may have no role (owner or cxo). "Any industry" kept. The AI profile route needs your access code and has a daily cap. |
| B. Email drafts | **Done.** Max 120 words, English or German, checked by code. A rejected draft is never shown. With AI off, code builds a labelled template. |
| C. Demo data | **Done.** 8 invented leads for each of the five examples: exactly 2 High, 3 Medium, 3 Low, each set with one person working outside the headquarters country and one record without a role. |
| D. Working screens | **Done.** Pick leads, find email, draft, copy, open on LinkedIn, download CSV; /import for your own file; an owner access-code field that is never stored. |

## Instruction texts and request sizes

Hashes are SHA-256, first 10 hex.

| Text | What is sent | The file | One request | Dry-run request hash |
| - | - | - | - | - |
| Customer profile (changed) | `77e56c9128` (was `366cb4a07c`) | `4e244c5348` | about 3,700 characters (was about 13,000) | `3f8ecc3401` |
| First email (new) | `14c22cc8a5` | `cf0cbc55c6` | about 3,100 characters | `a5a82807e5` |

## Dry runs (saved answers I invented)

These tables show that our checks and scoring work. **They say nothing about how good the AI is.**

Customer profile, scored with the new rules:

| Business | Matches its key |
| - | - |
| T1 Kassenwerk | yes |
| T2 Lagerlicht | yes |
| T3 Prüfwerk Analytics | yes |
| T4 Nordlohn | yes |
| T5 Atlas Freight Systems | yes |

First email:

| Saved answer | Expected | Result | Why rejected |
| - | - | - | - |
| good English | accept | accepted | |
| good German | accept | accepted | |
| made-up fact (English) | reject | rejected | a city and a number that are not in the record |
| banned phrase (German) | reject | rejected | "ich habe Ihren…", "Glückwunsch", "gratuliere" |

4 of 4 as expected.

## Try it

`npm run dev`, open /profile, choose an example, confirm, tick a lead. With AI and data off you get invented email results and the template draft.

## Needs you

1. **Approve or change both instruction texts:** docs/wording/ICP-INSTRUCTIONS.md and docs/wording/EMAIL-INSTRUCTIONS.md. No real run until then.
2. **Approve or change the DRAFT wording** (docs/WORDING.md): everything on the new screens, including the consent note; the owner-mode and "what is sent" notices; the email template in both languages; the reasons a draft is rejected; the banned phrases (list in lib/email/draftWords.ts). Also DRAFT: the 40 invented leads' job titles and company names, and the rule for a buyer without a role (docs/RANKING.md).
3. **Settings file** (I may not open it): check that the example file names `AI_DAILY_CALL_CAP`.
4. **Decide: imported names in downloads.** A file with only a "Full Name" column downloads with empty first and last name, so HubSpot may show contacts without a name. My recommendation: in the download only, split a name of exactly two words, as we already do for email lookup.

## First real runs (separate steps, your go)

After approving the texts: put `AI_ENABLED=true` and `GROQ_API_KEY` in `.env.local`. Then `ICP_EVAL_GO=yes npm run eval:icp` (5 calls, about 4 minutes) and `EMAIL_EVAL_GO=yes npm run eval:email` (4 calls, about 3 minutes). The email run prints the accepted drafts: read them, because the checks do not judge quality.

## What can go wrong

- **The draft checks are not complete, above all in German.** German capitalises every noun, so an invented company without "GmbH" or the like and not after "bei", a city not on our list, a person named outside the greeting, or a number written as a word can pass. In English a single invented word at the start of a sentence can pass. Read every draft before sending it.
- **The checks may also reject good drafts.** How often is unknown until a real run.
- **The AI no longer sees our list of industries,** so it may use words we cannot map. They are dropped and named in the notes.
- The profile instruction text does not tell the AI when to leave a buyer's role empty.
- Groq's pages do not say whether it accepts the way our answer format writes "no role".
- **The daily AI cap (20) is shared by profile suggestions and drafts.** One counted call may be up to three requests, because the AI library retries. The counter lives in memory: on a hosted server it can reset, so there the access code is the real lock.
- A reload forgets everything on the screens: profile, imported file, picked leads, drafts, access code. That is on purpose.
- With an access code, a live search costs one credit per lead; the page starts at 5.

## Skipped or different

- `npm run eval:icp -- --dry` and `npm run eval:email -- --dry` were not typed as commands (they would have asked for permission). The same code ran inside the tests; the tables above come from there.
- The record has no country for a person, so "works in another country" shows only in the job title (for example "VP Operations Poland" at a company headquartered in Belgium).
- A lead that already has an email address in the file shows it and offers no new lookup.

## Existing tests that changed

- Part A, because the round changed the behaviour: the profile route now needs the code; the AI request has no title line, plain-text industries and countries and a new size; the new scoring rules (one test input got a buyer level); the daily caps and setting-name lists gained the AI entries.
- Part C: the profile page's browser test now expects the chosen example's own leads.
- Part D: one line in my new import browser test was wrong when first written (it expected a first name that, by existing design, stays empty). I corrected the line; the code did not change.

**One slip:** once I chained two commands with `;` instead of `&&`, and checks ran after a failed clean-up step. I redid the clean-up and all checks before committing.
