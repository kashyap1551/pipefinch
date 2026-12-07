# PF-45 report — Unread drafts out of the public case study

Branch `pf-45-case-study`, made from `main` at `b7ab7b9`. Pushed, not merged. No AI call, no provider call, no page change, no `.env*` file read.

## Your one step
Open `private/CASE-STUDY-DRAFT.md` on your computer, read it, and approve or correct it in chat. The list at its top says what only you can confirm, including one question about search credits. Its pictures will not show there: their links are written for `docs/`.

## Check before merging: the public file is now partly out of date
It holds the approved text again, and some of that is no longer true:

- "How the AI is used": it says the public site calls no AI and no lead database. With the settings on Vercel, access-code holders reach both.
- "What it does" and "What is left": they say live features run only on your computer, or that no live search or email lookup is on record. The first real check has happened.
- "How the AI is used": the fingerprint of the email instructions is the old one.
- "The demo's prepared drafts": it says the demo shows 33. It now shows 29 newer ones.

I did not rewrite these, since new sentences would not be approved. Approving the draft before 10 December fixes all of them.

## Removed from the public file (headings)
- The draft note at the top
- "The email story, live checks 1 to 4"
- "Real leads for code holders, and why no extra service was needed", with "The money rule"
- "What I would do next, with a budget"
- Three lines of "Decisions that changed" and three of "Honest mistakes"

PF-40 had changed more than its note named (three lines each, not two, and sentences in the opening paragraph, "What it does", "How it was built", "How the AI is used" and "What is left"). Those are back to the approved wording too. The file is now exactly as it was after PF-34.

**Older copies stay public:** the unread text is still in git history and on the pushed branches from `pf-40-launch` to `pf-44-close-day`, and on `main` until this branch is merged.

## What the private draft holds (headings)
- All the PF-40 parts above
- New: "The first real search"
- New: "The demo emails, read twice"
- "Decisions that changed": one more line. "Honest mistakes": two more
- Sentences that PF-41 to PF-44 had made untrue, brought up to date (some were approved before in their old form)

## Also changed
- `/private/` is in `.gitignore`; CLAUDE.md has the new rule (number 11); a test in `tests/claudeGuards.test.ts` holds the ignore line (it failed before the line was added).
- HANDOFF points at the private draft; DECISIONS has a PF-45 section.
- No link or test pointed at a removed part, apart from two mentions in HANDOFF, now fixed.

## For the reviewer
- Two public parts of the case study were approved by the reviewer, not by the owner: "Real companies for visitors, tested and dropped" and the paragraph on "Send to my CRM". They stayed.
- The same rule may apply elsewhere. README.md was rewritten in PF-40 and called a draft in that report; I found no later approval. The n8n steps in docs/CRM-WEBHOOK.md are marked as not read by the owner. I changed neither.

## Checks
- `npm run verify`: exit 0. tsc OK; lint 0 errors, 2 warnings; 81 test files, 2242 passed; build OK.
- `npm run e2e`: exit 0, 139 passed, 9 skipped.
