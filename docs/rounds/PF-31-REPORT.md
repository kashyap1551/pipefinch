# PF-31 report: "Send to my CRM" tried for real, without n8n

2026-12-05. Branch `pf-31-webhook-test`, made from `main` at c8978ab (merge of pull request #21). Not merged. Docs only. No AI or provider call.

## Result

`npm run verify`: green (type check, lint 0 errors and 0 warnings, 1791 tests passed, none skipped, in 66 files, build). No code and no test changed. The browser tests were not run: the round did not ask, and no page of the app changed.

## What was done

- **The merge.** c8978ab2900749beecee4e721007a7bba34889e3, in docs/DECISIONS.md and docs/HANDOFF.md.
- **docs/CRM-WEBHOOK.md.** A new section "Tried on 2026-12-05"; one new sentence on CORS under "What happens"; the n8n section is now marked approved by the owner, 2026-12-05, as general steps not tried against a running n8n.
- **The case study.** Two new sentences in "How it was built", where the tests are told. "What is left" now names only the access code.
- **docs/LAUNCH-CHECKLIST.md** (not named by the round, but the case study and docs/HANDOFF.md point to it): the n8n try and the approval of its section are ticked, each with what really happened.
- **docs/HANDOFF.md:** the n8n step is closed; the access code stays.

## New sentences, all DRAFT (docs/WORDING.md)

docs/CRM-WEBHOOK.md, under "What happens":

> The receiving tool must accept requests from a web page (browsers call this CORS); many tools need a setting for this, and without it sending fails with "Sending to … failed" (see "If sending fails" below).

The round's words were "with the message above"; at that place in the document the message comes further down, so the sentence names it.

docs/CRM-WEBHOOK.md, "Tried on 2026-12-05":

> One real send from the live site, https://pipefinch.vercel.app, by the reviewer at about 14:35 Berlin time in the owner's Chrome.
> 1. A free test address from webhook.site (no account) was saved in Settings, and one invented demo lead (Alex Sample, Sample Freight Inc.) was ticked.
> 2. The first try failed, as it should: before sending, the browser asks the receiving address whether it accepts requests from another page (a "preflight" request, `OPTIONS`). webhook.site did not say yes by default, so the browser never sent the lead, and Pipefinch showed "Sending to webhook.site failed. …"
> 3. After "Add CORS headers" was switched on for that test address, the second try showed "Sent to webhook.site. Leads: 1."
> 4. One `POST` of 984 bytes arrived from `https://pipefinch.vercel.app`. Its JSON matched "What is sent": `source` "pipefinch" and one lead with `fullName`, `firstName`, `lastName`, `jobTitle`, `company`, `companyDomain`, `companyCountry`, `linkedinUrl`, five lines of `reasons`, `draftSubject` and `draftBody`. No email address, key or access code.
> 5. The address was then removed in Settings. Passed.
>
> No CRM and no n8n has been tried.

docs/CASE-STUDY.md, "How it was built":

> "Send to my CRM" was also tried for real on 5 December: from the live site, the reviewer sent one invented demo lead to a free test address at webhook.site, not to a CRM, and it arrived with no email address, key or access code. The first try had failed, because the browser first asks the receiving address whether it accepts requests from another page, and that was not yet switched on there: a real limit of sending from the browser, not a bug.

docs/CASE-STUDY.md, "What is left", shortened:

> Before the launch on 10 December, open on the launch checklist: a new access code for owner mode.

## Checked, and not checked

- Checked by the builder: a request with `Content-Type: application/json` to another address is preceded by `OPTIONS`, and the real request follows the server's approval (https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS; the page was read in part). lib/crm/webhook.ts sends that header, and its list of fields holds no email address, key or access code.
- Not checked by the builder: the test itself, webhook.site's setting, and that all 6 checks of pull request #21 passed. All are the reviewer's.

## Noticed

The n8n section is marked approved because the round file says so: the owner chose the other test. If the owner has not read those steps and wants to before calling them approved, the mark should go back to DRAFT.

## Left for the owner

- Read the new sentences above.
- Before 10 December: a new access code.
- Merge `pf-31-webhook-test` once its checks are green (the reviewer, on your go).

## Fix before the merge (same day)

This replaces what is said above about the n8n section and about DRAFT.

- The n8n steps are **not** approved by the owner. Their status line now reads: "General steps, read by the reviewer on 2026-12-05; not read by the owner and not tried against a running n8n." docs/WORDING.md lists the section as DRAFT; its line in docs/LAUNCH-CHECKLIST.md is no longer ticked and stays as a note without a box.
- The other new sentences above are approved by the reviewer as written, and docs/WORDING.md says so.
- Left for the owner: a new access code before 10 December, and the merge.
- `npm run verify` green after the fix.
