# Words to approve

**Six sentences of PF-86 (a seller's walk) and two of PF-87 (the CSV export) are DRAFT** (the table below), and so are **two README bullets of PF-89** and **one AI instruction text of PF-88** (the meaning check; no visitor sees it; see "Not on the site"). Everything else is approved. Approved earlier: the 22 sentences of PF-83 (your own company) and its instruction text docs/wording/ICP-SITE-NOTE.md, and the two changed rules of docs/wording/RESEARCH-INSTRUCTIONS.md (PF-85), were approved by the reviewer on 15 December 2026 (see the last section), as were the 11 sentences of PF-84 and its instruction text. Everything else on the site is approved. On 15 December 2026 the reviewer (an AI model, not you) approved the 53 sentences of PF-79 and the words of the README diagram of PF-80: see the section "Approved by the reviewer on 15 December 2026" at the end. **You have not read them yet.** The same is true of the research words (PF-73) and the sentence and instruction texts of PF-74 to PF-76, which the reviewer approved for you on 13 and 14 December, and of every word that was DRAFT on 9 December (PF-71). Read them when you have time, and say in chat which to change. The 23 that waited before them you approved yourself on 9 December 2026 (PF-59).

A new sentence lands here as **DRAFT**, with where it shows and the round that added it. To approve, say so in chat ("all", or the ones to change). `npm run approve-sheet` makes a page to read and tick them (private/approve.html). A test (tests/wordsToApprove.test.ts) fails if a DRAFT sentence in the app's code is missing here, or if this list holds one that is no longer DRAFT.

## On the site

| Words | Where it shows | Added by |
| - | - | - |
| Downloaded {file}. Leads in it: {count}. | Leads, a line above the table after a file is downloaded; {file} and {count} are filled in | PF-86 |
| Your profile is below. Check it before you confirm. | Find leads, on a phone, under the box: a link to the profile that stands further down | PF-86 |
| On the demo you choose an example instead of describing your business. | First page, after the note under the two buttons | PF-86 |
| AI is off on this demo, so this text is not read. Choose an example, or fill in the profile yourself. | Find leads, under the box, when AI is off and the text is not an example's | PF-86 |
| Your name is not on this draft. Save it under Email sign-off in Settings and new drafts carry it. | Under an email draft, when no name is saved for the sign-off | PF-86 |
| Open Settings | Under an email draft, the link beside that sentence | PF-86 |
| Leads without an email address: {count}. HubSpot's contact import needs an email for each contact. | Leads, after a HubSpot download, added to the line that names the file; {count} is a number | PF-87 |
| Leads without an email address: {count}. Pipedrive suggests an email or phone number for each person. | Leads, after a Pipedrive download, added to the line that names the file; {count} is a number | PF-87 |

## Heard only by a screen reader

None.

## Not on the site

Approved on 9 December 2026 by the reviewer for you, at your request (PF-71), and still unread by you. No visitor of the app sees them. Their words are in the files named.

- **Two sentences read on GitHub (PF-51):** the description of the README's first picture, and one sentence in docs/RANKING.md about the names of the three fit levels.
- **One section read on GitHub (PF-10):** "Try it with n8n on your own computer" in docs/CRM-WEBHOOK.md.
- **Lines only you read in the Terminal (PF-42, PF-43):** the messages of the script that prepares the demo's email drafts.
- **README and the docs read on GitHub (PF-51, PF-61 to PF-65):** the sentences of README.md, docs/DETAILS.md, docs/CRM-WEBHOOK.md, docs/MONITORING.md and docs/RANKING.md that were DRAFT; each is a row in [WORDING.md](WORDING.md) marked with the 9 December date.
- **The words of the diagram in README.md (PF-80):** approved by the reviewer on 15 December 2026, see the end of this list.
- **11 sentences on the site (PF-84):** the two reasons "role read by AI from the job title" and "level read by AI from the job title", the Settings card for the job titles read by AI (heading, note, count, empty sentence, two buttons, the cleared sentence), and two lines of the privacy page. They are the rows of the section "PF-84" in WORDING.md.
- **The AI instruction text docs/wording/TITLE-INSTRUCTIONS.md (PF-84):** six rules for reading job titles.
- **22 sentences on the site (PF-83):** the fields for your company's name and website and the leave-out list, the lines that say who was left out and why, the lines about reading your website (including the four that say why it could not be read), "From your website", the profile's two new lines, and three lines of the privacy page. They are the rows of the section "PF-83" in WORDING.md.
- **The AI instruction text docs/wording/ICP-SITE-NOTE.md (PF-83):** four rules added after the profile instructions when pages of your own website are sent.
- **Two changed rules of docs/wording/RESEARCH-INSTRUCTIONS.md (PF-85):** an open job's title (or its line) in a list of open jobs may be quoted; a release (release notes, changelog) is a new product. No sentence on the site changed.
- **DRAFT, not approved: two README bullets in "Status and limits" (PF-89):** the one that says research was tried on eleven companies and describes the 15 December run, and the one with the test counts (3,154 and 448). Their words are the rows of the PF-89 section in [WORDING.md](WORDING.md).
- **DRAFT, not approved: the AI instruction text docs/wording/MEANING-INSTRUCTIONS.md (PF-88):** nine rules for a second model that says yes or no to "does this quote support this sentence". It is used only when the setting MEANING_CHECK_ENABLED is exactly true, which it is not, so today it is read by nobody. Approve it before the setting is ever turned on.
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

## Approved by the reviewer on 15 December 2026 (PF-79, PF-80, PF-83, PF-84 and PF-85)

**This is the reviewer's approval (an AI model), given at your request. It is not yours.** Approved as they are, and marked APPROVED in [WORDING.md](WORDING.md) with that date:

- **53 sentences on the site (PF-79):** the error and empty messages that now say what to do next (a second sentence on most), and the page for a crash ("Something went wrong", "Press “Try again”. If it happens again, reload the page.", "Try again"). Two replace "Check the key in your settings", which pointed at a setting that does not exist. They are the rows marked "was DRAFT, PF-79" in WORDING.md.
- **The words of the diagram in README.md (PF-80):** the 16 boxes, "passes" and "fails", and the sentence above the diagram. They are the rows of the section "PF-80" in WORDING.md.

Change any of them by saying so in chat.
