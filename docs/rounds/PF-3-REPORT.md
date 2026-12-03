# PF-3 report: the customer-profile builder

**Status:** branch `pf-3-icp`, work commit f40adcf (this report is committed after it). `npm run verify` green: tsc, lint 0 errors 0 warnings, 576 tests (448 before), build. `npm run e2e` green on desktop and phone, with no accessibility violation. **No AI, lead or email provider was called.** `pf-2r-review` was pushed with the reviewer files (65b1ff7), ready for the pull request. `pf-3-icp` is not pushed.

**Packages installed:** `ai` 7.0.188 and `@ai-sdk/groq` 4.0.90. Nothing else.

**Instruction text:** docs/wording/ICP-INSTRUCTIONS.md, an unchanged copy of your draft. SHA-256, first 10 hex: **`366cb4a07c`**.

## Parts

| Part | Result |
| - | - |
| A. Model and settings | **Done.** Model `openai/gpt-oss-20b` unless `GROQ_MODEL` says otherwise. AI is off unless `AI_ENABLED` is exactly `true`. |
| B. Instruction text, pinned | **Done.** Marked DRAFT. |
| C. Profile proposal and checks | **Done.** A quote that is not in the description empties its field. "Any industry" is now allowed. |
| D. Five examples without AI | **Done.** Each shows a fixed profile made from the answer key's "core" column, labelled "written by hand, no AI". |
| E. Saved answers and eval | **Done, dry only.** |
| F. /profile page | **Done.** Linked from the home page. |

## Eval dry run (saved answers)

These answers are invented by me. The table proves the scoring works; **it says nothing about how good the AI is.**

| Business | Matches its key |
| - | - |
| T1 Kassenwerk | yes |
| T2 Lagerlicht | yes |
| T3 Prüfwerk Analytics | yes |
| T4 Nordlohn | yes |
| T5 Atlas Freight Systems | yes |

5 of 5 (target 4 of 5). Two further saved answers are wrong on purpose (a made-up quote; a value that is not allowed); the checks catch both.

## Needs you

**1. Approve or change the instruction text.** No real run until then. Two things to look at:
- It speaks of allowed values "given below" and "listed", but lists none. They travel only in the answer format, which forces the AI to use them. I did not confirm that the model also reads them as a list.
- The whole file is sent, including its title line with "DRAFT, needs the owner's approval".

**2. Decide on the scoring rules before the first measured run** (afterwards the keys are fixed). I applied them as written:
- The role rule ignores "must not": a profile that adds engineering for T1 still matches.
- T1 allows "no role" for owners, but our profile cannot hold a buyer without a role.
- A buyer with no level means "any level", including entry, and still passes the level rule.

**3. Approve the other DRAFT wording** (docs/WORDING.md): the notice saying what is sent to Groq, the page's labels, the seven answers when a suggestion fails, "any industry accepted". Also DRAFT: the five businesses and keys (docs/quality/TEST-BUSINESSES.md), and the quotes I chose by hand for the example profiles. Some are weak, for example T3's company size rests on the word "plants".

**4. "Any industry" counts as met even when a lead states no industry.** I followed the round. It is an exception to "no evidence never counts as met"; the reason says "any industry accepted". Say if such a lead should stay "no evidence".

**5. The AI route has no access code and no daily limit.** Keep `AI_ENABLED` off on the public deployment, or anyone could use your Groq key. This needs a decision in a later round.

**6. Settings file** (I may not open it): check that it names `AI_ENABLED`, `GROQ_API_KEY` and, optionally, `GROQ_MODEL`.

## The first real run (separate step, your go)

After approving the text: put `AI_ENABLED=true` and `GROQ_API_KEY` in `.env.local`, then run `ICP_EVAL_GO=yes npm run eval:icp`. It prints a request hash first, makes five calls one minute apart (a little over four minutes) and prints the table and the five proposals. Dry-run hash today: `3b29a14830` (it changes if the text, model, settings, answer format or descriptions change).

What could go wrong, because Groq's pages do not settle it:
- Our answer format carries 586 allowed values (about 13,000 characters per request). Groq states no limit on this for strict mode; it may refuse it.
- Groq's table shows 8,000 tokens a minute for this model, but not clearly for the free plan. Hence the one-minute wait.

## Worth knowing

- **The examples look weak against the demo leads**, which were not made for these businesses. Of 20 leads: no example gets a High; T1 gets 2 Medium, T2 and T4 get 1, T3 and T5 get none. The page says so. Invented leads per example would fix it.
- **The page only ever shows demo leads,** even with live data on: it sends no access code.
- **Exclusions on the page are industries only.** No company domains or title words yet.
- **A bug found by looking at screenshots:** both main buttons were white on white. The accessibility scan did not report it. Fixed, and the browser test now checks their colours.
- **Existing tests:** no expected result changed. Two lists of setting names gained `GROQ_MODEL` and `ICP_EVAL_GO`; the wording check now covers the new sentences.
