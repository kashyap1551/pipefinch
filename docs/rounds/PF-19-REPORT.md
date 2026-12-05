# PF-19 report: merge and live check recorded, greeting words approved, eval switches guarded, shorter case study

2026-12-05. Branch `pf-19-launch-polish`, made from `main` at b49adf8. Not merged. No AI or provider call. Instruction texts and hashes unchanged; no app code changed.

## Results

- `npm run verify`: green (type check, lint 0 errors and 0 warnings, 1751 tests passed and 1 skipped in 64 files, build). The skipped one and its file are the leftover below.
- `npm run e2e`: not run. A search of the tests for the changed documents' names found no browser test.
- The two new guard tests were seen to fail before the rules were added, then to pass.

## A. Records

- Merge of pull request #16: **b49adf8** (git log: 2026-12-05 04:55:23 +0100).
- The live check of about 05:02 is in docs/DECISIONS.md and docs/LAUNCH-CHECKLIST.md, as the round file reports it. I did not repeat it.
- **One difference from the round file:** the open checklist line also asked for the template on a lead without a prepared draft (United States, Casey Demo). The record of your check does not hold that. I split the line: the Alex Sample part is ticked, the Casey Demo part stays open. If you saw it, say so and it gets its tick.

## B. Words

"It does not start with a greeting." is APPROVED in docs/WORDING.md, with a dated line in docs/DECISIONS.md.

## C. Eval switches

The project's scripts read three real-run switches: `DEMO_DRAFTS_GO`, `EMAIL_EVAL_GO`, `ICP_EVAL_GO`. The last two are now denied in .claude/settings.json in the same form as the first. A second test fails if a script ever reads another switch ending in `_GO` without such a rule. Saved answers (`--dry`) stay possible. None was set or run, and the rules were not tried live.

## D. Case study (still DRAFT)

- From 3,492 to 2,000 words (`wc`, tables and source brackets included); 70 lines added, 127 removed. Read word for word it is nearer six or seven minutes than five (my estimate), so I did not write a reading time into it.
- Every changed sentence, old and new: docs/PF-19-CHANGED-SENTENCES.md. README.md is unchanged, and its link to "The email drafts, measured" keeps its heading.
- Cut: the separate sections on data providers, strict mode, model choice and tuning; the run-by-run reading of the email drafts; interface detail. What backs the numbers stays in the round files.
- New: "How the AI is used", "Honest mistakes", the demo-drafts numbers, "What is left" before and after 10 December.
- Three counts are mine, worked out from the 48-row table in docs/rounds/PF-18-REPORT.md: 13 of the 17 "designed for" rejections are shown now; 9 of the 28 drafts accepted at the time are left out; 7 drafts that pass the new checks are left out by the read.
- **Waiting for the owner in it:** the words on why this problem (the records hold none), and the reason "a ranking can be checked against its written rule", marked there as read from the design.
- **To weigh:** the case study now says that the reviewer who read the demo drafts is Claude in chat. The approved label in the demo says only "reviewed before publishing", so a visitor may think a person read them. No label was changed.

## E. Open lines of docs/LAUNCH-CHECKLIST.md

"Blocks" is my judgement. The first three stand under the checklist's heading "Your to-dos before you share the link", so the owner decides.

| Open line | Who | Blocks 10 December? |
| - | - | - |
| Rotate the access code | owner | No: the public host has no access code set. The owner chose on 2026-12-05 to leave it for now |
| Read and approve "Try it with n8n on your own computer" in docs/CRM-WEBHOOK.md | owner | No: a how-to for the owner's computer, marked DRAFT |
| Try "Send to my CRM" once with n8n on your own computer | owner | No for the demo to run. The button is on the public demo and no try against a real receiver is recorded, so do it first if the launch text mentions it |
| On the live address: a lead without a prepared draft (Casey Demo) shows the template and "AI is switched off." | reviewer | No: about a minute's check |

## Not done

- **tests/pf18Temp.test.ts is still there.** Deleting needs `rm`, which is not on the allow list, and the round file limits Bash to that list. It was never committed. The owner can delete it on the Mac.

## Left for the owner

- Read the case study, add the problem part, approve or change it.
- Delete tests/pf18Temp.test.ts.
- The three open checklist lines marked "owner" above.
