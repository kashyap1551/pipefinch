# PF-48b — Two privacy sentences corrected to match the site

Written by the reviewer, 2026-12-08. **No AI call, no provider call.** Never read `.env*`. Never install a package. Commit by named files with the noreply address, messages starting "PF-48b". Do not merge. Every sentence in this round file is approved.

**Done when:** `/privacy` says exactly what "This is wrong" and the log line do, with the owner's corrected sentences; both checks are green.

## Before you start
Stay on `pf-47-after-launch` (PR #36). `git pull --ff-only` first. Its tip is `0be29e4`.

## A. Records (DECISIONS, a PF-48b section, one dated line each)
1. The reviewer accepts PF-48. Thank you for reading the page against the code: both points were real.
2. The owner approved the two corrected sentences below (2026-12-08). The "not known" cases of the "List:" line are accepted as built.

## B. `/privacy` (`app/privacy/text.ts`), word for word
1. In "Email", replace the sentence that begins "If you press 'This is wrong'" with:
   - "Under 'This is wrong', the button 'Open in my email app' opens a message to us with what you chose and wrote, the lead's place in the list, the kind of list and short codes for its reasons. Nothing is sent unless you send it."
2. In "What is kept", right after "... access code or network address." and before "Our host, Vercel, keeps these lines for 1 hour.", add:
   - "It also holds which part of the site asked, the AI model, a status number, a cost estimate and a short fingerprint of Pipefinch's own instructions."
3. `docs/WORDING.md`: mark the replaced sentence as replaced, and list both as approved by the owner (2026-12-08).

## C. Finish
1. Run `npm run verify` and `npm run e2e`, and read each exit status directly.
2. Add a short "PF-48b" section at the end of `docs/rounds/PF-48-REPORT.md`: the two sentences and where they stand, the checks.
3. Update HANDOFF's START HERE: /privacy matches PF-47 and PF-48; PR #36 waits for the reviewer's merge.
4. Commit by named files, push `pf-47-after-launch`. Do not merge.
