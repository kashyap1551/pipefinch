# PF-37 report — the email rules in the right order, a closing check, and the settings tests brought up to date

Written for the reviewer (and the owner). No AI call, no provider call, no paid service in this round. `npm run eval:email -- --dry` was run (saved answers only, no call): 7 of 7 as expected.

Branch `pf-37-email-fix`, from `main` after PR #25 (PF-36). Pushed, not merged. `npm run verify`: exit 0 (tsc OK, lint 0 errors 0 warnings, 73 test files, 2019 passed, build OK). `npm run e2e`: exit 0 (127 passed, 5 skipped).

## What changed

**A. Records.** docs/DECISIONS.md has a new section "The email rules in the right order (PF-37)" with the dated lines: the owner approved rules 17 to 19 (01:04); live check 1 accepted 0 of 5, the cause was our wording, so one more run is allowed and it is the scored one; the owner approved the corrected wording (02:06). docs/quality/EMAIL-2-PLAN.md has the new section "Live check 1 (not scored)" with the five results and their reasons, and no draft text. I also added a DECISIONS line for each of C1, C3 and C4.

**B. The instruction text.** Rules 17 and 18 replaced and rule 20 added, word for word as the round file has them; rule 19 is unchanged. The file's title line now says APPROVED 2026-12-07, the owner. tests/draft.test.ts checks the four rules character for character. docs/WORDING.md row updated.

**C1. A closing phrase.** None of our checks looked for one. A draft is now refused unless "kind regards", "best regards", "mit freundlichen grüßen" or "mit freundlichen grüssen" starts its last line or the line before it (a name may stand under it: the template's "[Your name]", or the user's own). A comma after it is fine. These are the closings the template and the 33 kept prepared drafts use (`CLOSING_PHRASES`, lib/email/draftWords.ts). Either list serves either language. **A closing like "Best wishes", "Sincerely" or "Viele Grüße" would be refused.** Say if you want the list wider. New file tests/draftClosing.test.ts: coldchain-en with its closing left off is refused (only for that reason); "Kind regards", "Best regards" and "Mit freundlichen Grüßen" are kept, with or without a comma; the template and a signed draft pass; a question, "Thank you.", a bare name and "Best wishes" are refused.

**C2. The new check over the kept drafts and fixtures.** Of the 33 kept prepared drafts, two end with no closing phrase: Alex Sample's English one ("Thank you.", refused already for "reaching out") and **Max Muster's English one (nothing; nothing refused it before)**. So **17 of the 33 now fall back to the template, not 16**, and 16 are shown. In the demo that moves the German example's English count from 7 to 6. The saved answers in fixtures/groq: no change (the two good ones and coldchain-en are accepted, the four bad ones are refused as before).

**C3. Settings file.** The owner's edits to `.claude/settings.json` are committed. The five tests that pinned the older file are updated (below). **Break check done:** I took the four `sed -i` / `sed --in-place` deny rules out of a copy of the file (in the scratchpad) and ran the tests against it: "denies sed -i and sed --in-place in every spelling, and allows sed -n" and its twin turned red; against the real file they pass. To make that possible the test file reads `CLAUDE_SETTINGS_FILE` if it is set (default: the real file). A second test proves the same inside the suite, without a copy. **For you to read:** the allow list now has `cat *`, `head *` and `tail *`. What keeps them away from env files is the deny rules for env files (they are checked first), which are unchanged.

**C4. The delete question.** Now names the sign-off name (wording below). Done, not cut.

## The hashes

- Instruction file: **`1c80f15c5c`** (was `2a10a53789`)
- What is sent: **`1f2b67410c`** (was `674da7041d`)
- The eval's request hash, five drafts, `openai/gpt-oss-120b`: **`44e02048dc`** (live check 1 had `e5e5a2e609`). It is the first line of `npm run eval:email -- --dry` and of a real run.

## Changed assertions (none loosened to make code pass)

tests/claudeGuards.test.ts (the five that failed on the owner's file):
1. "asks before any push" → "allows a plain git push, and still denies every push that forces, deletes or adds a ref with +". It no longer says `git push*` is in `ask`; it says a plain push is allowed and seven force or delete spellings are denied.
2. "never names a push, a delete, …" → the push pattern left the list of forbidden words; a new line says the allow list names a push only as `git push` and `git push *`.
3. "has no allow rule wide enough …" → `git push` and `git push origin main` left its command list (they are allowed on purpose).
4. "keeps every ask rule" → the `ASK` list no longer holds `git push*` and `sed *`.
5. "asks for deletes, sed, amends and pushes" → renamed "asks for deletes and amends"; `sed -n 1p …`, `git push` and `git push -u origin main` left its list.
Added: "denies sed -i and sed --in-place in every spelling, and allows sed -n", and "would let sed -i through without its deny rules" (the break check).

Because of the new closing check:
- tests/draftCheck.test.ts: five test drafts now end with a closing phrase ("accepts the greeting", the German helper `greeted`, the "never says Sie" draft, the 120-word draft, the subject-limit draft); what each asserts is unchanged. The 120-word draft is still exactly 120 words.
- tests/helpers.ts: `beforePf36` also leaves out the new closing reason, so the tests about the run of 2026-12-05 judge those drafts as they did.
- tests/demoDraftsReview.test.ts: German example, English drafts shown: 7 → 6; "shows the 17 others … the template for the 16" → "16 others … 17"; part E's counting leaves the closing reason out of its 16 and has a new test for the two that lack one.

Because of the new instruction text and wording:
- tests/draft.test.ts: both pins; the rules test (17 to 19 → 17 to 20, new text); the title-line test (DRAFT → APPROVED).
- tests/emailEval.test.ts: the request hash.
- tests/board.test.ts: the delete question has the new words, and is listed as DRAFT in docs/WORDING.md, not APPROVED. The question before deleting a profile is unchanged and still approved.

## DRAFT wording (docs/WORDING.md; the owner has to approve)

- **The delete question:** "This deletes every saved profile, list, draft, outreach status, date and note, the log, the webhook address and your sign-off name from this browser. It cannot be undone." (replaces the approved sentence of PF-28, which stays in the file as a record)
- **The reason our checks give for a missing closing:** "It does not end with a closing phrase such as “Kind regards” or “Mit freundlichen Grüßen”."
- The list of closing phrases above (a rule, not a sentence).

## The owner's commands

1. `npm run eval:email -- --dry` (no call; the first line must show `44e02048dc`).
2. Then `AI_ENABLED=true EMAIL_EVAL_GO=yes npm run eval:email` (5 drafts, Groq's free plan). This is **live check 2, the scored one**; send the output to the reviewer.
3. `npm run demo:drafts` only after the reviewer has read live check 2's drafts.

## Things to know

- Rule 20 asks for a greeting first. If the model still misses it, that is a model fault; the plan's bars decide.
- The check for a closing runs on the model's answer, before the user's name is added. A model that signs with a name under the closing is let through by this check (rule 10 forbids it; no check looks for it).
- HANDOFF's "local settings file" note is replaced: the file is committed and its tests pin it.
