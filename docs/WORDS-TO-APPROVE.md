# Words to approve

The sentences on the site that are still **DRAFT**: 23 of them, as of 9 December 2026 (PF-58). To approve, say so in chat ("all", or the ones to change). A round then marks each APPROVED in [WORDING.md](WORDING.md), writes the dated line in [DECISIONS.md](DECISIONS.md) and takes it off this list.

A test (tests/wordsToApprove.test.ts) fails if a DRAFT sentence in the app's code is missing here, or if this list holds one that is no longer DRAFT.

## On the site

### "This is wrong": the link and its form

| Words | Where it shows | Added by |
| - | - | - |
| This is wrong | a lead's panel and under an email draft: the small link that opens the form | PF-47 |
| What is wrong? | the "This is wrong" form: above the choices | PF-47 |
| The company is not a fit | the "This is wrong" form: a choice | PF-47 |
| The person is not the right contact | the "This is wrong" form: a choice | PF-47 |
| The reason given is wrong | the "This is wrong" form: a choice | PF-47 |
| The email draft is wrong | the "This is wrong" form: a choice, already chosen under a draft | PF-47 |
| Something else | the "This is wrong" form: a choice | PF-47 |
| Note (optional) | the "This is wrong" form: above the note | PF-47 |
| Open in my email app | the "This is wrong" form: the button | PF-47 |

### "This is wrong": the email it opens

The visitor's own email app opens the message; Pipefinch sends nothing. Its subject, "Pipefinch: this is wrong", is already approved.

| Words | Where it shows | Added by |
| - | - | - |
| What is wrong | the email that form opens: first line, "What is wrong: …" | PF-47 |
| Note | the email that form opens: second line, "Note: …" | PF-47 |
| none | the email that form opens: after "Note:" when nothing was typed | PF-47 |
| Position in the list | the email that form opens: third line, "Position in the list: 2 of 5" | PF-47 |
| of | the email that form opens: between the two numbers | PF-47 |
| List | the email that form opens: next line, "List: …" | PF-48 |
| a search you ran | the email that form opens: after "List:" for a real search | PF-48 |
| a saved list | the email that form opens: after "List:" for a saved list | PF-48 |
| Reason codes | the email that form opens: last line, "Reason codes: …" | PF-47 |
| not known | the email that form opens: where the app does not know the position, the list or the codes | PF-47 |

### Elsewhere

| Words | Where it shows | Added by |
| - | - | - |
| Too many wrong codes. Try again in 15 minutes. | the access code box, after ten wrong codes in 15 minutes | PF-40 |
| It also keeps in its memory the last number of free monthly credits the lead database and the email service reported, and the number of wrong access codes sent from each network address in the last 15 minutes. | Privacy page, under "What is kept" | PF-40 |

## Heard only by a screen reader

Never on screen.

| Words | Where it shows | Added by |
| - | - | - |
| Search finished: {count} leads. | said when a search ends; {count} is the number of leads | PF-56 |
| Search finished: 1 lead. | said when a search ends with exactly one lead | PF-56 |

## Not on the site

Still DRAFT, but no visitor of the app sees them. Their words are in the files named.

- **Two sentences read on GitHub (PF-51):** the description of the README's first picture, and one sentence in docs/RANKING.md about the names of the three fit levels.
- **One section read on GitHub (PF-10):** "Try it with n8n on your own computer" in docs/CRM-WEBHOOK.md.
- **Lines only you read in the Terminal (PF-42, PF-43):** the messages of the script that prepares the demo's email drafts.
- **Ranking rules, not sentences:** the lists of job-title words and industry families, the order of the three levels and the "new in role" window (docs/RANKING.md). A family's name never appears on screen.
- **Words of a feature that was not built:** docs/PLAN-REAL-COMPANIES.md, sections 8 and 12.

## Approved by the reviewer, not by you

Not DRAFT in the records, so not listed above. The project's rule says words are drafts until **you** approve them, so say if you want to read these too.

- **On the site:** the PF-35 set (the newer ranking reasons, the import page's help, "Add to outreach", the "Page not found" page and a few more), one line on "Find leads" (PF-36), and three sentences about real searches (PF-41). They are in [WORDING.md](WORDING.md) with "the reviewer" in the first column.
- **On GitHub:** a few sentences of docs/CASE-STUDY.md and docs/CRM-WEBHOOK.md.
