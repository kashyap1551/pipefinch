# Launch checklist: the public demo

The public copy of Pipefinch is a **demo**: invented people and companies, no live search, no email lookup, no call to an AI. It gets that way by having no settings at all.

## Settings on the public host

**Set: nothing.** Add no environment variable. With none, every switch is off and owner mode cannot be unlocked (tests/demoDefault.test.ts checks this).

**Never set on the public host:**

| Name | Why not |
| - | - |
| `PDL_API_KEY`, `HUNTER_API_KEY`, `APOLLO_API_KEY`, `GROQ_API_KEY` | Keys. The demo calls none of these services. |
| `PIPEFINCH_ACCESS_CODE` | Without it nobody can unlock owner mode. |
| `DATA_ENABLED`, `AI_ENABLED`, `OWN_KEYS_ENABLED` | They switch live features on. |

Do not upload your local settings file to the host, and do not paste its lines into the host's settings. Live features are for your own computer only (README.md, docs/DECISIONS.md, 2026-12-03).

The daily-cap settings and `GROQ_MODEL` have no effect while the switches are off.

## Settings for code holders (NOT switched on: waiting for the owner's answer in docs/LIVE-FOR-CODE-PLAN.md, section 3.3)

On 2026-12-07 the owner decided that people with his access code may try real leads on the public site (docs/DECISIONS.md). **Until the shared counter is built and merged, everything above stays true: set nothing.** When it is built, the owner sets these names on Vercel (never the values in a file, a chat or a commit), with the reviewer:

| Name | Value |
| - | - |
| `PIPEFINCH_ACCESS_CODE` | A new code from `openssl rand -base64 32`, at least 24 characters, given only to people the owner chooses |
| `DATA_ENABLED`, `AI_ENABLED` | exactly `true` |
| `OWN_KEYS_ENABLED` | **stays unset (off)** |
| `PDL_API_KEY`, `HUNTER_API_KEY`, `GROQ_API_KEY` | Free-plan keys only. Money rule: free plans and prepaid credits only; nothing may be able to charge the owner's card |
| `PDL_DAILY_RECORD_CAP`, `HUNTER_DAILY_LOOKUP_CAP`, `AI_DAILY_CALL_CAP` | Optional; defaults 20, 5, 20 |
| `DRAFT_PROVIDER`, `DRAFT_MODEL`, `OPENROUTER_API_KEY` | Only if live check 4 passes: a prepaid key with its own spending limit |
| The shared store's own settings | Named by the store the owner creates (docs/LIVE-FOR-CODE-PLAN.md, section 3.2); not chosen yet |

First check after setting them: one real search of 10 records on the owner's own business, then "Real leads left this month" on the page.

**To undo it:** (1) remove every name in the table from Vercel's settings and redeploy: with none set, every switch is off and the site is the demo again (tests/demoDefault.test.ts checks this); (2) **replace every key that was ever set there** (a key that was on the host may have been in a log or a screenshot): make a new key at each provider, delete the old one, and put the new one only in `.env.local`; (3) make a new access code and tell nobody; (4) if a store was created, delete it.

## Your to-dos before you share the link

