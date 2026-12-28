# Words to approve

**Approved on 17 December 2026 by the reviewer (PF-100b): the size note and the list of job-title words that name other work (last section).** **Also DRAFT (PF-97, 16 December 2026): the 19 sentences of the first table below, the AI instruction text docs/wording/EMAIL-INSTRUCTIONS.md (reworded) and the template's new line (see the last section).** **Waiting (PF-96, 16 December 2026): the two sentences under "On the site" below.** **Also DRAFT (PF-95, 16 December 2026):** the README bullet about the meaning-check run (last section). Also DRAFT, and not sentences in the app: the two renamed column headers of the Pipedrive file and the first part of the README bullet "Not tried yet" (both rows are in [WORDING.md](WORDING.md), marked DRAFT (PF-96)). On 16 December 2026 the reviewer (an AI model, not you) approved, at your request, the eight sentences of PF-86 and PF-87, the two README bullets of PF-89 and the instruction text of PF-88: see the section "Approved by the reviewer on 16 December 2026" at the end. Approved earlier: the 22 sentences of PF-83 (your own company) and its instruction text docs/wording/ICP-SITE-NOTE.md, and the two changed rules of docs/wording/RESEARCH-INSTRUCTIONS.md (PF-85), were approved by the reviewer on 15 December 2026 (see the last section), as were the 11 sentences of PF-84 and its instruction text. Everything else on the site is approved. On 15 December 2026 the reviewer (an AI model, not you) approved the 53 sentences of PF-79 and the words of the README diagram of PF-80: see the section "Approved by the reviewer on 15 December 2026" at the end. **You have not read them yet.** The same is true of the research words (PF-73) and the sentence and instruction texts of PF-74 to PF-76, which the reviewer approved for you on 13 and 14 December, and of every word that was DRAFT on 9 December (PF-71). Read them when you have time, and say in chat which to change. The 23 that waited before them you approved yourself on 9 December 2026 (PF-59).

A new sentence lands here as **DRAFT**, with where it shows and the round that added it. To approve, say so in chat ("all", or the ones to change). `npm run approve-sheet` makes a page to read and tick them (private/approve.html). A test (tests/wordsToApprove.test.ts) fails if a DRAFT sentence in the app's code is missing here, or if this list holds one that is no longer DRAFT.

## On the site

