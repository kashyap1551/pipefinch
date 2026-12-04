# PF-10 — report

Date: 2026-12-04. No AI call and no provider call. The only outside reading was n8n's documentation.

## 0. Pull request #8 (branch `pf-9-launch-polish`)

- Fixed and pushed as db264b2. On a phone the "8 of 8 leads" count now stands beside the list's name, and the notice and the spacing above the table are tighter. No word changed; the test's limit is still 422.
- First lead row on the Mac, at 390 x 844:

| List | Before | After |
| - | - | - |
| Example list | 397.5px | 357.5px |
| Searched list, each of the five examples | 413.5px | 373.5px |
| Saved list | 413.5px | 373.5px |

- GitHub's Linux put the searched list 16px lower than the Mac (429.5px), so about 390px is expected there. **I have not seen the new result on GitHub**; look before merging.
- The browser test now prints these positions, so GitHub's log shows the room left. The two phone pictures in docs/rounds/pf-9/ were taken again.

## A. Email subjects

- Rule 15 added word for word; nothing else in the text changed.
- New check: a subject with letters and no capital letter is rejected ("Its subject has no capital letter.", DRAFT). "tablet till app for your bakery" is rejected; "Tablet till app for your bakery" and "LED-Beleuchtung für Ihre Lagerhalle" pass; a subject of digits or signs only is left to the other checks. Lower-case "ihre" in the text is not checked.
- Hashes: what is sent `d8012d1038`, the file `adef1d2615`, the four-draft request `d653919fb8`.

## B. "Send to my CRM" with n8n on your computer

- `http://localhost…` and `http://127.0.0.1…` are accepted only when Pipefinch itself runs on your computer. On the live site they stay refused, as does every other http address and any address with a user name or password.
- On your computer, one DRAFT line is added under the address field (send box and Settings).
- Steps: docs/CRM-WEBHOOK.md, "Try it with n8n on your own computer". **Not tried against a real n8n**; the browser tests use a stand-in.

Where n8n's docs differ from, or are silent on, what the round expected (addresses in docs/DECISIONS.md, "n8n: facts and sources"):

- A plain `npx n8n` **does send usage data to n8n's servers**. The start line in the steps switches this off with the settings n8n documents. The two leads go only to the n8n on your computer.
- n8n 3.0 and later is no longer installed this way: `npx n8n` gets the last 2.x version. It needs Node.js 20.19 to 24.
- The CORS option is "Allowed Origins (CORS)", under "Add Option"; unless set, it allows every address. The test address path is `webhook-test`; the test listens for 120 seconds.
- The docs do not say how the node answers the browser's question that comes before the request ("preflight"), or what n8n asks at its first start. Your try will show both.

## C. README

Rewritten (DRAFT), with three pictures in docs/img/ (the first page, the Leads table, a lead's panel). It claims only what the records hold, and says that no live search or email lookup through the app is on record. **The repository has no licence file; I added none.** Settings details left the README; the variable names stay in `.env.example`.

## D. Words

"LinkedIn: invented, no link" is marked APPROVED. DRAFT, for you (docs/WORDING.md):

- "Its subject has no capital letter."
- "On your own computer, an address starting with http://localhost works too."
- In docs/CRM-WEBHOOK.md: the words added in brackets to step 2, and the n8n section.
- README.md.

## E. Checks

| | Before the round | After |
| - | - | - |
| Unit tests | 1260 | 1285, all pass |
| Browser tests | 88: 84 pass, 4 skipped | 92: 87 pass, 5 skipped by design (the fifth: README pictures on the phone) |

`npm run verify` and `npm run e2e` green on the Mac.

Older tests changed:

| Test | Change | Why |
| - | - | - |
| tests/draftCheck.test.ts, "limits the subject, and wants both parts" | the too-long subject now starts with a capital; the expected result is the same | its all-lower-case input would now also be rejected by the new check |
| tests/draft.test.ts, the pinned instruction text | the two hashes are new | the round changed the text (rule 15) |
| e2e/polish.e2e.ts | prints the first row's position; a comment now says `--update-snapshots=all` | to see the room left on GitHub; the shorter flag did not retake the pictures. No expected value changed |

Also changed, beyond the round's words: one bullet of docs/CASE-STUDY.md (it still called the subject check a next step).

## For you

1. Merge pull request #8 when its checks are green, then the pull request for `pf-10-emails-crm-readme` (not merged by me).
2. Run the four-email test: `cd ~/Desktop/pipefinch && AI_ENABLED=true EMAIL_EVAL_GO=yes npm run eval:email`. Its first line should show request hash `d653919fb8` (model `openai/gpt-oss-120b`).
3. Try n8n with the steps in docs/CRM-WEBHOOK.md.
4. Approve or change the DRAFT wording above.
