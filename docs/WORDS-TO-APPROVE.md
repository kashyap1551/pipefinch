# Words to approve

**53 sentences on the site are DRAFT, added overnight on 15 December (PF-79):** error and empty messages that now say what to do next, and the page for a crash. Most keep the old sentence and add a second one. Two replace "Check the key in your settings", which pointed at a setting that does not exist. No instruction text is DRAFT. The last sentence and two instruction texts before these (PF-74 to PF-76) were approved by the reviewer, not by you, on 14 December 2026: see the end of this list. Earlier rounds: on 13 December 2026 you asked the reviewer to approve the words of the company research (PF-73), and he did; on 9 December he did the same for every word that was DRAFT then (PF-71). **You have not read either set yet.** Read them when you have time, and say in chat which to change. The 23 that waited before them you approved yourself on 9 December 2026 (PF-59).

A new sentence lands here as **DRAFT**, with where it shows and the round that added it. To approve, say so in chat ("all", or the ones to change). `npm run approve-sheet` makes a page to read and tick them (private/approve.html). A test (tests/wordsToApprove.test.ts) fails if a DRAFT sentence in the app's code is missing here, or if this list holds one that is no longer DRAFT.

## On the site

| Words | Where it shows | Added by |
| - | - | - |
| The AI service is not set up on this server. Try one of the examples. | Find leads, when a profile cannot be suggested | PF-79 |
| No industry matches your search. Try another word. | Find leads, the industry picker | PF-79 |
| That access code is not right. Check it and type it again. | Find leads and the Leads page, after a wrong access code | PF-79 |
| The lead database did not accept the key. Try an example, or rank your own list. | Find leads, when a real search fails | PF-79 |
| The lead database account has no credits left. Try an example, or rank your own list. | Find leads, when a real search fails | PF-79 |
| The lead database sent an answer we could not read. Try again later. | Find leads, when a real search fails | PF-79 |
| The search failed for a reason we do not recognise. Try again later. | Find leads, when a real search fails | PF-79 |
| The shared lead database key is not set up. Try an example, or rank your own list. | Find leads, when a real search fails | PF-79 |
| No lead passes these filters. Set a filter back to “All”. | the Leads page, when the filters hide every lead | PF-79 |
| The email service did not accept the key. You can still draft and export without an address. | a lead's panel, after "Find email" | PF-79 |
| The email service account has reached its usage limit. You can still draft and export without an address. | a lead's panel, after "Find email" | PF-79 |
| No work email was found for this person. Check the company's website, or pick another lead. | a lead's panel, after "Find email" | PF-79 |
| The email service sent an answer we could not read. Try again later. | a lead's panel, after "Find email" | PF-79 |
| The email lookup failed for a reason we do not recognise. Try again later. | a lead's panel, after "Find email" | PF-79 |
| This month's free email lookups are used up. You can still draft and export without an address. | a lead's panel, after "Find email" | PF-79 |
| The shared email service key is not set up. You can still draft and export without an address. | a lead's panel, after "Find email" | PF-79 |
| Email lookup is switched off in this demo. You can still draft and export without an address. | a lead's panel, after "Find email" | PF-79 |
| Email lookup needs the access code. Type it in the “Access code” box. | a lead's panel, after "Find email" | PF-79 |
| No email lookup for this lead: it needs a first and a last name. A full name is split only when it is exactly two words. Pick another lead, or add the address yourself after export. | a lead's panel, where "Find email" would be | PF-79 |
| No email lookup for this lead: the company's web address is missing. Pick another lead, or add the address yourself after export. | a lead's panel, where "Find email" would be | PF-79 |
| A draft by AI needs your business description of 20 to 2,000 characters. Add it on Find leads, or use the template below. | a lead's panel, above a template | PF-79 |
| The AI service is not set up on this server. Use the template below. | a lead's panel, above a template | PF-79 |
| Use the template below, or draft again. | a lead's panel, after the reasons an AI draft was rejected | PF-79 |
| A draft by AI needs the access code. Type it in the “Access code” box. | a lead's panel, above a template | PF-79 |
| No reason to call now was found on their website. Check their news yourself before you call. | a lead's panel, company research | PF-79 |
| No call brief: it needs your business description of 20 to 2,000 characters. Add it on Find leads, then research again. | a lead's panel, company research | PF-79 |
| No call brief: today's AI calls are used up. Try again tomorrow. | a lead's panel, company research | PF-79 |
| No call brief: the AI's answer could not be used. Read their website yourself before you call. | a lead's panel, company research | PF-79 |
| No call brief: nothing the AI wrote could be traced to a source. Read their website yourself before you call. | a lead's panel, company research | PF-79 |
| The saved call brief was written for the example “Sample Dispatch”, so it is not shown for your own offer. Choose that example on Find leads to see it. | a lead's panel, company research of an invented lead | PF-79 |
| Company research is switched off on this server. Nothing was sent to the AI. Read their website yourself before you call. | a lead's panel, when research cannot be done | PF-79 |
| Company research needs the access code. Nothing was sent to the AI. Type the code in the “Access code” box. | a lead's panel, when research cannot be done | PF-79 |
| This lead has no company website, so there is nothing to read. Nothing was sent to the AI. Look the company up yourself before you call. | a lead's panel, when research cannot be done | PF-79 |
| The company's website could not be read. Nothing was sent to the AI. Try again later, or read it yourself. | a lead's panel, when research cannot be done | PF-79 |
| The company's website asks programs not to read it, so Pipefinch did not. Nothing was sent to the AI. Read it yourself before you call. | a lead's panel, when research cannot be done | PF-79 |
| The website holds too little text to work with. Nothing was sent to the AI. Read it yourself before you call. | a lead's panel, when research cannot be done | PF-79 |
| The AI service is not set up on this server, so nothing was sent to it. Read their website yourself for now. | a lead's panel, when research cannot be done | PF-79 |
| No draft is saved yet. Open a lead on the Leads page and press “Draft first email”. | Saved lists, under an opened profile | PF-79 |
| Nothing has been downloaded or sent yet. Export leads from the Leads page and it is noted here. | Saved lists, the list of downloads and sends | PF-79 |
| This browser does not allow saving, so nothing is kept. Export your list before you close this page. | Saved lists and Settings, when the browser blocks saving | PF-79 |
| This could not be saved in this browser. Check that this site may store data. | Saved lists, Settings and a lead's panel, after a failed save | PF-79 |
| Only addresses that start with https:// are accepted. Paste one that does. | "Send to my CRM" and Settings, under the address | PF-79 |
| An address with a user name or password in it is not accepted. Remove them and try again. | "Send to my CRM" and Settings, under the address | PF-79 |
| The file is empty. Choose a file with a header row and one lead per row. | the Import CSV page | PF-79 |
| The file has no column with a person's name. Add a Full Name column, or First Name and Last Name, then choose the file again. | the Import CSV page | PF-79 |
| The file has no column with a company name. Add a Company column, then choose the file again. | the Import CSV page | PF-79 |
| That file is too large. The limit is 2 MB. Remove columns or split it, then choose it again. | the Import CSV page | PF-79 |
| The file could not be read. Save it as CSV and choose it again. | the Import CSV page | PF-79 |
| Fix these rows in your file and choose it again to include them. | the Import CSV page, above the skipped rows | PF-79 |
| No leads could be read from this file. Check that each row has a name and a company, then choose it again. | the Import CSV page | PF-79 |
| Something went wrong | when a page breaks: the heading | PF-79 |
| Press “Try again”. If it happens again, reload the page. | when a page breaks: under the heading | PF-79 |
| Try again | when a page breaks: the button | PF-79 |