| Words | Where it shows | Added by |
| - | - | - |
| HubSpot: choose “Contacts and Companies”, in one file. The contacts-only quick import leaves out the company columns. | the Export menu on Leads and on Outreach, under the two buttons, first line | PF-96 |
| Pipedrive: map Industry, job title and LinkedIn by hand, to text fields of your own. Pipedrive has no field that takes them as they are. | the Export menu on Leads and on Outreach, under the two buttons, second line | PF-96 |
| If you have pressed 'Research this company' for that lead, the first reason to call that it found, in the company's own words from its website, goes with the draft request too. | /privacy, "With an access code: live features" | PF-97 |
| On the outreach board ({total} in all lists) | Leads page, fourth number card, where the board holds leads of other lists | PF-97 |
| It does not use the reason found on the company’s website. | the reason a draft is refused when it ignores the reason found on the company's website | PF-97 |
| First name | the plain name of the record's field `person.firstName` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Last name | the plain name of the record's field `person.lastName` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Job title | the plain name of the record's field `person.jobTitle` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Role | the plain name of the record's field `person.role` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Level | the plain name of the record's field `person.levels` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Person on LinkedIn | the plain name of the record's field `person.linkedinUrl` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Started in this role | the plain name of the record's field `person.startedInRole` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Company website | the plain name of the record's field `company.domain` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Company HQ city | the plain name of the record's field `company.hqCity` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Company on LinkedIn | the plain name of the record's field `company.linkedinUrl` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Job start date | the plain name of the record's field `jobStartDate` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Last verified | the plain name of the record's field `lastVerified` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Email address | the plain name of the record's field `email.address` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Email status | the plain name of the record's field `email.status` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Email source | the plain name of the record's field `email.source` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Where the record comes from | the plain name of the record's field `source` (lead's panel, a draft's facts, "Show the record") | PF-97 |
| Your file is read in this browser and is not uploaded. Once ranked, its leads are saved in this browser until you delete them in Saved lists, so anyone using this browser can see them. Without an access code, a draft for one of them is made in this browser and nothing is sent for it. | app/wording.ts, UI.importNote | PF-106 |
| Needed: a name (Full Name, or First Name and Last Name) and a Company. German names such as Vorname, Nachname, Firma, Funktion, Branche and Mitarbeiter are read too. | app/wording.ts, UI.importColumnsNeeded | PF-106 |
| A plain Country, Land or City column is not read by itself: in most files it says where the person lives. For a country column the page asks you. | app/wording.ts, UI.importColumnsCountry | PF-106 |
| Drop your file here, or choose it. | app/wording.ts, UI.importDrop | PF-106 |
| CSV, up to 2 MB. From Excel: File, Save as, CSV UTF-8. | app/wording.ts, UI.importFormats | PF-106 |
| File read: {name} | app/wording.ts, UI.importChosen | PF-106 |
| This is an Excel workbook, not a CSV file. In Excel choose File, Save as, CSV UTF-8, then choose that file here. | app/wording.ts, UI.importExcel | PF-106 |
| This is not a CSV file. Export your list as CSV, then choose that file. | app/wording.ts, UI.importNotCsv | PF-106 |
| Your columns, and what each is read as | app/wording.ts, UI.importColumnsYours | PF-106 |
| Not in my file | app/wording.ts, UI.importNotInFile | PF-106 |
| {column} (for example: {value}) | app/wording.ts, UI.importExample | PF-106 |
| Is the column “{column}” the country where the company is? It is not read until you say so. | app/wording.ts, UI.importAsk | PF-106 |
| Yes, the company's country | app/wording.ts, UI.importAskYes | PF-106 |
| No, leave it out | app/wording.ts, UI.importAskNo | PF-106 |
| Read as | app/wording.ts, UI.importReadAs | PF-106 |
| “{from}” as {to} ({count}) | app/wording.ts, UI.importReadAsOne | PF-106 |
| Could not be judged, so these count as not stated | app/wording.ts, UI.importNotRead | PF-106 |
| {field} “{from}” ({count}) | app/wording.ts, UI.importNotReadOne | PF-106 |
| {count} people appear more than once (for example rows {rows}). All rows are kept: check before you write twice. | app/wording.ts, UI.importRepeats | PF-106 |
| Show the skipped rows | app/wording.ts, UI.importSkippedShow | PF-106 |
| Confirm profile and rank my list | app/wording.ts, UI.confirmForList | PF-106 |
| Before you write to anyone on your list, check that you may. In Germany cold email can need prior consent. | app/wording.ts, UI.importConsent | PF-106 |
| Full name | app/wording.ts, UI.fieldFullName | PF-106 |
| Company country | app/wording.ts, UI.fieldCountry | PF-106 |
| No column with a person's name was found. Choose it under “Your columns”, or add a Full Name column to the file. | lib/csv/messages.ts, IMPORT_MESSAGES.no_name_column | PF-106 |
| No column with a company name was found. Choose it under “Your columns”, or add a Company column to the file. | lib/csv/messages.ts, IMPORT_MESSAGES.no_company_column | PF-106 |
| A CSV file you load is read in your browser and is not uploaded. Without an access code, a draft for one of its leads is made in your browser and nothing is sent for it. Asking for an email address or company research for one of its leads, or for a draft with a code, sends that lead's details to Pipefinch's server. | app/privacy/text.ts, the public demo (replaces the CSV line) | PF-106 |
| This is taking longer than usual. Wait, or reload the page and try again. | app/wording.ts, UI.slowAnswer | PF-106 |
| No connection. Stay on this page: a link may not open until you are back online. | app/wording.ts, UI.offline | PF-106 |
| The box is full. Anything after 2,000 characters was left out. | app/wording.ts, UI.descriptionFull | PF-106 |
| Only the first {max} entries are used. {n} more are not: shorten the list. | app/wording.ts, UI.leaveOutOver | PF-106 |
| {n} lines are not used: each needs 2 to 100 characters. | app/wording.ts, UI.leaveOutWrongLength | PF-106 |
| and {n} more | app/wording.ts, UI.andMore | PF-106 |
| Already on the outreach board. | app/wording.ts, UI.alreadyOnOutreach | PF-106 |
| More (optional): your company, companies to leave out, industries | app/wording.ts, UI.moreSummary | PF-106 |
| Optional, up to 5. They are put into the profile form. | app/wording.ts, UI.knownIndustriesNoteNoAi | PF-106 |
| Your text names none. | app/wording.ts, UI.noneNamed | PF-106 |
| What you type on Find leads is also kept in this browser for the open tab, so that a reload does not lose it. Closing the tab removes it. | app/privacy/text.ts, what is kept | PF-106 |
| Export picked | app/wording.ts, UI.download | PF-106 |
| Research score: {score} out of 10 | app/wording.ts, UI.researchScore | PF-106 |
| Misses: {points} | app/wording.ts, UI.rowMisses | PF-106 |
| Unknown: {points} | app/wording.ts, UI.rowUnknown | PF-106 |
| All match | app/wording.ts, UI.rowAll | PF-106 |
| New in role | app/wording.ts, UI.rowNew | PF-106 |
| size | app/wording.ts, UI.shortSize | PF-106 |
| role | app/wording.ts, UI.shortRole | PF-106 |
| level | app/wording.ts, UI.shortLevel | PF-106 |
| Order: fit first, then new in role, points matched, newest check date, name. | app/wording.ts, UI.orderNote | PF-106 |
| You asked for {point}: {values}. | app/wording.ts, UI.askedFor | PF-106 |
| Strong: every point matches. Medium: the role matches and only one other point is missed or unknown. Otherwise Low. | app/wording.ts, UI.fitRule | PF-106 |
| Show only: {what} | app/wording.ts, UI.showOnly | PF-106 |
| Not the fit above: up to 7 points for the profile, up to 3 for reasons to call found on the website. | app/wording.ts, UI.researchScoreNote | PF-106 |
| Made in your browser from this lead's details. Nothing is sent. | app/wording.ts, UI.draftNoticeOwn | PF-106 |
| Your own list | app/wording.ts, UI.ownBadge | PF-106 |
| Your list | app/wording.ts, UI.ownBadgeShort | PF-106 |
| Demo | app/wording.ts, UI.demoBadgeShort | PF-106 |
| Country not stated | app/wording.ts, UI.countryNotStated | PF-106 |
| Search name or company | app/wording.ts, UI.searchList | PF-106 |
| See your ranked list ({count}) | app/wording.ts, UI.seeRanked | PF-106 |
| The files you ranked earlier are in | app/wording.ts, UI.importSavedEarlier | PF-106 |
| Download the skipped rows (CSV) | app/wording.ts, UI.importSkippedDownload | PF-106 |
| None of the invented demo leads fit this profile. Rank your own list instead, or try an example. | app/wording.ts, UI.noDemoFit | PF-106 |
| Missed most often: {point} ({count} of {total}). Loosen it on Find leads to see more. | app/wording.ts, UI.missedMost | PF-106 |
| Too many requests from your connection. Wait a minute, then try again. | lib/search/messages.ts, APP_MESSAGES.too_many_requests | PF-106 |
| Say what you sell, confirm the customer you want, and get a ranked list of leads with a reason for each. | app/wording.ts, UI.describeHome | PF-106 |
| Describe your business or start from an example, and check the customer profile your leads are ranked against. | app/wording.ts, UI.describeFind | PF-106 |
| Ranked leads, each with the points it matches and misses. Export them for HubSpot or Pipedrive. | app/wording.ts, UI.describeLeads | PF-106 |
| The profiles, ranked lists and drafts saved in this browser. | app/wording.ts, UI.describeSaved | PF-106 |
| The leads you picked, with where each stands. Kept in this browser. | app/wording.ts, UI.describeOutreach | PF-106 |
| Rank your own CSV list against a customer profile. The file is read in your browser and is not uploaded. | app/wording.ts, UI.describeImport | PF-106 |
| Your sign-off name, the theme, your CRM webhook, and deleting what this browser keeps. | app/wording.ts, UI.describeSettings | PF-106 |
| What Pipefinch could cost. Nothing is sold here. | app/wording.ts, UI.describePlans | PF-106 |
| When you press 'Confirm profile and find leads', People Data Labs receives the filters of your confirmed profile (industries, company sizes, headquarters countries, buyer roles and levels, and what to leave out) and the number of leads asked for, at most 5. It does not receive your description. | app/privacy/text.ts, with an access code | PF-106 |
| When you press 'Suggest my customer profile', Groq receives your business description. When you press 'Draft first email', the AI service receives the lead's name, job title, role, level, company name, size, industry and headquarters, with your description, your buyers and the language. | app/privacy/text.ts, with an access code | PF-106 |
| If you give your company's website, the server reads up to 3 public pages of it when you press 'Suggest my customer profile', as far as the site's rules for robots allow, and the AI service receives their text, which may name people, together with your description. If the site cannot be read, only your description is sent. The profile is still yours to change and confirm. | app/privacy/text.ts, with an access code | PF-106 |
| Already have a list? | app/wording.ts, UI.ownHeading | PF-107 |
| A CSV from a trade fair, your CRM or an old customer file is ranked against the customer you describe, with a reason on every line. | app/wording.ts, UI.ownText | PF-107 |
| Your browser reads the file; it is not uploaded. No code is needed. | app/wording.ts, UI.ownPrivacy | PF-107 |
| Case study: how Pipefinch was built | app/wording.ts, UI.ownCaseStudy | PF-107 |
| Five points are checked: industry, company size, country, buyer role and buyer level. | app/wording.ts, UI.rulePoints | PF-107 |
| Steps | app/wording.ts, UI.importStepsName | PF-107 |
| Choose your file | app/wording.ts, UI.importStepFile | PF-107 |
| Say who you sell to | app/wording.ts, UI.importStepWho | PF-107 |
| Get your ranked list | app/wording.ts, UI.importStepList | PF-107 |
| Saved in this browser: the first {max} of {count}. Export the list to keep all of it. | app/wording.ts, UI.importSavedFirst | PF-107 |
| the first {count} kept | app/wording.ts, UI.savedOnly | PF-107 |
| First say who you sell to: fill in the profile yourself, or start from an example. Then confirm it, and your list is ranked. | app/wording.ts, UI.forListLine | PF-107 |
| Show {count} more ({left} left) | app/wording.ts, UI.showMore | PF-107 |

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
- **Two README bullets in "Status and limits" (PF-89):** approved by the reviewer on 16 December 2026 (see the last section).
- **The AI instruction text docs/wording/MEANING-INSTRUCTIONS.md (PF-88):** approved by the reviewer on 16 December 2026. It is used only when the setting MEANING_CHECK_ENABLED is exactly true, which it is not, and that stays so until the PF-88 run passes (see the last section).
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

