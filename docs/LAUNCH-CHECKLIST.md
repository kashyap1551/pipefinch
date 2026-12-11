# Launch checklist: the public site

The public copy of Pipefinch has two states. **Demo** (today): invented people and companies, no live search, no email lookup, no call to an AI; it gets that way by having no settings at all. **With an access code** (after the owner's steps below): people who have the owner's access code can use live features, on free plans only. Everyone else still gets the demo. Nothing below is done by Claude Code: the owner sets the settings on Vercel, with the reviewer. Setting values are never written in a file, a chat or a commit; only the names are.

## The settings on the public host

**Demo: set nothing.** With none, every switch is off and the access code cannot be used (tests/demoDefault.test.ts checks this).

**With an access code**, the names to set on Vercel (Production):

| Name | What it is | Value |
| - | - | - |
| `PIPEFINCH_ACCESS_CODE` | The new access code, at least 24 characters. Given only to people the owner chooses | made with `openssl rand -base64 32` |
| `DATA_ENABLED` | Live search and email lookup on | exactly `true` |
| `AI_ENABLED` | AI (profile suggestion, email drafts) on | exactly `true` |
| `PDL_API_KEY` | People Data Labs, Free plan | the key; **a free plan with no payment method only** |
| `HUNTER_API_KEY` | Hunter, Free plan | the key; **a free plan with "No payment card" only** |
| `GROQ_API_KEY` | Groq, Free plan | the key; **the Free plan only** |
| `DRAFT_PROVIDER`, `DRAFT_MODEL`, `OPENROUTER_API_KEY` | Optional: Claude Haiku writes the drafts. If not set, the AI that writes them is Groq's, and the template is the fallback in both cases | `openrouter`, `anthropic/claude-haiku-5.5`, and a prepaid key with its own $2 limit and automatic top-up off |
| `AI_PROVIDER`, `ANTHROPIC_API_KEY` | Optional (PF-73): `anthropic` asks Anthropic directly for the profile (Claude Sonnet), the drafts (Claude Haiku) and the company research. If not set, nothing changes, and company research uses OpenRouter's key | leave unset until you decide; then `anthropic` and an Anthropic key with a spend limit set |
| `PDL_DAILY_RECORD_CAP`, `HUNTER_DAILY_LOOKUP_CAP`, `AI_DAILY_CALL_CAP` | Optional daily caps, counted in each server's memory | whole numbers; the defaults are 20, 5 and 20 |

**The switches.** `DATA_ENABLED` and `AI_ENABLED` are on only when set to exactly `true`; anything else, or unset, is off. With `DATA_ENABLED` off, a code holder gets the demo's invented leads and no lookup; with `AI_ENABLED` off, a template draft and no profile suggestion.

**Never set on the public host:**

| Name | Why not |
| - | - |
| `OWN_KEYS_ENABLED` | It would let people use their own provider keys through our server. It stays off (unset) |
| `APOLLO_API_KEY` | Apollo is not used |
| Anything from your local settings file, pasted whole | Only the names above, one by one |

Do not upload your local settings file to the host. Live features still work on your own computer with your own settings file, as before.

**What stops the money.** Every account above is a free plan with no payment card, and each stops at its own limit: Hunter and Groq answer 429, People Data Labs 402 (docs/DECISIONS.md, 2026-12-07). The daily caps are fairness limits only: they are counted in each server's memory and start again at zero on a restart. The page itself refuses a search when People Data Labs is known to have fewer than 10 credits left and a lookup when Hunter has fewer than 2, and a search asks for at most 5 records (more is refused).

## The owner's steps, one at a time

1. **Before anything: check that every account is on a free plan with no card.** People Data Labs (Plans & Billing: Free plan, "Add Payment Method" only), Hunter (Billing and subscription: Free, "No payment card"), Groq (Billing: Free plan). If OpenRouter is used: prepaid credits only, automatic top-up off, and the key `pipefinch` with its $2 limit.
2. **Make a new access code:** run `openssl rand -base64 32` in the terminal and keep the result in your password manager. Do not paste it into a chat, a file in the project or a commit.
3. **On Vercel, with the reviewer:** open the project's Settings, then Environment Variables, and add the names of the table above, one at a time, typing the values there only. Then redeploy.
4. **The first real check** (one search of 5 records, on your own business), on the live address. *(Done on 2026-12-07 by the reviewer in the owner's browser, with the search then at 10 records: see the box below.)*
   1. Open "Find leads", open "Access code" and type the new code.
   2. Describe your own business and press "Suggest my customer profile". Check that a profile appears.
   3. Press "Confirm profile and find leads" with "Leads to ask for" set to 5.
   4. Expect up to 5 real leads, with no "invented" label, and the line "Real leads left this month: about {n}". **If that line is missing, the credits-left header is not on a search answer** (docs/DECISIONS.md, PF-40, "Unclear in the docs"): the search itself still works, and the reviewer decides what to do. Look at the People Data Labs dashboard: it should show about 5 records used.
   5. Open one lead, press "Find email" and check Hunter's dashboard: at most one credit used.
   6. Press "Draft first email" and read the draft. Nothing is sent anywhere.
   7. Try a wrong code once: the page says so and nothing is searched.
5. **Prepare better demo drafts (optional, on your own computer):** `DRAFT_PROVIDER=openrouter DRAFT_MODEL=anthropic/claude-haiku-5.5 npm run demo:drafts` with the two real-run switches set by you (never by Claude Code). It prints a cost estimate first and keeps a cap of 50 cents. The reviewer then reads every new draft and lists it in tests/demoDraftsReview.test.ts before the demo shows it.
6. **Tell the reviewer what you saw,** and tick the box in the list below.

## To undo it

1. **Remove every name in the table from Vercel's settings and redeploy.** With none set, every switch is off and the site is the demo again (tests/demoDefault.test.ts checks this).
2. **Replace every key that was ever set there.** A key that was on the host may have been in a log or a screenshot: make a new key at each provider, delete the old one, and put the new one only in your local settings file.
3. **Make a new access code** and tell nobody.
4. If OpenRouter was used, delete or lower the key's limit on openrouter.ai.

## Your to-dos before you share the link

- [ ] Rotate the access code: make a new one with `openssl rand -base64 32` (step 2 above), for Vercel and for your local settings file. *(Still open: on 2026-12-05 the owner decided to leave it for now; it is needed before the code is given to anyone.)*
- [x] The settings on Vercel for code holders, and the first real check (steps 3 and 4 above). *(Done on 2026-12-07 (PF-41, part A). The reviewer, in the owner's browser with the owner's code: nine names set on Vercel, Production, four by the reviewer with the owner's OK (the two switches, `DRAFT_PROVIDER`, `DRAFT_MODEL`) and five secrets typed by the owner; the first search failed with a 401 (a wrong People Data Labs key, pasted again by the owner, then redeployed); the second returned 200 but its results were lost on a page reload, which PF-41 part B fixes; the third worked: 10 real leads, all High fit, "Real leads left this month: about 70", one email "guessed, not verified", a Claude Haiku draft in five parts, and a wrong code refused. Details: docs/DECISIONS.md, PF-41.)*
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
