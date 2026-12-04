# Launch checklist: the public demo

The public copy of Pipefinch is a **demo**: invented people and companies, no live search, no email lookup, no AI. It gets that way by having no settings at all.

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

## Your to-dos before you share the link

- [ ] Rotate the access code: make a new one and replace the old one in your local settings file. `openssl rand -base64 32` makes a suitable one.
- [ ] Renew the GitHub token before **15 December 2026**.
- [x] Approve the sentences in docs/WORDING.md: done on 2026-12-04, the PF-9 sentence too.
- [ ] Approve the sentences of PF-10, marked DRAFT there: one reason for rejecting a draft, one line under the webhook address, the n8n steps in docs/CRM-WEBHOOK.md, and README.md.
- [x] The contact address on the privacy page (/privacy): done on 2026-12-04 (PF-9). It is on the live address only after the next step.
- [x] Bring the branch `pf-8-crm-ui` into the branch the host publishes: done (pull request #7).
- [ ] Bring the branch `pf-9-launch-polish` into the branch the host publishes (pull request #8, once its checks are green).
- [ ] Then bring in `pf-10-emails-crm-readme`.
- [ ] Look at the automatic check results on GitHub (Actions) for those pushes.
- [ ] Try "Send to my CRM" once with n8n on your own computer: docs/CRM-WEBHOOK.md, "Try it with n8n on your own computer". Invented demo leads only.
- [ ] Run the four-email test again (rules 14 and 16, PF-13), on the branch `pf-13-claims` or after it is merged: `cd ~/Desktop/pipefinch && AI_ENABLED=true EMAIL_EVAL_GO=yes npm run eval:email`. Its first line should show request hash `7b874ff92b`.

## What to check on the live address

Do this once on a computer and once on a phone.

The reviewer went through it on **2026-12-04 on a computer, dark theme**, on the version before PF-9. A tick below means the reviewer saw it there, and only there. The phone, the light theme and the open boxes are yours.

- [x] The first page shows the promise, a small table of invented leads and "Try the demo". The button opens "Find leads" with the United States example filled in. *(reviewer, 2026-12-04: OK)*
- [x] "Confirm profile and find leads": a table of ranked leads appears. The names are invented. The sidebar shows "Demo data". *(reviewer, 2026-12-04: OK, 8 invented leads)*
- [x] Type your own description and ask for a suggestion: the page says that AI is switched off. No error page. *(reviewer, 2026-12-04: OK, "AI is switched off. Try one of the examples.")*
- [ ] Open "Owner mode" on "Find leads", type any code, confirm a profile again: still invented leads. *(not done by the reviewer)*
- [x] Open a lead: a panel shows why it fits. "Find email" says the result is invented. "Draft first email" says the draft is a template and AI is switched off. *(reviewer, 2026-12-04: OK, "Invented demo result. No lookup was made." and "Template made by code from the record's fields. No AI was used. AI is switched off.")*
- [ ] Tick two leads, "Export CSV", and open the file. *(not done by the reviewer: a download)*
- [x] Open each page from the sidebar (on a phone: the menu button): Find leads, Leads, Saved lists, Import CSV, Settings, Privacy. None shows an error. *(reviewer, 2026-12-04: OK on a computer)*
- [x] "Saved lists" shows what you just did. "Delete everything" in Settings empties it. *(reviewer, 2026-12-04: OK, the list and the draft showed, then were gone)*
- [ ] Light and dark both read well. *(the reviewer saw dark only)*
- [x] The address starts with `https://`. *(reviewer, 2026-12-04: OK)*
- [ ] On a real phone, once: the list above. *(not done by the reviewer)*

After PF-9 is live, also look at:

- [ ] On a phone, "Leads": the first lead shows without scrolling, and each lead is a compact row.
- [ ] A demo lead's panel says "LinkedIn: invented, no link".
- [ ] "Privacy" shows the contact address, and pressing it starts an email.

## If something on the live address is not as above

Take the link back (or unpublish in the host's settings) and first check that no environment variable is set there. If a key was ever set on the public host, replace that key with the provider.