## Approved by the reviewer on 16 December 2026 (PF-86, PF-87, PF-88 and PF-89)

**This is the reviewer's approval (an AI model), given at your request. It is not yours.** Approved, and marked APPROVED in [WORDING.md](WORDING.md) with that date:

- **The eight sentences on the site (PF-86 six, PF-87 two),** as written: the line after a download ("Downloaded {file}. Leads in it: {count}."), the link to the profile on a phone, the demo's note on the first page, the "AI is off on this demo" sentence, the two sentences under a draft that has no sign-off name, and the two "Leads without an email address" sentences for HubSpot and Pipedrive.
- **README, "Status and limits", the bullet about research (PF-89),** with the reviewer's own wording: "Research has had little real use. It was tried on eleven companies from my own computer, not yet on the live site: two refused automated readers and nine were read. In the latest paid run (15 December 2026), all six companies gave three or more reasons to call that passed the quote check; one doubtful line was ruled supported by my AI reviewer."
- **README, the last bullet (the test counts),** as written.
- **The AI instruction text docs/wording/MEANING-INSTRUCTIONS.md (PF-88),** as written. The setting MEANING_CHECK_ENABLED stays off until the PF-88 run passes: 18 of 20 or better, and no false "supports".

Change any of them by saying so in chat.

## Waiting for approval (PF-97, 16 December 2026)

