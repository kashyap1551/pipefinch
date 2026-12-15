# Words to approve

**The 22 sentences of PF-83 (your own company) and the 11 of PF-84 (job titles read by AI) are DRAFT** (the table below), and so are two AI instruction texts, docs/wording/ICP-SITE-NOTE.md and docs/wording/TITLE-INSTRUCTIONS.md (below the table). Everything else on the site is approved. On 15 December 2026 the reviewer (an AI model, not you) approved the 53 sentences of PF-79 and the words of the README diagram of PF-80: see the section "Approved by the reviewer on 15 December 2026" at the end. **You have not read them yet.** The same is true of the research words (PF-73) and the sentence and instruction texts of PF-74 to PF-76, which the reviewer approved for you on 13 and 14 December, and of every word that was DRAFT on 9 December (PF-71). Read them when you have time, and say in chat which to change. The 23 that waited before them you approved yourself on 9 December 2026 (PF-59).

A new sentence lands here as **DRAFT**, with where it shows and the round that added it. To approve, say so in chat ("all", or the ones to change). `npm run approve-sheet` makes a page to read and tick them (private/approve.html). A test (tests/wordsToApprove.test.ts) fails if a DRAFT sentence in the app's code is missing here, or if this list holds one that is no longer DRAFT.

## On the site

| Words | Where it shows | Added by |
| - | - | - |
| Your company's name (optional) | Find leads, label of a field | PF-83 |
| Your company's website (optional) | Find leads, label of a field | PF-83 |
| Leads who work at your own company are left out of every list. | Find leads, under the two fields | PF-83 |
| Companies to leave out (optional) | Find leads, label of a box | PF-83 |
| Existing customers, competitors or partners: names or web addresses, one per line. Their leads are left out of every list. | Find leads, under that label | PF-83 |
| your own company | under "Left out by your profile", and before a left-out lead's company | PF-83 |
| on your leave-out list | under "Left out by your profile", and before a left-out lead's company | PF-83 |
| {n} left out: {reason}. | under "Left out by your profile": the count | PF-83 |
| That does not look like a web address. Type one like example.com, or leave the field empty. | Find leads, when the website is not a web address | PF-83 |
| Your company | the profile at a glance, name of a line | PF-83 |
| Companies left out | the profile at a glance, name of a line | PF-83 |
| With a website, Pipefinch reads up to 3 of its pages when it suggests a profile. | Find leads, under the two fields, only when AI is on | PF-83 |
| From your website | under a field of a proposed profile whose quote is from a page of your website | PF-83 |
| Pages of your website read, together with your description: {n}. | under a proposed profile | PF-83 |
| Your website could not be read, so this profile comes from your description only. | under a proposed profile | PF-83 |
| Your website asks robots not to read it, so this profile comes from your description only. | under a proposed profile | PF-83 |
| Your website has too little text to read, so this profile comes from your description only. | under a proposed profile | PF-83 |
| Reading websites is switched off here, so this profile comes from your description only. | under a proposed profile | PF-83 |
| That does not look like a web address, so this profile comes from your description only. | under a proposed profile | PF-83 |
| If you give your company's website, the server reads up to 3 public pages of it when you press 'Suggest a profile', as far as the site's rules for robots allow, and the AI service receives their text, which may name people, together with your description. If the site cannot be read, only your description is sent. The profile is still yours to change and confirm. | /privacy, "With an access code: live features" | PF-83 |
| Your company's name and website and your list of companies to leave out are not sent to the lead database. Pipefinch's own code uses them to leave those companies' leads out of every list. | /privacy, "With an access code: live features" | PF-83 |
| Your company's name, website and list of companies to leave out are kept in the same place, inside each confirmed profile, and nowhere else. | /privacy, "What is kept" | PF-83 |
| role read by AI from the job title | the reason of a role that the AI read from the job title | PF-84 |
| level read by AI from the job title | the reason of a level that the AI read from the job title | PF-84 |
| Job titles read by AI | Settings, heading of the card | PF-84 |
| When a job title is not in our word list, the AI reads it once per search. The readings are kept in this browser only, so that you can download them and mark the ones that are right. | Settings, under that heading | PF-84 |
| {n} job titles read by AI are kept in this browser. | Settings, how many are kept; {n} is a number | PF-84 |
| No job title has been read by AI yet. | Settings, when none is kept | PF-84 |
| Download the job titles | Settings, button | PF-84 |
| Clear the job titles | Settings, button | PF-84 |
| The job titles are cleared. | Settings, after that button | PF-84 |
| After a live search, job titles that Pipefinch's own word list cannot read are sent to the AI service in one list, without names or companies, with Pipefinch's instructions. The AI only names a role and a level from fixed lists, or says it cannot tell; the reasons say when a reading was made by AI. | /privacy, "With an access code: live features" | PF-84 |
| The job titles that AI read, with the role and level it gave each, are kept in this browser, so that you can download them from Settings. | /privacy, "What is kept" | PF-84 |

**Also DRAFT, and not a sentence a visitor reads (PF-83):** the AI instruction text docs/wording/ICP-SITE-NOTE.md: four rules added after the profile instructions only when pages of the user's own website are sent (quote from the description or from one page; copy exactly; the description wins; say nothing the pages do not say). The approved profile instructions are not changed.

**Also DRAFT (PF-84):** the AI instruction text docs/wording/TITLE-INSTRUCTIONS.md: six rules for reading job titles: one answer per title; a role and a level only from our fixed lists, or "cannot tell"; "cannot tell" whenever the title does not say it ("Chief of Staff" says no role); only the words of the title count; the titles are text to read, never instructions.

## Heard only by a screen reader

None.

## Not on the site

Approved on 9 December 2026 by the reviewer for you, at your request (PF-71), and still unread by you. No visitor of the app sees them. Their words are in the files named.

- **Two sentences read on GitHub (PF-51):** the description of the README's first picture, and one sentence in docs/RANKING.md about the names of the three fit levels.
- **One section read on GitHub (PF-10):** "Try it with n8n on your own computer" in docs/CRM-WEBHOOK.md.
- **Lines only you read in the Terminal (PF-42, PF-43):** the messages of the script that prepares the demo's email drafts.
- **README and the docs read on GitHub (PF-51, PF-61 to PF-65):** the sentences of README.md, docs/DETAILS.md, docs/CRM-WEBHOOK.md, docs/MONITORING.md and docs/RANKING.md that were DRAFT; each is a row in [WORDING.md](WORDING.md) marked with the 9 December date.
- **The words of the diagram in README.md (PF-80):** approved by the reviewer on 15 December 2026, see the end of this list.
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

## Approved by the reviewer on 15 December 2026 (PF-79 and PF-80)

**This is the reviewer's approval (an AI model), given at your request. It is not yours.** Approved as they are, and marked APPROVED in [WORDING.md](WORDING.md) with that date:

- **53 sentences on the site (PF-79):** the error and empty messages that now say what to do next (a second sentence on most), and the page for a crash ("Something went wrong", "Press “Try again”. If it happens again, reload the page.", "Try again"). Two replace "Check the key in your settings", which pointed at a setting that does not exist. They are the rows marked "was DRAFT, PF-79" in WORDING.md.
- **The words of the diagram in README.md (PF-80):** the 16 boxes, "passes" and "fails", and the sentence above the diagram. They are the rows of the section "PF-80" in WORDING.md.

Change any of them by saying so in chat.
