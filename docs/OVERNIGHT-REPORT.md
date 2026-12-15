# Overnight report, 15 December 2026

For Chinmay. Four rounds, in order. Everything is pushed; nothing is merged. No `.env` file was read, no paid AI call was made, the access code was never typed, no branch was deleted, no force-push.

The Mac went to sleep at about 03:15 and stopped PF-79 mid-way. When it woke I found everything done so far committed and pushed (nothing half-written), finished PF-79 from there, then did PF-80 and PF-81.

## The four rounds

| Round | Done? | Branch and last commit | What you must decide |
| - | - | - | - |
| PF-78 Case study | **Done** | `pf-78-case-study`, `fb455f0` | Read `private/CASE-STUDY-SITE.md` and approve it, or say what to change |
| PF-79 Every page checked | **Done** | `pf-79-quality`, `8f37e3f` | The 53 DRAFT sentences; the crash page; two overnight choices |
| PF-80 How it works, drawn | **Done** | `pf-80-diagram`, `1c9ec83` | Look at the diagram on GitHub; its words are DRAFT |
| PF-81 Tests where it can break | **Done** | `pf-81-tests`, the head of this report's commit | One open question about saved lists |

The branches are stacked: **`pf-81-tests` holds all of PF-79, PF-80 and PF-81, and PF-78's notes** (cherry-picked). One pull request from `pf-81-tests` is enough; `pf-78-case-study` is then redundant (I did not delete it).

## 1. PF-78: live check and case study

- Pull request #54 was merged at 01:25. `npm run smoke:live` at about 02:10: **SHIP, 104 of 104.** It does not press "Research this company", so the live site's research button has not been checked by it.
- `private/CASE-STUDY-SITE.md`: 572 words, git-ignored, waiting for your approval. It says plainly that the pass bar "you rate five briefs" was not met (only an AI model rated them, and only three of five companies could be read), and that the default route to the research model (OpenRouter) has not had a real research call. Older stories were dropped to fit 600 words.
- Report: docs/rounds/PF-78-report.md.

## 2. PF-79: every page checked (docs/rounds/PF-79-report.md)

- **Accessibility scan (axe): no finding at all** in 172 scans: 43 screens and states, light and dark, computer and phone. That includes the states behind clicks (empty, filled, refused, asked, storage blocked, a crash). Nothing needed fixing.
- **Every error and empty sentence now says what to do next**; a test holds it (tests/nextStep.test.ts).
- **A page for a crash** (before: Next's own English line). "Something went wrong. Press "Try again"…"
- The browser tests found one real fault my new sentences caused: the longer "could not be saved" sentence fell out of view in a lead's panel. Fixed.
- **Dropped:** a custom tab title for the crash page. It did not take effect in the browser, so the tab keeps the broken page's name.

**Decide:**
1. ~~Read the 53 DRAFT sentences.~~ Update, 15 December (PF-82): the reviewer approved these 53 and the PF-80 diagram words at the owner's request. That is the reviewer's approval, an AI model's, not the owner's; docs/WORDS-TO-APPROVE.md says so.
2. Confirm the overnight choices (docs/DECISIONS.md, marked "for Chinmay to confirm"): a second sentence added to old messages rather than new messages; the rejected draft's next step is added by the panel; the crash page; two sentences that said "check the key in your settings" (there is no such setting) now say something else.

## 3. PF-80: how it works, drawn (docs/rounds/PF-80-report.md)

- The README has a diagram under "How it works": profile → check → ranking → pick a lead, then two branches: research (read pages, AI reasons, check, AI brief, check, fit score) and the email (AI draft, check, or a template). Yellow is AI, green is the code check.
- **The email draft does not use the research.** The diagram shows them apart. If you meant them to be joined, that is a product change, not a drawing.
- I drew it once in a headless browser to see that it is valid and readable. **I could not see how GitHub draws it.** Please look at the README on GitHub once.

**Decide:** the 16 boxes, the model names in them (Groq, Claude Sonnet, Claude Haiku), and the sentence above the diagram are DRAFT (docs/WORDS-TO-APPROVE.md).

## 4. PF-81: tests where it can break (docs/rounds/PF-81-report.md)

- Ten code paths with no test at all, picked from the history of fixes and PF-61's silent-failure hunt: the daily cap on our AI key (it spends your money), the status of every error, reading a request, who is asking, the screens' way of asking the server, key shape, the monthly reserve, saved lists that cannot be read, and the research route's crash line.
- 78 new tests. **No fault found and no app code changed.** I checked the cap tests really fail when the rule is broken.

**Decide:** PF-61 listed one weakness and left it: if the saved lists in a browser cannot be read, they look empty and the next save writes over them. A fix (keep a copy first) adds a stored item, a sentence and a change to the privacy page. It is marked as a todo test. Build it, or leave it?

## Checks

- `npm run verify` on the last branch: tsc OK, lint 0 errors and 0 warnings, 122 files, 2,925 tests passed, 1 todo, build OK.
- Browser tests: the full suite on the head of `pf-81-tests` finished with **400 passed, 23 skipped, 0 failed** (32.7 minutes). Earlier, on the PF-79 branch, the full suite gave 399 passed, 23 skipped and 1 failed (the fault above, since fixed; the panel tests pass again).

## Left as it was

- `screenshots/pf-64/` (pictures and `verdict.txt`) were rewritten by the live check and are not committed; they were already changed before tonight. `docs/n8n/pipefinch-send-to-crm-n8n.gif` is still not committed (your decision, since PF-63).
- The research words you have not read yourself (approved by the reviewer, an AI model, for you).
- Still open from before: change the access code before giving it to anyone; check the People Data Labs credits.
