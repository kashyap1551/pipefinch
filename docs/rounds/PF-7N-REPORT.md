# PF-7N report — night round

**Status:** all parts built, on branch `pf-7n-night` (from `pf-6c-email`, 9a34568). **Not pushed.** `npm run verify` green (tsc, lint 0 errors 0 warnings, 1203 unit tests, build) and `npm run e2e` green (46 of 46, desktop and phone). No AI, lead, email, CRM or n8n service was called.

## In the morning

```
git push -u origin pf-7n-night
```

## Parts

| Part | State | What you get | Unit / browser tests after it |
| - | - | - | - |
| Reviewer note: email text approval | Done | Title line, docs/WORDING.md and docs/DECISIONS.md say approved. What is sent to the AI did not change | 1110 / 22 |
| A. Privacy page | Done | /privacy, linked in every footer | 1117 / 24 |
| B. Workspace | Done | /workspace: saved profiles (open, rename, delete), lists, drafts, a log, "Delete everything". Saved in the browser only | 1134 / 30 |
| C. Look and landing page | Done | New first page, top bar, light and dark. The old first page is now /start | 1144 / 42 |
| D. Send to my CRM | Done, not tried against a real service | Picked leads go to your own https webhook after a question with count and address host (docs/CRM-WEBHOOK.md) | 1165 / 46 |
| E. Names in downloads | Done | A lead with only a full name gets a first and last name in the CSV; a new column marks it | 1185 / 46 |
| F. Demo by default | Done, no code change needed | Tests pin that no settings means the demo; docs/LAUNCH-CHECKLIST.md | 1203 / 46 |
| G. README and case study | Done, case study is a DRAFT | README.md, docs/CASE-STUDY.md | 1203 / 46 |
| H. Finish | Done | This report, docs/HANDOFF.md | 1203 / 46 |

Screenshots of the new look: e2e/screenshots/pf-7n/ (24 pictures, only on this Mac; `npm run e2e` makes them again).

## Changes you should know

- **Real people's data can now stay in the browser.** The workspace saves ranked lists, also lists from your own CSV file or a live search. Before tonight a reload forgot them. The import page and the privacy page say so, and "Delete everything" removes them.
- **The privacy page differs from the round file's words in one place.** "Nothing sent anywhere" was not true: some buttons send what you typed to Pipefinch's own server. The page says "nothing is sent on to any other company" and lists what reaches the server.
- **Send to my CRM sends no email addresses.** The round's list of fields did not name them.
- **The name split is blunt.** "Ludwig van Beispiel" is right; "Dr. Jane Sample" gets the first name "Dr.". It applies to downloads only: the webhook and the email lookup are as before.
- **The case study does not claim "3 of 5 + 3 of 3, 46 of 48".** The only record of that figure is the PF-6b report's estimate. The last measured run in the repo is 2 of 5 + 2 of 3, 43 of 48.

## Older tests that changed

| Test | Why |
| - | - |
| tests/draft.test.ts | The email text's title line and file hash changed with the approval |
| tests/repoRules.test.ts | The scan for email addresses now skips image files; it had read random bytes of a screenshot as an address. Text files are checked as before |
| e2e/home.e2e.ts, e2e/profile.e2e.ts | The old first page moved to /start |
| e2e/work.e2e.ts | The imported lead with only a full name now downloads with "Ada" and "Sample" and the mark; before, both cells were empty. Part E asks for this change |

## DRAFT words

All are listed in docs/WORDING.md and wait for you.

| Where | Words |
| - | - |
| Footer and top bar | Privacy · Pipefinch · Start · Workspace · Theme · System · Light · Dark · More ways in |
| Landing page | "Know who to sell to this week, and why." · "How it works" · "Describe your business" · "Check the customer profile" · "Get ranked leads and a first email" · "Try the demo", with the line under each step and the note on invented data |
| Privacy page | All of app/privacy/text.ts. Please read it as a whole |
| Workspace | Headings, buttons and questions of /workspace, among them "Saved in this browser only. Anyone who can use this browser can see it." and "This deletes every saved profile, list, draft, the log and the webhook address from this browser. It cannot be undone." |
| Changed older sentences | The notes about sending, confirming and importing now say that things are saved in the browser |
| Send to my CRM | "Send to {host}? Leads: {count}, with an email draft: {drafts}." · "Yes, send" · "Change address" · the address, success and failure messages |
| CSV | Column "Pipefinch name split", value "from full name" |
| Documents | docs/CRM-WEBHOOK.md, docs/CASE-STUDY.md |

## Not checked

- The n8n steps in docs/CRM-WEBHOOK.md are written from general knowledge, not from n8n's documentation or a running n8n.
- The contrast rule cites the WCAG page; the page was not opened tonight.
- No browser was run against a server with no settings at all: on this Mac it would load your local settings file. The routes and the start page were tested that way instead.
- The new pages were checked by the automatic accessibility scan and by screenshots, not with a screen reader or on a real phone.

## What stopped or slowed the night

At 04:28 a python3 script raised a permission prompt. You refused it, and from then on files were changed with the edit tools only.

## Left for the owner

1. Push: `git push -u origin pf-7n-night`.
2. Confirm the email-text approval recorded tonight: the builder only has it from the reviewer's note in the round file.
3. Read /privacy. It puts your full name on a public page, and has no contact address: add one, or say it stays without.
4. Try "Send to my CRM" once against your own n8n with one invented lead. Say whether email addresses should be sent too, and whether names should be split there as in downloads.
5. If you ran the profile eval after PF-6b and got 3 of 5 + 3 of 3, 46 of 48: send the date and request hash, so it can be recorded.
6. docs/CASE-STUDY.md: add why you chose this problem, and confirm the two reasons given for "AI does only two jobs".
7. Before sharing a public link, go through docs/LAUNCH-CHECKLIST.md (new access code, GitHub token before 15 December, DRAFT words).