## Heard only by a screen reader

None.

## Not on the site

Approved on 9 December 2026 by the reviewer for you, at your request (PF-71), and still unread by you. No visitor of the app sees them. Their words are in the files named.

- **Two sentences read on GitHub (PF-51):** the description of the README's first picture, and one sentence in docs/RANKING.md about the names of the three fit levels.
- **One section read on GitHub (PF-10):** "Try it with n8n on your own computer" in docs/CRM-WEBHOOK.md.
- **Lines only you read in the Terminal (PF-42, PF-43):** the messages of the script that prepares the demo's email drafts.
- **README and the docs read on GitHub (PF-51, PF-61 to PF-65):** the sentences of README.md, docs/DETAILS.md, docs/CRM-WEBHOOK.md, docs/MONITORING.md and docs/RANKING.md that were DRAFT; each is a row in [WORDING.md](WORDING.md) marked with the 9 December date.
- **DRAFT, written overnight on 15 December (PF-80), nobody has read them:** the words of the diagram in README.md ("How it works": the 16 boxes, "passes" and "fails", and the sentence above it that says what the colours mean). Each is a row in [WORDING.md](WORDING.md), section "PF-80".
- **Ranking rules, not sentences:** the lists of job-title words and industry families, the order of the three levels and the "new in role" window (docs/RANKING.md). A family's name never appears on screen.
- **Words of a feature that was not built:** docs/PLAN-REAL-COMPANIES.md, sections 8 and 12.

