# PF-88: the meaning check, prepared and not run — report

Written for: the owner and the reviewer. Branch `overnight-1216`, 16 December 2026. Bars: docs/rounds/PF-88.md.

## What was built

- **The check** (lib/research/meaning.ts): a second model reads each reason and each fact of the brief as "sentence + quote" and says yes or no. One call per research. A "no" takes the claim out (counted in "left out by the checks"); a "yes" changes nothing; a failure, the daily cap or a bad answer leaves the research as it was, with one log line.
- **The switch** `MEANING_CHECK_ENABLED`: off unless exactly `true`. With it off the research makes the same two calls as before.
- **The step** `meaning` in lib/ai/models.ts: Claude Haiku 5.5, low effort. Its instruction text, docs/wording/MEANING-INSTRUCTIONS.md, is a **DRAFT**.
- **The 20 pairs** (fixtures/meaning/pairs.json): 10 support, 10 do not; the 10 are quotes that stand on the page and use the right words but say something else (a customer instead of the company, a denial, a plan, something old, a bare name, a different number, and so on).
- **The scoring and dry run** (lib/eval/pf88.ts, scripts/pf88-meaning.ts, `npm run pf88`).

## Pass bars

| # | Bar | Result |
| - | - | - |
| 1 | Switch off by default; same calls as before; no judge in the server's deps | Met (tests: ten values for the switch; service makes `research`, `brief` only) |
| 2 | The judge can only remove; a bad answer is a failed judge | Met (yes-for-all leaves the research equal; exact removals; unknown, missing, repeated and wrongly typed ids refused) |
| 3 | 20 pairs, 10 and 10, each with a reason | Met (the reason sentences equal what the code makes from the kind; only example domains) |
| 4 | Pass bar as a function with its own tests | Met (`scorePairs`: one wrong yes fails even at 19 right; two wrong no allowed; unanswered never counted right) |
| 5 | Dry run prints pairs, calls, tokens, model, price with source, cost, cap; no call, no key | Met (a test runs it with a throwing `fetch` and an empty environment) |
| 6 | Estimated cost under US$0.01 | Met: US$0.0011 (worst case US$0.0064, cap US$0.05) |
| 7 | verify green; browser green | See "Checks" |
| 8 | Written down | Met: DECISIONS, MORNING, RESEARCH, WORDING, WORDS-TO-APPROVE, this report |

## What I could not do, and what is open

- **Not run on a real model when this report was written.** It was run on 16 December 2026: see the last section.
- **The instruction text is a DRAFT**; it must be approved before the setting is ever turned on.
- A schema-breaking answer is reported by the SDK as a failure (not a "bad answer"); both leave the research as it is.
- The judge sees no page, only the sentence and the quote, so it cannot rule on a quote that needs its page to be understood; it is told to say "false" when unsure, which can cost a true reason (at most 2 of 20 allowed).
- One test expectation changed on purpose: the list of AI steps gained `meaning` (DECISIONS).

## Checks

`npm run verify` on 16 December: tsc OK, lint 0 errors 0 warnings, 134 files and 3,154 tests passed (35 are PF-88's), build OK. The full browser run (PF-87's, 438 passed, 23 skipped, 0 failed) was started with the check's code already in the tree and the switch off; it changes nothing a visitor sees. Two earlier verify attempts showed 3 test timeouts of 5 seconds while the machine's load average was about 29 (other projects' browser runs); the same tests passed alone and on the third attempt.

## Result of the real run (added 16 December 2026, PF-95)

The owner ran `PF88_GO=yes npm run pf88` on 16 December 2026: Claude Haiku 5.5 through OpenRouter, US$0.001075 of the US$0.05 cap (the estimate was US$0.0011).

| Bar | Needed | Got | |
| - | - | - | - |
| 1. Right answers | at least 18 of 20 | 19 of 20 | PASS |
| 2. Non-supporting pair judged "supports" | none | 0 of 10 | PASS |
| 3. True pair rejected | at most 2 | 1 (S10) | PASS |

**S10, in one line:** the sentence says "about two days" and the quote says "most customers receive them within two working days"; the model judged "most" and "within" to say less than the sentence, as its rules 6 and 8 tell it to.

**How far to trust this:** 20 pairs, written by hand by the builder (who also wrote the instruction text), one run, short invented quotes rather than real pages. It shows the check is worth trying on real research; it does not show a rate. The switch is still off; the owner sets it (docs/MORNING.md). Answers and reasons: private/pf88/result.json (not in git).
