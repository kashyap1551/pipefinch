# PF-16 report: README and CRM words approved, phone check and token renewal recorded

2026-12-05. Branch `pf-16-launch-todos`, made from `main` at adeee65 (the merge of PR #14, pf-15-polish). Not merged. Documents only: no code, instruction text or hash changed. No AI or provider call.

## Results

- `npm run verify`: green (type check, lint with 0 errors, 1578 tests in 60 files, build).
- `npm run e2e`: not run. The tests that read the changed documents are part of `verify`; no browser test reads one.

## Recorded

- **Approved:** README.md (no word changed) and the words in brackets in step 2 of "What happens" in docs/CRM-WEBHOOK.md. The README's DRAFT row is gone from docs/WORDING.md; one line says it is approved.
- **Real phone:** ticked in docs/LAUNCH-CHECKLIST.md, with what was seen, including the compact-rows line.
- **GitHub token:** ticked. About 90 days from 2026-12-05.
- **Access code:** left open, with the owner's decision to leave it for now.
- Also updated: docs/DECISIONS.md (one line for the approvals, one for the access code and the to-dos done), docs/HANDOFF.md, docs/CASE-STUDY.md ("What is not done yet").

## To check

The line "On a real phone, once: the list above" is ticked, but the phone check as reported does not cover the whole list. The line itself says what is not recorded on the phone: asking for a profile suggestion from your own description, "Owner mode", "Find email", "Draft first email", "Export CSV", "Delete everything" and the `https://` address. The reviewer saw each of these on a computer. If the tick should wait for them, untick that one line.

## Launch to-dos still open (launch target: 10 December 2026)

1. Rotate the access code (left for now, the owner's decision).
2. Try "Send to my CRM" with n8n on your own computer, with invented demo leads only.
3. While doing that: read and approve the section "Try it with n8n on your own computer" in docs/CRM-WEBHOOK.md (still DRAFT).

Outside the checklist, still waiting for the owner (docs/HANDOFF.md): merge this branch; read docs/CASE-STUDY.md (still DRAFT) and add the part about the problem; the rules and word table in docs/RANKING.md; check the example env file for `AI_DAILY_CALL_CAP`; the length of a local access code; HubSpot's list of Industry options; the points for the first approved live call.