- [ ] Rotate the access code: make a new one and replace the old one in your local settings file. `openssl rand -base64 32` makes a suitable one. *(Still open: on 2026-12-05 the owner decided, in chat, to leave it for now.)*
- [x] Renew the GitHub token before **15 December 2026**: done on 2026-12-05, about 01:38 to 01:43 Berlin time. The owner regenerated the classic token on GitHub with 90 days, the old saved one was removed from the Mac's keychain, and `git push --dry-run` then connected without a question. It now expires in early March 2027, about 90 days from 2026-12-05.
- [x] Approve the sentences in docs/WORDING.md: done on 2026-12-04, the PF-9 sentence too.
- [x] Approve two sentences of PF-10, one reason for rejecting a draft and one line under the webhook address: done on 2026-12-05.
- [x] Approve README.md and the words PF-10 added in step 2 of "What happens" in docs/CRM-WEBHOOK.md: done on 2026-12-05.
- No box to tick: the section "Try it with n8n on your own computer" in docs/CRM-WEBHOOK.md is **not** approved by the owner. It was to be approved during the n8n try, which the owner dropped (PF-31). The reviewer read it on 2026-12-05; it has not been tried against a running n8n.
- [x] The contact address on the privacy page (/privacy): done on 2026-12-04 (PF-9).
- [x] Everything up to PF-14 is merged into the branch the host publishes (pull requests #7 to #13).
- [x] Look at the automatic check results on GitHub: the reviewer saw all checks green on pull requests #11 and #12 (2026-12-04 and 2026-12-05).
- [x] Try "Send to my CRM" once for real, with invented demo leads only. Planned with n8n; on 2026-12-05 the owner chose a quicker test without it, since Pipefinch posts to any webhook address. *(reviewer, 2026-12-05, about 14:35 Berlin time, in the owner's Chrome, https://pipefinch.vercel.app, with a free test address from webhook.site: the first try failed on the browser's preflight request, as it should; with "Add CORS headers" switched on there, "Sent to webhook.site. Leads: 1.", and one `POST` arrived with no email address, key or access code; the address was then removed. Passed. docs/CRM-WEBHOOK.md, "Tried on 2026-12-05".)*
- [x] Run the four-email test again (rules 14 and 16, PF-13): done on 2026-12-05, 3 of 4 accepted, request hash `7b874ff92b`.

## What to check on the live address

Do this once on a computer and once on a phone.

The reviewer went through it on **2026-12-04 on a computer, dark theme**, on the version before PF-9, and checked more on **2026-12-05, about 00:15 Berlin time, on a computer** (main 4121d79, the version before PF-13 was deployed; PF-13 changes nothing the demo shows). A tick below means the person named in its note saw it there, and only there. The owner checked on a real phone on **2026-12-05** (the line "On a real phone, once" says what was seen, and what is not recorded there).

- [x] The first page shows the promise, a small table of invented leads and "Try the demo". The button opens "Find leads" with the United States example filled in. *(reviewer, 2026-12-04: OK)*
- [x] "Confirm profile and find leads": a table of ranked leads appears. The names are invented. The sidebar shows "Demo data". *(reviewer, 2026-12-04: OK, 8 invented leads)*
- [x] Type your own description and ask for a suggestion: the page says that AI is switched off. No error page. *(reviewer, 2026-12-04: OK, "AI is switched off. Try one of the examples.")*
- [x] Open "Owner mode" on "Find leads", type any code, confirm a profile again: still invented leads. *(reviewer, 2026-12-05: OK, a made-up code; "Demo data" in the sidebar, "Demo leads (invented)" above the table)*
- [x] Open a lead: a panel shows why it fits. "Find email" says the result is invented. *(reviewer, 2026-12-04: OK, "Invented demo result. No lookup was made.")*
- [x] After the prepared drafts are live: with an example's own description, "Draft first email" for a lead that has a prepared draft (United States, Alex Sample, English) shows it under the prepared draft's label. *(Seen with the label of that time; PF-20 changed it afterwards, see the line after the next. reviewer, 2026-12-05, about 05:02 Berlin time, in the owner's Chrome, https://pipefinch.vercel.app, after pull request #16 was merged: "Try the demo", the United States example, "Confirm profile and find leads", 8 of 8 demo leads, Alex Sample. The line by "Draft first email" shows the approved new words ("A draft prepared in advance for an invented lead is shown without sending anything. Otherwise …"). "Draft first email" (English) shows "Email draft for Alex Sample" under that label, the subject "Route-planning software for Sample Freight Inc.", the body, "Facts from the record used in this draft", the "never sends emails" note, "Copy" and "Saved in this browser."; the browser's network log showed no request to /api for it. Passed.)*
- [x] For a lead without a prepared draft (United States, Casey Demo, English), "Draft first email" shows the template and says "AI is switched off." *(Was part of the line above. reviewer, 2026-12-05, about 05:45 Berlin time, in the owner's Chrome, https://pipefinch.vercel.app: the United States example, "Confirm profile and find leads", Casey Demo, "Draft first email" (English) shows "Email draft for Casey Demo" with "Template made by code from the record's fields. No AI was used. AI is switched off.", the subject "A question for Test Cartage Co.", the template body with its bracketed line to fill in, "Facts from the record used in this draft", the "never sends emails" note, "Copy" and "Saved in this browser."; the network log showed one request to /api/draft (200), as the line by the button says for a draft not prepared in advance. Passed.)*
- [x] After PF-20 is live: the prepared draft (United States, Alex Sample, English) shows under "Prepared in advance by AI for this invented lead, checked by code, and read by an AI reviewer before publishing. No AI was used just now. The checks can miss things: read it before you use it." *(reviewer, 2026-12-05, about 07:00 Berlin time, in the owner's Chrome, https://pipefinch.vercel.app, after pull request #17 was merged: "Try the demo", the United States example, "Confirm profile and find leads", Alex Sample, "Draft first email" (English) shows "Email draft for Alex Sample" under that label, then the subject "Route-planning software for Sample Freight Inc." Passed.)*
- [x] Tick two leads, "Export CSV", and open the file. *(reviewer, 2026-12-05 about 00:35 Berlin time, on the live demo (main 4121d79), in the owner's Chrome: two invented leads ticked (Alex Sample, Taylor Example), HubSpot format, "Export CSV": the download started; the file was 1,323 bytes, a header row and two rows. Its content was read from the page's own file data, not opened from the Downloads folder. The Pipedrive format was not tried. The city was in small letters then ("columbus"); PF-15 changes that in the file.)*
- [x] Open each page from the sidebar (on a phone: the menu button): Find leads, Leads, Saved lists, Import CSV, Settings, Privacy. None shows an error. *(reviewer, 2026-12-04: OK on a computer. Owner, on a real phone from the menu, 2026-12-05: OK)*
- [x] "Saved lists" shows what you just did. "Delete everything" in Settings empties it. *(reviewer, 2026-12-04: OK, the list and the draft showed, then were gone)*
- [x] Light and dark both read well. *(reviewer, on a computer: dark on 2026-12-04; Light on 2026-12-05, the leads page reads well. Owner, on a real phone, 2026-12-05: dark, seen in the owner's screenshots, and light both read well.)*
- [x] The address starts with `https://`. *(reviewer, 2026-12-04: OK)*
- [x] On a real phone, once: the list above. *(owner, 2026-12-05, about 01:25 to 01:29 Berlin time, on the live demo (main as deployed after PR #13). The first page showed the promise and "Try the demo", with no sideways scrolling. "Try the demo", then "Confirm profile and find leads": the invented leads as compact rows (name and fit, job title and company, country), the first lead near the top, "8 of 8 leads". A lead's panel (Alex Sample): "Person", "Company", "Why this fit" with each reason and its field, and "LinkedIn: invented, no link". Dark (seen in the owner's screenshots) and light both read well. Every page from the menu (Find leads, Leads, Saved lists, Import CSV, Settings, Privacy) opened without an error. On "Privacy" the contact address was a mail link (not tapped). **Not recorded on the phone:** asking for a profile suggestion from your own description, "Owner mode", "Find email", "Draft first email", "Export CSV", "Delete everything" and the `https://` address.)*

After PF-9 is live, also look at:

- [x] On a phone, "Leads": the first lead shows without scrolling, and each lead is a compact row. *(owner, on a real phone, 2026-12-05, about 01:25 to 01:29 Berlin time: OK, compact rows, the first lead near the top)*
- [x] A demo lead's panel says "LinkedIn: invented, no link". *(reviewer, 2026-12-05: OK, no LinkedIn link on the page. Owner, on a real phone, 2026-12-05: OK)*
- [x] "Privacy" shows the contact address as a mail link (`mailto:`, to the owner's work address). *(reviewer, 2026-12-05: OK. Not pressed by the reviewer. Owner, on a real phone, 2026-12-05: a mail link, not tapped.)*

## If something on the live address is not as above

Take the link back (or unpublish in the host's settings) and first check that no environment variable is set there. If a key was ever set on the public host, replace that key with the provider.