## Approved by the reviewer for you on 9 December 2026 (PF-71)

These eleven sentences on the site waited for you (PF-60, PF-61, PF-68). The reviewer approved them at your request. They are APPROVED in [WORDING.md](WORDING.md) with that date. Change any of them by saying so in chat. (A test rebuilds the approval sheet from this table, so keep the three columns.)

| Words | Where it shows | Added by |
| - | - | - |
| Report a wrong draft | the small link under an email draft, on the Leads page and on Saved lists (was "This is wrong") | PF-60 |
| Report a wrong lead | the small link at the end of a lead's panel (was "This is wrong") | PF-60 |
| Under 'Report a wrong lead' or 'Report a wrong draft', the button 'Open in my email app' opens a message to us with what you chose and wrote, the lead's place in the list, the kind of list and short codes for its reasons. Nothing is sent unless you send it. | Privacy page, under "Email"; only the two links' names changed | PF-60 |
| If a part of the site breaks, the server writes one line to its log: which part, what kind of error and where in the code. The line holds nothing that was sent. | Privacy page, under "What is kept" | PF-61 |
| Matches your profile on {points}. | a lead's panel, "Why this fit", the first line; {points} is a list such as "industry, company size and country" | PF-68 |
| Does not match on {points}. | a lead's panel, under the first line, when a point does not match | PF-68 |
| The record does not say: {points}. | a lead's panel, when the record states nothing for a point | PF-68 |
| Cannot be judged from the record: {points}. | a lead's panel, when what the record states is not on our lists | PF-68 |
| The reasons, one by one | a lead's panel, the fold under the short answer; the five reasons are inside it | PF-68 |
| Sends your text to Pipefinch's server, and to Groq (the AI service Pipefinch uses) if AI is on. Leave out names and contact details. | Find leads, under the description box (was above the question; the words "(the AI service Pipefinch uses)" are new) | PF-68 |
| Open the demo | the home page, on the picture of the Leads page, which is a link to the demo | PF-68 |

## Approved by the reviewer, not by you

Not DRAFT in the records, so not listed above. The project's rule says words are drafts until **you** approve them, so say if you want to read these too.

- **On the site:** the PF-35 set (the newer ranking reasons, the import page's help, "Add to outreach", the "Page not found" page and a few more), one line on "Find leads" (PF-36), and three sentences about real searches (PF-41). They are in [WORDING.md](WORDING.md) with "the reviewer" in the first column.
- **On GitHub:** a few sentences of docs/CASE-STUDY.md and docs/CRM-WEBHOOK.md.

## Company research: approved by the reviewer for you on 13 December 2026 (PF-73)

You have not read these: 60 sentences (the table "PF-73: company research" in [WORDING.md](WORDING.md)) and the two AI instruction texts, [RESEARCH-INSTRUCTIONS.md](wording/RESEARCH-INSTRUCTIONS.md) and [BRIEF-INSTRUCTIONS.md](wording/BRIEF-INSTRUCTIONS.md). Change any of them by saying so in chat. The invented pages and briefs of the demo (lib/demo/) were not part of that approval.

## Research you can trust: approved by the reviewer on 14 December 2026 (PF-74 to PF-76)

**This is the reviewer's approval (an AI model), given at your request. It is not yours.** Approved as they are:

- The sentence "In {language}, as they wrote it.", under a quote that is not in English, in a lead's company research.
- The two AI instruction texts, [RESEARCH-INSTRUCTIONS.md](wording/RESEARCH-INSTRUCTIONS.md) and [BRIEF-INSTRUCTIONS.md](wording/BRIEF-INSTRUCTIONS.md).

Change any of them by saying so in chat.