- **The AI instruction text docs/wording/EMAIL-INSTRUCTIONS.md (DRAFT).** Eight rules are new or reworded: greet by first name in English; open with the reason the research found on the company's website, say it comes from there and add nothing to it; one sentence that links it to the offer; under 90 words. The other rules are as you approved them on 7 December 2026. It changes what a code holder's AI draft says; the demo's AI is off.
- **The template's new first line (DRAFT):** with a reason, a draft made by code opens "Your website says: “…”" (German: "Auf Ihrer Website steht: „…“"), the company's own words; an English template greets by first name.
- **The 19 sentences** of the table "On the site": the plain names of the record's fields, the outreach card's "in all lists" and the refusal when a draft ignores the reason.
- **Approved by the reviewer, not by you:** the footer line "Built by Chinmay Kashyap · Read the case study" and the access-code line "The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com." (both 16 December 2026, at your request).

## Waiting for you or the reviewer (PF-95, 16 December 2026)

- **README, "Status and limits", one new bullet (DRAFT):** "A meaning check was run once, and it is off on the live site. On 16 December 2026 a second AI model (Claude Haiku 5.5) judged 20 sentence-and-quote pairs I wrote by hand, 10 that support and 10 that do not: 19 of 20 right, none of the 10 non-supporting pairs wrongly accepted, and one true pair rejected. That is one run on a small set, not proof that it works on real companies." It sits beside the bullet "A quote is not full proof", which is still true while the check is off.

