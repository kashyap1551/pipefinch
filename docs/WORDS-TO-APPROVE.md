# Words to approve

**60 sentences of the company research wait for you (PF-73),** in the table "On the site". Before them, on 9 December 2026 you asked the reviewer to approve every word that was still DRAFT, and he did (PF-71). **You have not read those yet either:** the sentences on the site are in the table near the end; the rest are named in "Not on the site". The 23 that waited before them you approved yourself on 9 December 2026 (PF-59).

A new sentence lands here as **DRAFT**, with where it shows and the round that added it. To approve, say so in chat ("all", or the ones to change). `npm run approve-sheet` makes a page to read and tick them (private/approve.html). A test (tests/wordsToApprove.test.ts) fails if a DRAFT sentence in the app's code is missing here, or if this list holds one that is no longer DRAFT.

## On the site

Also to read before approving: the two AI instruction texts in docs/wording/ (RESEARCH-INSTRUCTIONS.md and BRIEF-INSTRUCTIONS.md) and the invented pages and briefs of the demo.

| Words | Where it shows | Added by |
| - | - | - |
| Company research | a lead's panel, company research: heading | PF-73 |
| Research this company | a lead's panel, company research: the button | PF-73 |
| Reading their website… | a lead's panel, company research: on the button while it works | PF-73 |
| Reads public pages of this company's website and sends their text, your description and the job title to the AI service. | a lead's panel, company research: under the button, for a real lead | PF-73 |
| A saved example for this invented company. Nothing is sent. | a lead's panel, company research: under the button, for an invented lead | PF-73 |
| These pages are invented and the answer was written by hand. Pipefinch's code checked every quote. | a lead's panel, company research: over the saved example | PF-73 |
| Fit score: {score} out of 10 | a lead's panel, company research: heading of the score; {score} is 1 to 10 | PF-73 |
| {points} of {max} · {point}: {outcome} | a lead's panel, company research: one point of the score from the profile | PF-73 |
| +{points} · {reason} | a lead's panel, company research: one point of the score from their website | PF-73 |
| matches | a lead's panel, company research: in a point of the score | PF-73 |
| does not match | a lead's panel, company research: in a point of the score | PF-73 |
| the record does not say | a lead's panel, company research: in a point of the score | PF-73 |
| any level will do | a lead's panel, company research: in a point of the score | PF-73 |
| Why now | a lead's panel, company research: heading of the reasons to call | PF-73 |
| No reason to call now was found on their website. | a lead's panel, company research: when there is no reason to call | PF-73 |
| They are hiring for sales | a lead's panel, company research: kind of a reason to call | PF-73 |
| They are hiring | a lead's panel, company research: kind of a reason to call | PF-73 |
| They have something new | a lead's panel, company research: kind of a reason to call | PF-73 |
| They are growing | a lead's panel, company research: kind of a reason to call | PF-73 |
| They raised money | a lead's panel, company research: kind of a reason to call | PF-73 |
| They have a new leader | a lead's panel, company research: kind of a reason to call | PF-73 |
| They have a new partner | a lead's panel, company research: kind of a reason to call | PF-73 |
| Also on their website | a lead's panel, company research: kind of a reason to call | PF-73 |
| Their home page | a lead's panel, company research: under a quote, the page it is from | PF-73 |
| Their about page | a lead's panel, company research: under a quote, the page it is from | PF-73 |
| Their product page | a lead's panel, company research: under a quote, the page it is from | PF-73 |
| Their careers page | a lead's panel, company research: under a quote, the page it is from | PF-73 |
| Their news page | a lead's panel, company research: under a quote, the page it is from | PF-73 |
| Left out because no source could be found for it: {count} | a lead's panel, company research: when something failed the checks; {count} is how many | PF-73 |
| Call prep brief | a lead's panel, company research: heading of the brief | PF-73 |
| What they do | a lead's panel, company research: heading in the brief | PF-73 |
| What may be hurting them | a lead's panel, company research: heading in the brief | PF-73 |
| These are guesses from their pages. | a lead's panel, company research: under that heading | PF-73 |
| Questions to ask | a lead's panel, company research: heading in the brief | PF-73 |
| Ways to open | a lead's panel, company research: heading in the brief | PF-73 |
| Where this comes from | a lead's panel, company research: opens the quote behind a sentence | PF-73 |
| No call brief: it needs your business description of 20 to 2,000 characters. | a lead's panel, company research: why there is no brief | PF-73 |
| No call brief: today's AI calls are used up. | a lead's panel, company research: why there is no brief | PF-73 |
| No call brief: the AI's answer could not be used. | a lead's panel, company research: why there is no brief | PF-73 |
| No call brief: nothing the AI wrote could be traced to a source. | a lead's panel, company research: why there is no brief | PF-73 |
| The saved call brief was written for the example “Sample Dispatch”, so it is not shown for your own offer. | a lead's panel, company research: why there is no brief, for an invented lead | PF-73 |
| Report wrong research | a lead's panel, company research: the small link at its end | PF-73 |
| What is wrong? | a lead's panel, company research: over the box for the note | PF-73 |
| Save note | a lead's panel, company research: the button under the box | PF-73 |
| Saved in this browser. It is not sent. | a lead's panel, company research: after the note is saved | PF-73 |
| Company research is switched off on this server. Nothing was sent to the AI. | a lead's panel, company research: when it cannot be done (ai_off) | PF-73 |
| Company research needs the access code. Nothing was sent to the AI. | a lead's panel, company research: when it cannot be done (access) | PF-73 |
| The research request was not understood. Open the lead again and try once more. | a lead's panel, company research: when it cannot be done (bad_request) | PF-73 |
| This lead has no company website, so there is nothing to read. Nothing was sent to the AI. | a lead's panel, company research: when it cannot be done (no_website) | PF-73 |
| The company's website could not be read. Nothing was sent to the AI. | a lead's panel, company research: when it cannot be done (site_unreadable) | PF-73 |
| The company's website asks programs not to read it, so Pipefinch did not. Nothing was sent to the AI. | a lead's panel, company research: when it cannot be done (site_forbids) | PF-73 |
| The website holds too little text to work with. Nothing was sent to the AI. | a lead's panel, company research: when it cannot be done (site_empty) | PF-73 |
| Today's AI calls with the shared key are used up. Try again tomorrow. | a lead's panel, company research: when it cannot be done (daily_cap) | PF-73 |
| The AI service is not set up on this server, so nothing was sent to it. | a lead's panel, company research: when it cannot be done (not_set_up) | PF-73 |
| The research did not work. Try again later. | a lead's panel, company research: when it cannot be done (unknown) | PF-73 |
| 'Research this company' on a demo lead shows a saved example made in your browser, and nothing is sent for it. | Privacy page, under "The public demo" | PF-73 |
| When you press 'Research this company', that lead's details go to Pipefinch's server, which reads up to five public pages of the company's own website, as far as the site's rules for robots allow. | Privacy page, under "With an access code: live features" | PF-73 |
| The AI service then receives the text of those pages, which may name people, with the company's name, your business description and your lead's job title. It does not receive your lead's name. For research the AI service is OpenRouter, with no data collection and Zero Data Retention asked for, unless the server is set to Anthropic. | Privacy page, under "With an access code: live features" | PF-73 |
| If the server is set to Anthropic, then Anthropic receives what is described here for Groq and OpenRouter: the profile suggestion, the email drafts and the research. | Privacy page, under "With an access code: live features" | PF-73 |
| A note you save about wrong research stays in this browser and is never sent. | Privacy page, under "What is kept" | PF-73 |

## Heard only by a screen reader

None.

## Not on the site

Approved on 9 December 2026 by the reviewer for you, at your request (PF-71), and still unread by you. No visitor of the app sees them. Their words are in the files named.

- **Two sentences read on GitHub (PF-51):** the description of the README's first picture, and one sentence in docs/RANKING.md about the names of the three fit levels.
- **One section read on GitHub (PF-10):** "Try it with n8n on your own computer" in docs/CRM-WEBHOOK.md.
- **Lines only you read in the Terminal (PF-42, PF-43):** the messages of the script that prepares the demo's email drafts.
- **README and the docs read on GitHub (PF-51, PF-61 to PF-65):** the sentences of README.md, docs/DETAILS.md, docs/CRM-WEBHOOK.md, docs/MONITORING.md and docs/RANKING.md that were DRAFT; each is a row in [WORDING.md](WORDING.md) marked with the 9 December date.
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
