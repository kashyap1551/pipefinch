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
- [ ] Approve or change the DRAFT sentences in docs/WORDING.md. Everything a visitor reads is still a draft unless it is marked approved there.
- [ ] Read the privacy page (/privacy). It shows your full name and has no contact address yet: add one, or decide that it stays without.
- [ ] Bring the branch `pf-8-crm-ui` into the branch the host publishes.
- [ ] Look at the automatic check results on GitHub (Actions) for that push.

## What to check on the live address

Do this once on a computer and once on a phone.

- [ ] The first page shows the promise, a small table of invented leads and "Try the demo". The button opens "Find leads" with the United States example filled in.
- [ ] "Confirm profile and find leads": a table of ranked leads appears. The names are invented. The sidebar shows "Demo data".
- [ ] Type your own description and ask for a suggestion: the page says that AI is switched off. No error page.
- [ ] Open "Owner mode" on "Find leads", type any code, confirm a profile again: still invented leads.
- [ ] Open a lead: a panel shows why it fits. "Find email" says the result is invented. "Draft first email" says the draft is a template and AI is switched off.
- [ ] Tick two leads, "Export CSV", and open the file.
- [ ] Open each page from the sidebar (on a phone: the menu button): Find leads, Leads, Saved lists, Import CSV, Settings, Privacy. None shows an error.
- [ ] "Saved lists" shows what you just did. "Delete everything" in Settings empties it.
- [ ] Light and dark both read well.
- [ ] The address starts with `https://`.

## If something on the live address is not as above

Take the link back (or unpublish in the host's settings) and first check that no environment variable is set there. If a key was ever set on the public host, replace that key with the provider.