Change it by saying so in chat.

## Waiting for approval (PF-99, 17 December 2026)

- **README.md, four additions (DRAFT):** a bullet about the new first email (it starts from the company's own words and greets by first name; the AI path is untried), the section "Demo or real run" (a five-row table and two sentences), a limits bullet "The new email instructions are untried", and a bullet with the test counts of 17 December. The two approved lines (the access code, "Still being built") are not among them. Rows: docs/WORDING.md, section PF-99.

Change any of them by saying so in chat.


## Approved by the reviewer on 17 December 2026 (PF-100b)

**This is the reviewer's approval (an AI model), given at your request. It is not yours.** Approved, and marked APPROVED in [WORDING.md](WORDING.md) with that date:

- **The note under a suggested profile, when the words a size rests on count places:** "Company size left open: “{words}” counts places, not employees. Choose a size yourself."
- **The list of job-title words that mean other work** (`OTHER_FUNCTION_PHRASES` in lib/ranking/titleRules.ts, printed in docs/RANKING.md): corporate development, business development, strategy, administrative, administration, corporate affairs, investor relations, communications, public relations, treasury, tax, real estate.

Change any of them by saying so in chat.

## Approved by the reviewer on 17 December 2026 (PF-101)

**This is the reviewer's approval (an AI model), given at your request. It is not yours.** Approved, and marked APPROVED in [WORDING.md](WORDING.md) with that date:

- **The sentence about where to get the code,** said everywhere the code is asked for: "Needs an access code. Ask for one at contact@chinmaykashyap.com." (no word about a CV), and the six messages that end with it.
- **The one note under the two buttons on the first page:** "The demo uses invented people and companies and needs no code. Finding real leads needs an access code. Ask for one at contact@chinmaykashyap.com."
- **Two README sentences** that changed with it ("Researching a real company is a live feature." and "Real search, email lookup, company research and AI drafts are live features. I give the code to people I choose.").

Change any of them by saying so in chat.
