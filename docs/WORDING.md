# Wording

Every sentence a user can read, and every instruction text given to an AI, is a **DRAFT** until the owner approves it. Approval is one dated line in docs/DECISIONS.md; then mark the row APPROVED here.

`tests/repoRules.test.ts` fails when a sentence in the code is missing from this list.

## The frame of the app (app/Shell.tsx, app/TopBar.tsx, app/ThemeSwitch.tsx, app/Footer.tsx, app/wording.ts)

On every screen but the first page: a sidebar (a drawer on a phone), a top bar with the screen's title, and the footer.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | name of the sidebar's links, for screen readers | Main |
| APPROVED (2026-12-04) | the name | Pipefinch |
| APPROVED (2026-12-04) | sidebar links, also the screens' headings and top-bar actions | "Find leads", "Leads", "Saved lists", "Import CSV", "Settings", "Privacy" |
| APPROVED (2026-12-04) | badge at the bottom of the sidebar while no live data is switched on | Demo data |
| APPROVED (2026-12-04) | name of the phone's drawer, for screen readers | Menu |
| APPROVED (2026-12-04) | phone menu button, and the button that closes the drawer (screen readers) | "Open menu", "Close menu" |
| APPROVED (2026-12-04) | button that closes a lead's panel (screen readers) | Close |
| APPROVED (2026-12-04) | theme list, and its name | "Theme", "System", "Light", "Dark" |
| APPROVED (2026-12-04) | theme button in the top bar ({theme} is the present choice) | Change theme (now: {theme}) |
| APPROVED (2026-12-04) | name of the footer's links, for screen readers | Footer |
| APPROVED (2026-12-04) | footer link | Privacy |
| APPROVED (2026-12-05) | footer link, to /plans (PF-25) | Plans |
| APPROVED (2026-12-05) | sidebar link, also the screen's heading, to /outreach (PF-26) | Outreach |
| APPROVED (2026-12-04) | link after each short line about what a button sends, to /privacy | What is sent? |

## The leads page and a lead's panel (/results, app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | default tab title | Pipefinch — demo mode |
| APPROVED (2026-12-04) | description | A B2B sales workspace. This version shows invented demo data only. |
| APPROVED (2026-12-04) | tab title | Pipefinch — leads |
| APPROVED (2026-12-04) | page heading | Leads |
| APPROVED (2026-12-04) | notice | Every person and company below is invented. No lead database is searched and no email is sent. |
| APPROVED (2026-12-04) | profile heading, the example list | Example profile (fixed for this demo) |
| APPROVED (2026-12-04) | profile heading, a searched list | Your confirmed profile |
| APPROVED (2026-12-04) | profile row | Industries |
| APPROVED (2026-12-04) | profile row | Company size |
| APPROVED (2026-12-04) | profile row | Company HQ country |
| APPROVED (2026-12-04) | profile row | Buyers |
| APPROVED (2026-12-04) | profile row | Left out: job titles containing |
| APPROVED (2026-12-04) | rule heading, opens the rule | How fit is decided |
| APPROVED (2026-12-08, the owner's choice of "Strong", PF-51; was "High") | rule | Strong: every point is met. |
| APPROVED (2026-12-06, the reviewer; PF-35, replaces the sentence approved on 2026-12-04, which ended "A known buyer level that is not asked for is always Low.") | rule | Medium: the buyer role is met, and exactly one other point is not met or has no evidence. A known buyer level below the levels asked is always Low. |
| APPROVED (2026-12-04) | rule | Low: everything else. |
| APPROVED (2026-12-04) | rule | “No evidence” means the record does not say. It never counts as met. |
| APPROVED (2026-12-04) | table name, demo leads | Demo leads (invented) |
| APPROVED (2026-12-04) | table name, live data (not reachable from the public demo) | Leads |
| APPROVED (2026-12-04) | heading under the table | Left out by the example profile |
| APPROVED (2026-12-04) | name of the filters, for screen readers, and the filters | "Filters", "Fit", "Country", "Industry" |
| APPROVED (2026-12-04) | a filter that shows everything | All |
| APPROVED (2026-12-04) | how many the filters show | {shown} of {total} leads |
| REPLACED (PF-79: a next step added) | nothing passes | No lead passes these filters. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | nothing passes | No lead passes these filters. Set a filter back to “All”. |
| APPROVED (2026-12-04) | columns | "Select", "Name", "Company", "Industry", "Size", "Country", "Fit" |
| APPROVED (2026-12-04) | tick box over the column (screen readers) | Select all shown leads |
| APPROVED (2026-12-04) | tick box of a row, followed by the person's name (screen readers) | Select |
| APPROVED (2026-12-08, the owner, PF-51; was "High") | fit badge in the table, and in the fit filter | "Strong", "Medium", "Low" |
| APPROVED (2026-12-08, the owner, PF-51; was "High fit") | fit badge in the panel | "Strong fit", "Medium fit", "Low fit" |
| APPROVED (2026-12-04) | name of the panel, for screen readers | Lead details |
| APPROVED (2026-12-04) | headings in the panel | "Person", "Company", "Why this fit" |
| APPROVED (2026-12-04) | a reason's point | "Industry", "Company size", "Company HQ country", "Buyer role", "Buyer level" |
| APPROVED (2026-12-04) | a reason that is met | {point} matches: {value} |
| APPROVED (2026-12-04) | a reason that is not met | {point} does not match: {value} |
| APPROVED (2026-12-04) | a reason where the record is silent | {point}: the record does not say |
| APPROVED (2026-12-04, reworded by the owner) | a reason where the record's value proves nothing | {point}: cannot be judged from “{value}” |
| APPROVED (2026-12-04) | after a reason read from the title, in brackets | "from job title" |
| APPROVED (2026-12-04) | reason, with a profile that accepts any industry | Any industry is accepted |
| APPROVED (2026-12-04) | reason, with a buyer without a role | Any role is accepted at this level |
| APPROVED (2026-12-04) | missing value (lib/leads/display.ts) | Not stated |
| APPROVED (2026-12-04) | size (lib/leads/display.ts) | "1–10 people", "1,001–5,000 people", "10,001+ people" |
| APPROVED (2026-12-04) | nothing to show, after a profile was changed or deleted | No list yet |
| APPROVED (2026-12-04) | under that | Confirm a customer profile and its ranked leads appear here. |

A reason in the panel reads "Industry matches: computer software", and under it the field name of the lead record as it is: "company.industry = computer software". A reason read from the title reads "Buyer level matches: Vertriebsleiter (from job title)" over "person.jobTitle = Vertriebsleiter".

## Find leads (/start, app/wording.ts)

Role, level and industry values are shown as our lists write them (an underscore becomes a space). The "demo leads" notice above a searched list is the leads page's notice followed by "demo caveat", or by "demo leads of an example" when an example's description was used. /profile now leads here.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | tab title | Pipefinch — find leads |
| APPROVED (2026-12-04) | page heading | Find leads |
| APPROVED (2026-12-04) | in the empty right column | Your customer profile appears here. Suggest it from your description, choose an example, or fill it in yourself. |
| APPROVED (2026-12-06, the reviewer; PF-36) | in the empty right column, when the server has AI off (the sentence above stays when AI is on) | Choose an example, or fill it in yourself. |
| APPROVED (2026-12-04) | text box label | What does your business sell, and to whom? |
| APPROVED (2026-12-04) | counter, after the numbers | "characters" |
| APPROVED (2026-12-04) | example menu | Try an example |
| APPROVED (2026-12-04) | example menu, first entry | Choose an example |
| REPLACED (PF-68: Groq is explained, and the note stands under the box) | **by the suggest button: what is sent** | Sends your text to Pipefinch's server, and to Groq if AI is on. Leave out names and contact details. |
| APPROVED (2026-12-04) | button | Suggest my customer profile |
| APPROVED (2026-12-04) | button while waiting | Suggesting a profile… |
| APPROVED (2026-12-04) | list under "AI is switched off" | Examples you can try |
| APPROVED (2026-12-04) | demo examples in the menu (lib/demo/examples.ts, PF-8) | "Sample Dispatch (United States)", "Example Chill (United Kingdom)", "Demo Ledger (India)", "Exempel Mätning (Sweden)", "Muster Sensorik (Germany)", with their invented descriptions |
| APPROVED (2026-12-04) | no answer from the server | The server could not be reached. Try again. |
| APPROVED (2026-12-04) | heading | Check and change the profile |
| APPROVED (2026-12-04) | screen readers only | A profile is ready to check. |
| APPROVED (2026-12-04) | where a profile came from | Suggested by AI from your text. Check every field before you confirm. |
| APPROVED (2026-12-04) | where a profile came from | A fixed example profile, written by hand. No AI was used. |
| APPROVED (2026-12-04) | before the notes (the AI's remarks, and what Pipefinch left out) | Notes |
| APPROVED (2026-12-04) | before a quote | From the text |
| APPROVED (2026-12-04) | field without a quote | not enough information |
| APPROVED (2026-12-04) | field name | Never sell to these industries |
| APPROVED (2026-12-04) | tick box | Any industry |
| APPROVED (2026-12-04) | empty field | Nothing chosen |
| APPROVED (2026-12-04) | buyer without a level | No level chosen: any level |
| REMOVED (PF-49) | field name | Levels |
| APPROVED (2026-12-04) | button ("Add" removed in PF-49: choosing adds) | "Remove" |
| APPROVED (2026-12-04) | lists ("Add a buyer role" and "Add a level" replaced in PF-49) | "Add an industry", "Add a company size", "Add a country", "Add an industry to leave out" |
| REMOVED (PF-49) | screen readers only, before a number | "Buyer" |
| APPROVED (2026-12-04) | **by the confirm button: what is sent** | Sends the profile, not your text, to Pipefinch's server. Saved in this browser. |
| APPROVED (2026-12-04) | button, in the bar at the bottom | Confirm profile and find leads |
| APPROVED (2026-12-04) | button while waiting | Searching… |
| APPROVED (2026-12-04) | before the empty fields | Fill these before you confirm |
| APPROVED (2026-12-04) | demo caveat | The demo leads were not made for your profile, so many may fit poorly. |
| APPROVED (2026-12-04) | demo leads of an example | These demo leads were invented to go with the example you chose. |
| APPROVED (2026-12-04) | heading under a searched table | Left out by your profile |
| APPROVED (2026-12-04) | a buyer without a role: its name in the profile | any role (owners and top managers) |
| REPLACED (PF-49: now "Owner or C-level", see the PF-49 section) | a buyer without a role that has neither owner nor cxo | a buyer without a role needs the level owner or cxo |
| APPROVED (2026-12-04) | button that opens an empty profile form | Fill it in myself |
| APPROVED (2026-12-04) | where a profile came from | Filled in by you. No AI was used. |
| APPROVED (2026-12-04) | screen readers only | A form is ready to fill in. |
| APPROVED (2026-12-04) | label of the picker on the description step, and name of its chosen list | Industries you already know |
| APPROVED (2026-12-04) | under that label | Optional, up to 5. They replace the AI's industries and are not sent to the AI. |
| APPROVED (2026-12-04) | industry picker: placeholder | Type to search industries |
| REPLACED (PF-79: a next step added) | industry picker: nothing matches | No industry matches your search. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | industry picker: nothing matches | No industry matches your search. Try another word. |
| APPROVED (2026-12-04) | industry picker: the most are chosen | That is the most you can choose. Remove one to add another. |
| APPROVED (2026-12-04) | under the industries the user picked before the AI, in place of a quote | "chosen by you" |
| APPROVED (2026-12-04) | warning under both industry fields, once for each industry that is in both | You chose {industry} and also 'never sell to' {industry}. Leads in {industry} will be left out. |

The industry picker's labels in the profile form are "Add an industry" and "Add an industry to leave out", listed above.

### Industry groups (lib/leads/industryGroups.ts)

Pipefinch's own headings over the lead database's 147 industry names, shown in the picker while the search box is empty.

| Status | Group |
| - | - |
| APPROVED (2026-12-04) | Health |
| APPROVED (2026-12-04) | Finance and insurance |
| APPROVED (2026-12-04) | Industry and manufacturing |
| APPROVED (2026-12-04) | Transport and logistics |
| APPROVED (2026-12-04) | Food, drink and hospitality |
| APPROVED (2026-12-04) | Technology and media |
| APPROVED (2026-12-04) | Retail and consumer |
| APPROVED (2026-12-04) | Public sector and education |
| APPROVED (2026-12-04) | Professional services |
| APPROVED (2026-12-04) | Energy, farming and materials |
| APPROVED (2026-12-04) | Arts, sport and leisure |

## Working screens: Owner mode (app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | heading, opens the field | Owner mode |
| APPROVED (2026-12-04) | field name | Access code |
| APPROVED (2026-12-04) | under the field | Unlocks live search, email lookup and AI drafts where the server allows them. The code is kept only in this page's memory and is forgotten when you reload. |
| APPROVED (2026-12-04) | how many leads a search asks for, shown once a code is typed | Leads to ask for (a live search costs one credit per lead) |

## Working screens: picking and email lookup (app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | bar over the table while leads are ticked, its name (screen readers) | Selected leads |
| APPROVED (2026-12-04) | in that bar, after the number | selected |
| APPROVED (2026-12-04) | in that bar, when a filter hides some of them | {count} not shown by the filters |
| APPROVED (2026-12-04) | button that unticks everything | Clear |
| APPROVED (2026-12-04) | **by the button in the panel: what is sent** | Sends first name, last name and company web address to Pipefinch's server. Nothing is sent for demo leads. |
| APPROVED (2026-12-04) | button | Find email |
| APPROVED (2026-12-04) | button while waiting | Looking up… |
| APPROVED (2026-12-04) | before an address | Work email |
| APPROVED (2026-12-04) | before an address the record already has | Email in the record |
| APPROVED (2026-12-04) | after an address | verified |
| APPROVED (2026-12-04) | after an address | guessed, not verified |
| APPROVED (2026-12-04) | after an address | not checked |
| APPROVED (2026-12-04) | under a demo result | Invented demo result. No lookup was made. |
| APPROVED (2026-12-04) | link, shown when the record has a LinkedIn address | Open on LinkedIn |
| APPROVED (2026-12-04) | in place of that link for a demo lead, whose invented address does not load (PF-9) | LinkedIn: invented, no link |

## Working screens: email draft (app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-05) | **by the button in the panel: what is sent** (reworded, PF-18) | A draft prepared in advance for an invented lead is shown without sending anything. Otherwise this sends the lead's details and your description and buyers to Pipefinch's server, and to Groq if AI is on and your code is right. |
| APPROVED (2026-12-04) | field name (screen readers) | Language |
| APPROVED (2026-12-04) | choice | English |
| APPROVED (2026-12-04) | choice | German |
| APPROVED (2026-12-04) | button | Draft first email |
| APPROVED (2026-12-04) | button while waiting | Drafting… |
| APPROVED (2026-12-04) | heading, followed by the person's name | Email draft for |
| APPROVED (2026-12-04) | above an AI draft | Drafted by AI and checked by code. The checks can miss things: read it before you use it. |
| APPROVED (2026-12-05) | above a draft the AI wrote in advance for an invented demo lead; the next row's sentence follows it (reworded, PF-20) | Prepared in advance by AI for this invented lead, checked by code, and read by an AI reviewer before publishing. No AI was used just now. |
| APPROVED (2026-12-04) | after that label: the second sentence of "above an AI draft", word for word | The checks can miss things: read it before you use it. |
| APPROVED (2026-12-04) | above a template | Template made by code from the record's fields. No AI was used. |
| APPROVED (2026-12-04) | why a template | AI is switched off. |
| REPLACED (PF-79: a next step added) | why a template | A draft by AI needs the access code. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | why a template | A draft by AI needs the access code. Type it in the “Access code” box. |
| APPROVED (2026-12-04) | field name | Subject |
| APPROVED (2026-12-04) | screen readers only | Email text |
| APPROVED (2026-12-04) | list name | Facts from the record used in this draft |
| APPROVED (2026-12-04) | **on every draft** (the reviewer's sentence) | Pipefinch never sends emails. In Germany and the EU, cold email to businesses can need prior consent — check before you send. |
| APPROVED (2026-12-04) | button | Copy |
| APPROVED (2026-12-04) | after copying | Copied. |
| APPROVED (2026-12-04) | when copying is refused | Copying did not work. Select the text and copy it yourself. |

PF-18 (the owner, 2026-12-05): the proposals of docs/rounds/PF-17-REPORT.md, section D, are approved and applied: the line by the draft button above, three sentences on /privacy, one in README.md, and two lines in documents that are not part of the app.

PF-20 (the owner, 2026-12-05): the label above a draft prepared in advance now says who read it, an AI reviewer. Before: "reviewed before publishing".

## Working screens: download (app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | button in the top bar, opens the two choices | Export |
| APPROVED (2026-12-04) | over the choices, with nothing ticked | All shown leads: {count} |
| APPROVED (2026-12-04) | over the choices, with leads ticked | Selected leads: {count} |
| APPROVED (2026-12-04) | field name in the bar of selected leads (screen readers) | File for |
| APPROVED (2026-12-04) | choice | HubSpot |
| APPROVED (2026-12-04) | choice | Pipedrive |
| REPLACED (PF-106; APPROVED (2026-12-04)) | button in the bar of selected leads | Export CSV |

## Working screens: Import page (/import) (app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | tab title | Pipefinch — import |
| APPROVED (2026-12-04) | page heading | Import CSV |
| APPROVED (2026-12-04) | heading over the file field | Rank your own list |
| APPROVED (2026-12-04) | **notice: what is sent where** | Your CSV file is read in this page and is not uploaded. Once ranked, its leads are saved in this browser until you delete them in Saved lists. Finding or drafting an email for a lead sends that lead's details, as said in the lead's panel. |
| APPROVED (2026-12-04) | link to "Find leads" without a confirmed profile | Set up a customer profile |
| APPROVED (2026-12-04) | field name | CSV file |
| REPLACED (PF-79: a next step added) | file over the limit | That file is too large. The limit is 2 MB. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | file over the limit | That file is too large. The limit is 2 MB. Remove columns or split it, then choose it again. |
| REPLACED (PF-79: a next step added) | file that cannot be opened | The file could not be read. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | file that cannot be opened | The file could not be read. Save it as CSV and choose it again. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | above the table of skipped rows | Fix these rows in your file and choose it again to include them. |
| APPROVED (2026-12-04) | before the number | Leads read |
| APPROVED (2026-12-04) | before the number | Rows skipped |
| APPROVED (2026-12-04) | table name | Skipped rows |
| APPROVED (2026-12-04) | column | Row |
| APPROVED (2026-12-04) | column | Why |
| APPROVED (2026-12-04) | before the column names | Columns not used |
| APPROVED (2026-12-04) | without a confirmed profile | Confirm a customer profile first. Your imported leads are then ranked against it. |
| REPLACED (PF-79: a next step added) | when no row could be used | No leads could be read from this file. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | when no row could be used | No leads could be read from this file. Check that each row has a name and a company, then choose it again. |
| APPROVED (2026-12-04) | heading | Ranked against your confirmed profile |
| APPROVED (2026-12-04) | table name | Imported leads |
| APPROVED (2026-12-04) | screen readers only | The file has been read. |
| APPROVED (2026-12-04) | a buyer with no level chosen | any level |

## Landing page (/, app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | page title | Pipefinch — know who to sell to |
| APPROVED (2026-12-04) | **the one-line promise** | Know who to sell to this week, and why. |
| APPROVED (2026-12-04) | the line under it | Describe your business, check the customer profile, and get ranked leads with reasons you can check. |
| APPROVED (2026-12-04) | second button, to the public repository | View on GitHub |
| APPROVED (2026-12-05) | link under that button, to /plans (PF-25) | Planned prices |
| APPROVED (2026-12-04) | name of the small table beside the headline (screen readers) | Preview of the leads table |
| APPROVED (2026-12-04) | under that table | Invented leads. |
| APPROVED (2026-12-04) | heading over the three steps | How it works |
| APPROVED (2026-12-04) | step 1 | Describe your business |
| APPROVED (2026-12-04) | under step 1 | Say in two sentences what you sell, and to whom. |
| APPROVED (2026-12-04) | step 2 | Check the customer profile |
| APPROVED (2026-12-04) | under step 2 | Change anything that is wrong, then confirm it. No leads are searched before that. |
| APPROVED (2026-12-04) | step 3 | Get ranked leads and a first email |
| APPROVED (2026-12-04) | under step 3 | Each lead comes with reasons you can check against its record. Draft a first email, then send it yourself. |
| APPROVED (2026-12-04) | button | Try the demo |
| REPLACED (PF-101: new wording, see the PF-101 section) · was APPROVED (2026-12-04) | **the honest note** | The demo uses invented people and companies. No lead database is searched and no email is sent. |

Since PF-55 ("Signal") the home page also shows sentences listed elsewhere, word for word, and no new ones: the people, their job titles, companies, fit words and reasons are the example list's (app/home/people.ts); "How fit is decided" with its three rules; in the navy band "A fit for every lead with the reasons you can check" (Plans), "“No evidence” means the record does not say. It never counts as met." and "Pipefinch never sends emails. You send them yourself, from your own email."; and "Find leads" on the last button.

## Privacy page (/privacy, app/privacy/text.ts)

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | page title | Pipefinch — privacy |
| APPROVED (2026-12-04) | page heading | Privacy |
| APPROVED (2026-12-04) | page intro | Plain facts about what this version of Pipefinch does with data. |
| APPROVED (2026-12-04) | section heading | Who runs it |
| APPROVED (2026-12-04) | Who runs it | Pipefinch is a personal portfolio project by Chinmay Ramesh Kashyap. |
| APPROVED (2026-12-04) | Who runs it | Contact: chinmay@chinmaykashyap.com |
| APPROVED (2026-12-04) | section heading | The public demo |
| APPROVED (2026-12-04) | The public demo | Every person and company the demo shows is invented. |
| APPROVED (2026-12-04) | The public demo | AI and live lead search are switched off. No lead database, email service or AI is called. Pipefinch sends nothing on to any other company. |
| APPROVED (2026-12-04) | The public demo | 'Send to my CRM' is the one way leads leave for another address: your browser posts the leads you picked to the webhook address you gave, only after you confirm. Pipefinch's server takes no part in it. |
| APPROVED (2026-12-04) | The public demo (new, PF-8) | 'Send to my CRM' sends, for each lead you picked: full name, first and last name, job title, company name, company web address, company country, LinkedIn link, the reasons, and the draft if there is one. Email addresses are not sent. |
| APPROVED (2026-12-05) | The public demo (reworded, PF-18) | Some buttons send what you typed to Pipefinch's own server, which answers and does not store it: your business description when you ask for a profile, the confirmed profile when you rank leads, and one lead's details with your profile and description when you ask for an email draft that was not prepared in advance for an invented lead. |
| APPROVED (2026-12-04) | The public demo (new, PF-8) | Leave out names and contact details of people from your description. Choosing an example sends nothing. |
| APPROVED (2026-12-04) | The public demo (new, PF-8) | 'Find email' on a demo lead shows an invented result made in your browser, and nothing is sent for it. |
| REPLACED (PF-106: new wording, see the PF-106 section) · was APPROVED (2026-12-04) | The public demo | A CSV file you load is read in your browser and is not uploaded. Asking for an email address or a draft for one of its leads sends that lead's details to Pipefinch's server. |
| REPLACED (PF-40, B6) | section heading, before | Owner mode, with live features |
| APPROVED (2026-12-07, the owner; PF-40 round file, B6) | section heading | With an access code: live features |
| REPLACED (PF-40, B6) | Owner mode, before | Live features work only where they are switched on and only with the owner's access code. They are meant for the owner's own computer. |
| APPROVED (2026-12-07, the owner; docs/LIVE-FOR-CODE-PLAN.md, section 6, sentence 1) | With an access code | Live features work only where they are switched on and only with an access code that the owner has given you. Without it, this site is the demo. |
| SUPERSEDED (PF-41: now "at most 5", see the PF-41 section) | With an access code | When you press 'Search', People Data Labs receives the filters of your confirmed profile (industries, company sizes, headquarters countries, buyer roles and levels, and what to leave out) and the number of leads asked for, at most 10. It does not receive your description. |
| APPROVED (2026-12-07, the owner; plan sentence 3) | With an access code | When you press 'Find email', Hunter receives that person's first name, last name and company web address. |
| REPLACED (PF-106: the buttons' own names; APPROVED (2026-12-07, the owner; plan sentence 4)) | With an access code | When you press 'Suggest a profile', Groq receives your business description. When you press 'Draft email', the AI service receives the lead's name, job title, role, level, company name, size, industry and headquarters, with your description, your buyers and the language. |
| REPLACED (PF-40, B6; its content is in the first half of the sentence about 'Suggest a profile') | Owner mode, before | Groq, an AI service, receives your business description when a profile is suggested. |
| APPROVED (2026-12-05) | Owner mode (reworded, PF-18) | When the AI is asked for an email draft, Groq receives the lead's name, job title, role, level, company name, company size, industry and headquarters, with your business description, your buyers and the language. Pipefinch's instructions to the AI go with each request. |
| REPLACED (PF-40, B6; by the sentence about 'Search') | Owner mode, before | People Data Labs, a lead database, receives the search filters from your confirmed profile: industries, company sizes, headquarters countries, buyer roles and levels, and what to leave out, with the number of leads asked for. It does not receive your description. |
| REPLACED (PF-40, B6; by the sentence about 'Find email') | Owner mode, before | Hunter, an email service, receives one picked person's first name, last name and company web address. |
| APPROVED (2026-12-04) | Owner mode | The keys for these services are kept in the server's settings. They are never sent to your browser. |
| APPROVED (2026-12-04) | Owner mode | The access code you type is sent with your requests to Pipefinch's server and is kept only in the open page. Reloading forgets it. |
| APPROVED (2026-12-04) | section heading | What is kept |
| APPROVED (2026-12-05) | What is kept (reworded, PF-18) | Pipefinch's server stores none of your descriptions, profiles, leads or email drafts. It keeps today's count of live calls in its memory, to hold daily limits. |
| APPROVED (2026-12-04) | What is kept | If an AI call fails, the server writes one line of technical detail to its log. The code is made to leave keys, names and the text that was sent out of that line. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-61) | What is kept, after the line about a failed AI call | If a part of the site breaks, the server writes one line to its log: which part, what kind of error and where in the code. The line holds nothing that was sent. |
| APPROVED (2026-12-08, the owner; PF-48 round file, B) | What is kept (new, PF-48) | For each call to an outside service, the server writes one line to its log: which service, whether it worked, how long it took, and how many tokens or records. The line holds no name, company, email address, description, draft, access code or network address. |
| APPROVED (2026-12-08, the owner; PF-48b round file, B2) | What is kept (new, PF-48b) | It also holds which part of the site asked, the AI model, a status number, a cost estimate and a short fingerprint of Pipefinch's own instructions. |
| APPROVED (2026-12-08, the owner; PF-48 round file, B) | What is kept (new, PF-48) | Our host, Vercel, keeps these lines for 1 hour. |
| APPROVED (2026-12-04) | What is kept | The company that hosts a copy of this site may keep its own technical logs. Pipefinch's code does not control those. |
| APPROVED (2026-12-04) | What is kept | Your browser keeps, in its own storage: confirmed profiles with your description, the last ranked list of each, email drafts, a log of downloads and sends, and the webhook address you gave. Anyone who can use this browser can see them. |
| APPROVED (2026-12-04) | What is kept | A list ranked from your own CSV file, or from a live search, is saved there too, with the people in it. |
| APPROVED (2026-12-05) | What is kept (new, PF-26) | The statuses, next step dates and notes of the outreach board stay in this browser and are never sent; a CSV file you export from the board holds them. |
| APPROVED (2026-12-04) | What is kept | A light or dark theme you choose is saved there as well. |
| APPROVED (2026-12-04) | What is kept (reworded, PF-8) | You can delete one profile on the Saved lists page, or everything on the Settings page. |
| APPROVED (2026-12-04) | What is kept | The access code and the keys for other services are never saved. |
| APPROVED (2026-12-04) | What is kept | Pipefinch sets no cookies and uses no analytics. |
| APPROVED (2026-12-04) | section heading | Email |
| APPROVED (2026-12-04) | Email | Pipefinch never sends emails. You copy a draft and send it yourself. |
| REPLACED (PF-48b, B1) | Email, before | If you press 'This is wrong', your email app opens a message to us with what you chose and wrote. Nothing is sent unless you send it. |
| REPLACED (PF-60: the link has two names now) | Email (reworded, PF-48b) | Under 'This is wrong', the button 'Open in my email app' opens a message to us with what you chose and wrote, the lead's place in the list, the kind of list and short codes for its reasons. Nothing is sent unless you send it. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-60) | Email (only the links' names changed, PF-60) | Under 'Report a wrong lead' or 'Report a wrong draft', the button 'Open in my email app' opens a message to us with what you chose and wrote, the lead's place in the list, the kind of list and short codes for its reasons. Nothing is sent unless you send it. |
| APPROVED (2026-12-04) | Email | 'Open on LinkedIn' opens LinkedIn in a new tab, only when you press it. |
| APPROVED (2026-12-04) | Email (new, PF-8) | 'View on GitHub' on the first page opens GitHub, only when you press it. |

## Plans page (/plans, app/plans/text.ts) (PF-25)

How Pipefinch could earn money. Nothing is sold: no price button, no form, and the page sends nothing. The words were approved by the owner, 2026-12-05. Two differ from the round file, because it asked the page to promise nothing the code does not have: the export line names no Apollo file (there is none), and the AI email line says what happens when a draft fails the check.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-05) | tab title | Pipefinch — plans |
| APPROVED (2026-12-05) | page heading | Plans |
| APPROVED (2026-12-05) | **the top line** | Planned prices. Nothing is for sale; this page shows how Pipefinch could earn money. |
| APPROVED (2026-12-05) | first column, heading | Free (the demo) |
| APPROVED (2026-12-05) | free | Invented leads for five example countries |
| APPROVED (2026-12-05) | free | A fit for every lead with the reasons you can check |
| APPROVED (2026-12-05) | free | Prepared first emails in English and German |
| APPROVED (2026-12-05) | free | Export to CSV for HubSpot or Pipedrive |
| APPROVED (2026-12-05) | free (moved from Pro, PF-27) | Send to my CRM |
| APPROVED (2026-12-05) | free (moved from Pro, PF-27) | Saved lists |
| APPROVED (2026-12-05) | free (PF-26) | An outreach board in your browser |
| APPROVED (2026-12-05) | second column, heading | Pro, €29 per user per month (planned) |
| APPROVED (2026-12-05) | pro, first line (PF-28) | Everything in Free, and: |
| APPROVED (2026-12-05) | pro | Live lead search for your own customer profile |
| APPROVED (2026-12-05) | pro | Email lookup |
| APPROVED (2026-12-05) | pro | An AI first email for any lead, checked by code; if a draft fails the check, you get a template instead |

## Saved lists (/workspace) and saving in the browser (app/wording.ts)

A saved profile's first name is made by code from its first industry and first headquarters country, each with "+N" for the others, for example "restaurants +1 · Germany +1" ("any industry" where any will do). It has at most 48 characters; a long industry is cut with "…". The user can rename it; lists saved earlier keep their name.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | link, page heading | Saved lists |
| APPROVED (2026-12-04) | tab title | Pipefinch — saved lists |
| APPROVED (2026-12-04) | top of the page, and in Settings | Saved in this browser only. Anyone who can use this browser can see it. |
| APPROVED (2026-12-04) | for a moment, before the browser has read | Reading what this browser has saved… |
| REPLACED (PF-79: a next step added) | storage blocked | This browser does not allow saving, so nothing is kept. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | storage blocked | This browser does not allow saving, so nothing is kept. Export your list before you close this page. |
| APPROVED (2026-12-04) | nothing saved | Nothing is saved yet. Confirm a customer profile and it appears here. |
| APPROVED (2026-12-04) | link under that | Find leads |
| APPROVED (2026-12-04) | quiet note by a list or a draft | Saved in this browser. |
| REPLACED (PF-79: a next step added) | a save that failed | This could not be saved in this browser. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | a save that failed | This could not be saved in this browser. Check that this site may store data. |
| APPROVED (2026-12-04) | section heading | Saved profiles and lists |
| APPROVED (2026-12-04) | columns | "Name", "Leads", "Saved on (UTC)", "Actions" |
| APPROVED (2026-12-04) | buttons | "Open", "Rename", "Delete", "Cancel" |
| APPROVED (2026-12-04) | field name | New name |
| APPROVED (2026-12-04) | button | Save name |
| APPROVED (2026-12-05) | question before deleting a profile (reworded, PF-28) | Delete this profile with its list, drafts and outreach notes? |
| APPROVED (2026-12-04) | button | Yes, delete |
| APPROVED (2026-12-04) | heading before a profile's name | Saved profile |
| APPROVED (2026-12-04) | above an opened profile | This is now your confirmed profile: your own CSV list is ranked against it too. |
| APPROVED (2026-12-04) | section heading | Saved drafts |
| APPROVED (2026-12-04) | before a lead's name | Saved draft for |
| REPLACED (PF-79: a next step added) | no draft saved | No draft is saved yet. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | no draft saved | No draft is saved yet. Open a lead on the Leads page and press “Draft first email”. |
| APPROVED (2026-12-04) | above a saved demo list | These leads are invented. |
| APPROVED (2026-12-04) | table name of an opened list | Saved leads |
| APPROVED (2026-12-04) | above a list that was cut | Only the first 200 leads of this list were saved. |
| APPROVED (2026-12-04) | section heading | Downloads and sends |
| REPLACED (PF-79: a next step added) | nothing logged | Nothing has been downloaded or sent yet. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | nothing logged | Nothing has been downloaded or sent yet. Export leads from the Leads page and it is noted here. |
| APPROVED (2026-12-04) | columns | "Date (UTC)", "To", "Leads" |

## Outreach board (/outreach, app/outreach/, app/wording.ts) (PF-26)

The leads of the saved lists, with where each stands, a next step date and a note. All of it stays in the browser. The page's heading is the sidebar word "Outreach". It also uses words approved elsewhere: "All", "{shown} of {total} leads", "No lead matches these filters.", the column names "Name" and "Company", "Cancel", "Close", "Find leads", the export menu and the saving notes.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-05) | tab title | Pipefinch — outreach |
| APPROVED (2026-12-05) | **the line at the top** | Pipefinch never sends emails. You send them yourself, from your own email. |
| APPROVED (2026-12-05) | table heading and name | Saved leads and where they stand |
| APPROVED (2026-12-06, the reviewer; PF-35, replaces the sentence approved on 2026-12-05, "No leads yet. The leads of your saved lists appear here: confirm a customer profile, or import a CSV file.": the board no longer fills itself) | no lead on the board | No leads yet. Open a lead on the Leads page and choose “Add to outreach”. |
| APPROVED (2026-12-05) | name of the status buttons, for screen readers (each shows a status and its count) | Show by status |
| APPROVED (2026-12-05) | statuses, also written into the exported file | "To contact", "Emailed", "Replied", "Not now" |
| APPROVED (2026-12-05) | column and field | Status |
| APPROVED (2026-12-05) | column and field | Next step date |
| APPROVED (2026-12-05) | column and field | Note |
| APPROVED (2026-12-05) | a lead without a date | No date |
| APPROVED (2026-12-05) | name of a lead's panel, for screen readers | Outreach details |
| APPROVED (2026-12-05) | under the note field | {used} of {most} characters |
| APPROVED (2026-12-05) | button | Save |
| APPROVED (2026-12-05) | column names added to the exported file | "Pipefinch status", "Pipefinch next step date", "Pipefinch note" |

## Settings (/settings, app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | tab title | Pipefinch — settings |
| APPROVED (2026-12-04) | page heading | Settings |
| APPROVED (2026-12-04) | section heading | Your CRM webhook |
| APPROVED (2026-12-04) | **under the address** | Nothing is sent until you confirm. |
| APPROVED (2026-12-04) | button | Save address |
| APPROVED (2026-12-04) | button | Remove address |
| APPROVED (2026-12-04) | after saving | Address saved in this browser. |
| APPROVED (2026-12-04) | after removing | Address removed from this browser. |
| APPROVED (2026-12-04) | section heading | Appearance |
| APPROVED (2026-12-04) | section heading | Your data |
| APPROVED (2026-12-04) | button | Delete everything |
| **APPROVED (2026-12-07, the owner; was DRAFT, PF-37; replaces the approved sentence of PF-28, which lacked the sign-off name)** | question before deleting everything | This deletes every saved profile, list, draft, outreach status, date and note, the log, the webhook address and your sign-off name from this browser. It cannot be undone. |
| (APPROVED, PF-28, replaced) | the earlier question, kept as a record | This deletes every saved profile, list, draft, outreach status, date and note, the log and the webhook address from this browser. It cannot be undone. |
| APPROVED (2026-12-04) | button | Yes, delete everything |
| APPROVED (2026-12-04) | after deleting | Everything Pipefinch saved in this browser was deleted. |
| APPROVED (2026-12-04) | deleting failed | This could not be deleted. Clear this site's data in your browser's settings. |

## Send to my CRM (app/results/CrmSend.tsx, app/wording.ts)

{host}, {count}, {drafts} and {status} are filled in by code. docs/CRM-WEBHOOK.md is APPROVED (2026-12-04) too, and so are the words in brackets in step 2 of "What happens", added by PF-10 (2026-12-05). Still DRAFT, not approved by the owner: its section "Try it with n8n on your own computer" (PF-10), whose status line says since PF-31: "General steps, read by the reviewer on 2026-12-05; not read by the owner and not tried against a running n8n." The sentences PF-31 added to that document and to the case study, approved by the reviewer as written:

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-05, by the reviewer) | docs/CRM-WEBHOOK.md, under "What happens" (PF-31) | The receiving tool must accept requests from a web page (browsers call this CORS); many tools need a setting for this, and without it sending fails with "Sending to … failed" (see "If sending fails" below). |
| APPROVED (2026-12-05, by the reviewer) | docs/CRM-WEBHOOK.md, the whole section "Tried on 2026-12-05" (PF-31) | See the document: what the reviewer did, what arrived, and "No CRM and no n8n has been tried." |
| APPROVED (2026-12-05, by the reviewer) | docs/CASE-STUDY.md, "How it was built" (PF-31) | "Send to my CRM" was also tried for real on 5 December: from the live site, the reviewer sent one invented demo lead to a free test address at webhook.site, not to a CRM, and it arrived with no email address, key or access code. The first try had failed, because the browser first asks the receiving address whether it accepts requests from another page, and that was not yet switched on there: a real limit of sending from the browser, not a bug. |
| APPROVED (2026-12-05, by the reviewer) | docs/CASE-STUDY.md, "What is left" (PF-31, shortened) | Before the launch on 10 December, open on the launch checklist: a new access code for owner mode. |

The other sentences:

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | how the log names it | Webhook |
| APPROVED (2026-12-04) | button | Send to my CRM |
| APPROVED (2026-12-04) | field name | Webhook address (https) |
| APPROVED (2026-12-04) | under the field | The address of a webhook you set up, for example in n8n. It is kept in this browser only. |
| APPROVED (2026-12-05) | added under the field, only on a page that runs on your own computer (localhost) (PF-10) | On your own computer, an address starting with http://localhost works too. |
| APPROVED (2026-12-04) | button | Continue |
| APPROVED (2026-12-04) | not an address | That is not a web address. Paste the whole address, starting with https://. |
| REPLACED (PF-79: a next step added) | not https | Only addresses that start with https:// are accepted. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | not https | Only addresses that start with https:// are accepted. Paste one that does. |
| REPLACED (PF-79: a next step added) | user name or password in the address | An address with a user name or password in it is not accepted. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | user name or password in the address | An address with a user name or password in it is not accepted. Remove them and try again. |
| APPROVED (2026-12-04) | **the question before sending** | Send to {host}? Leads: {count}, with an email draft: {drafts}. |
| APPROVED (2026-12-04) | **by the button: what is sent** | Sends names, company details, reasons and drafts from your browser. No email addresses. |
| APPROVED (2026-12-04) | buttons | "Yes, send", "Change address" |
| APPROVED (2026-12-04) | button while waiting | Sending… |
| APPROVED (2026-12-04) | success | Sent to {host}. Leads: {count}. |
| APPROVED (2026-12-04) | no answer | Sending to {host} failed. Check that the address is right and accepts requests from this page. The leads may or may not have arrived: look there before you send again. |
| APPROVED (2026-12-04) | error answer | {host} answered with an error (status {status}). Look there before you send again. |

## Profile suggestion: answers (lib/icp/messages.ts)

| Status | Kind | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | ai_off | AI is switched off. Try one of the examples. |
| APPROVED (2026-12-04) | access | Suggesting a profile from your own text needs the access code. Try one of the examples. |
| APPROVED (2026-12-04) | daily_cap | Today's AI calls with the shared key are used up. Try one of the examples, or try again tomorrow. |
| APPROVED (2026-12-04) | bad_request | Describe your business in 20 to 2,000 characters. |
| REPLACED (PF-79: a next step added) | not_set_up | The AI service is not set up on this server. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | not_set_up | The AI service is not set up on this server. Try one of the examples. |
| APPROVED (2026-12-04) | rate_limited | The AI service is busy. Wait a minute, then try again. |
| APPROVED (2026-12-04) | bad_response | The AI sent an answer we could not use. Try again. |
| APPROVED (2026-12-04) | unreachable | The AI service could not be reached. Try again later. |
| APPROVED (2026-12-04) | unknown | The profile suggestion failed. Try again later. |

What Pipefinch adds under the notes when a proposed value is not on its lists, for example: `Left out, not on Pipefinch's lists: industry "robots", country "Atlantis".`

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | start of the added line | Left out, not on Pipefinch's lists |
| APPROVED (2026-12-04) | before each value | "industry", "country", "industry to leave out" |
| APPROVED (2026-12-04) | a dropped buyer | "buyer without a role (levels:" followed by its levels, or "none" |

## The eval's five test businesses (lib/eval/businesses.ts)

Until PF-8 these were the demo's example menu; they are test data now. Invented businesses. The descriptions are the exact inputs of docs/quality/TEST-BUSINESSES.md (**APPROVED (2026-12-04)**, answer keys included). Each fixed profile is that key's "core" column; the quotes under its fields were chosen by hand by the builder.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | names | "Kassenwerk (10 people)", "Lagerlicht (60 people)", "Prüfwerk Analytics (300 people)", "Nordlohn (1,200 people)", "Atlas Freight Systems (5,000 people)" |

## Lead database errors (lib/providers/messages.ts, `pdl`)

Shown on "Find leads" when a live search fails (owner mode only).

| Status | Kind | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | bad_request | The lead database did not accept this search. Change the profile and try again. |
| REPLACED (PF-79: Settings holds no key) | auth | The lead database did not accept the key. Check the key in your settings. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | auth | The lead database did not accept the key. Try an example, or rank your own list. |
| REPLACED (PF-79: a next step added) | out_of_credits | The lead database account has no credits left. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | out_of_credits | The lead database account has no credits left. Try an example, or rank your own list. |
| APPROVED (2026-12-04) | no_match | No people matched this profile. Try wider filters. |
| APPROVED (2026-12-04) | rate_limited | Too many searches in a short time. Wait a minute, then try again. |
| APPROVED (2026-12-04) | server | The lead database has a problem on its side. Try again later. |
| APPROVED (2026-12-04) | unreachable | The lead database could not be reached. Try again later. |
| REPLACED (PF-79: a next step added) | bad_response | The lead database sent an answer we could not read. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | bad_response | The lead database sent an answer we could not read. Try again later. |
| REPLACED (PF-79: a next step added) | unknown | The search failed for a reason we do not recognise. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | unknown | The search failed for a reason we do not recognise. Try again later. |

## Email service errors (lib/providers/messages.ts, `hunter`)

Shown in a lead's panel after "Find email". For a demo lead only "no_match" appears, as an invented result.

| Status | Kind | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | bad_request | The email service did not accept these details. Check the name and company domain. |
| REPLACED (PF-79: Settings holds no key) | auth | The email service did not accept the key. Check the key in your settings. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | auth | The email service did not accept the key. You can still draft and export without an address. |
| REPLACED (PF-79: a next step added) | out_of_credits | The email service account has reached its usage limit. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | out_of_credits | The email service account has reached its usage limit. You can still draft and export without an address. |
| REPLACED (PF-79: a next step added) | no_match | No work email was found for this person. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | no_match | No work email was found for this person. Check the company's website, or pick another lead. |
| APPROVED (2026-12-04) | rate_limited | Too many email lookups in a short time. Wait a moment, then try again. |
| APPROVED (2026-12-04) | legal_block | This person has asked the email service not to process their data. Do not contact them using this tool. |
| APPROVED (2026-12-04) | pending | The email check is still running. Try again shortly. |
| APPROVED (2026-12-04) | try_later | The email could not be checked just now. Try again later. |
| APPROVED (2026-12-04) | server | The email service has a problem on its side. Try again later. |
| APPROVED (2026-12-04) | unreachable | The email service could not be reached. Try again later. |
| REPLACED (PF-79: a next step added) | bad_response | The email service sent an answer we could not read. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | bad_response | The email service sent an answer we could not read. Try again later. |
| REPLACED (PF-79: a next step added) | unknown | The email lookup failed for a reason we do not recognise. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | unknown | The email lookup failed for a reason we do not recognise. Try again later. |

## Pipefinch's own answers: search and email lookup (lib/search/messages.ts)

Sent by the API and shown by the working screens. The two "lookup_needs_…" sentences show in a lead's panel.

| Status | Kind | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | search_bad_request | The search request was not understood. Check the profile and try again. |
| APPROVED (2026-12-04) | search_cap | The daily search limit of the shared key does not cover this search. Ask for fewer leads or try again tomorrow. |
| REPLACED (PF-79: a next step added) | search_not_set_up | The shared lead database key is not set up. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | search_not_set_up | The shared lead database key is not set up. Try an example, or rank your own list. |
| REPLACED (PF-79: a next step added) | wrong_access_code | That access code is not right. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | wrong_access_code | That access code is not right. Check it and type it again. |
| APPROVED (2026-12-04) | own_keys_off | Using your own key is switched off here. |
| APPROVED (2026-12-04) | email_bad_request | The email request was not understood. Pick one lead and try again. |
| APPROVED (2026-12-04) | email_cap | Today's email lookups with the shared key are used up. Try again tomorrow. |
| REPLACED (PF-79: a next step added) | email_not_set_up | The shared email service key is not set up. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | email_not_set_up | The shared email service key is not set up. You can still draft and export without an address. |
| REPLACED (PF-79: a next step added) | email_data_off | Email lookup is switched off in this demo. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | email_data_off | Email lookup is switched off in this demo. You can still draft and export without an address. |
| REPLACED (PF-79: a next step added) | email_needs_access | Email lookup needs the access code. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | email_needs_access | Email lookup needs the access code. Type it in the “Access code” box. |
| REPLACED (PF-79: a next step added) | lookup_needs_two_names | No email lookup for this lead: it needs a first and a last name. A full name is split only when it is exactly two words. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | lookup_needs_two_names | No email lookup for this lead: it needs a first and a last name. A full name is split only when it is exactly two words. Pick another lead, or add the address yourself after export. |
| REPLACED (PF-79: a next step added) | lookup_needs_domain | No email lookup for this lead: the company's web address is missing. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | lookup_needs_domain | No email lookup for this lead: the company's web address is missing. Pick another lead, or add the address yourself after export. |

## Email draft: answers (lib/email/draftMessages.ts)

Sent by `POST /api/draft`, shown above the template that takes the draft's place.

| Status | Kind | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | rejected | The AI's draft was rejected and is not shown. |
| APPROVED (2026-12-04) | bad_request | The draft request was not understood. Confirm a profile and try again. |
| REPLACED (PF-79: a next step added) | needs_description | A draft by AI needs your business description of 20 to 2,000 characters. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | needs_description | A draft by AI needs your business description of 20 to 2,000 characters. Add it on Find leads, or use the template below. |
| APPROVED (2026-12-04) | daily_cap | Today's AI calls with the shared key are used up. Use the template, or try again tomorrow. |
| REPLACED (PF-79: a next step added) | not_set_up | The AI service is not set up on this server. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | not_set_up | The AI service is not set up on this server. Use the template below. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | rejected, said after the reasons (DRAFT_NEXT) | Use the template below, or draft again. |
| APPROVED (2026-12-04) | rate_limited | The AI service is busy. Wait a minute, then try again. |
| APPROVED (2026-12-04) | bad_response | The AI sent an answer we could not use. Try again. |
| APPROVED (2026-12-04) | unreachable | The AI service could not be reached. Try again later. |
| APPROVED (2026-12-04) | unknown | The email draft failed. Try again later. |

## Email draft: why our checks reject a draft (lib/email/draftMessages.ts)

Shown after the "rejected" sentence, at most four. Where a thing was found, it follows in quotation marks, for example: `It names a city that is not in the record or your description: “munich”.`

| Status | Kind | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | empty | It has no subject or no text. |
| APPROVED (2026-12-04) | long | Its text is longer than 120 words. |
| APPROVED (2026-12-04) | subject | Its subject is longer than 100 characters. |
| APPROVED (2026-12-05) | subjectCase (PF-10) | Its subject has no capital letter. |
| APPROVED (2026-12-05) | noGreeting (PF-18) | It does not start with a greeting. |
| APPROVED (2026-12-04) | fact | It lists a fact that is not what the record says |
| APPROVED (2026-12-04) | company | It names a company that is not in the record or your description |
| APPROVED (2026-12-04) | title | It names a job title that is not in the record or your description |
| APPROVED (2026-12-04) | city | It names a city that is not in the record or your description |
| APPROVED (2026-12-04) | country | It names a country that is not in the record or your description |
| APPROVED (2026-12-04) | industry | It names an industry that is not in the record or your description |
| APPROVED (2026-12-04) | name | It uses a name that is not in the record or your description |
| APPROVED (2026-12-04) | number | It states a number that is not in the record or your description |
| APPROVED (2026-12-04) | banned | It uses a phrase Pipefinch does not allow |
| APPROVED (2026-12-04) | link | It contains a link, a web address or an email address. |
| APPROVED (2026-12-04) | address | It guesses a form of address, which the record does not state |
| APPROVED (2026-12-04) | claim (PF-11) | It claims something about your offer that your description does not say |
| APPROVED (2026-12-04) | english (PF-13) | It uses an English word where German has a common one |
| APPROVED (2026-12-04) | informal | The German text says “du”. It must use the formal “Sie”. |
| APPROVED (2026-12-04) | noSie | The German text never uses the formal “Sie”. |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36) | targeting | It tells the person whom you sell to |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36) | startNotListed | It names the month the person started in the role, but does not list it among the facts it used. |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-37) | noClosing | It does not end with a closing phrase such as “Kind regards” or “Mit freundlichen Grüßen”. |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-39) | partMissing | It leaves out a part of the email: {part}. (the part is one of greeting, reason, offer, ask, closing) |

The banned phrases themselves (flattery, invented familiarity, English and German) are the list BANNED_PHRASES in lib/email/draftWords.ts. **APPROVED (2026-12-04)** by the owner.

**APPROVED (2026-12-07, the owner; was DRAFT, PF-37), the list of the closing check (CLOSING_PHRASES in lib/email/draftWords.ts):** a draft must end with one of "kind regards", "best regards", "mit freundlichen grüßen" or "mit freundlichen grüssen", on its last line or on the one before it (a name may stand under it); a comma after it is fine. These are the closings the template and the 33 kept prepared drafts already use; either list serves either language.

**APPROVED (2026-12-07, the owner; was DRAFT, PF-36), the lists of the two new checks (lib/email/draftWords.ts):**
- Filler openings, refused wherever they stand (FILLER_PHRASES, part of BANNED_PHRASES): English "reaching out", "i am writing to you because", "i'm writing to you because", "i wanted to", "my name is", "allow me to introduce", "aligns with the responsibilities"; German "ich wende mich an sie", "ich schreibe ihnen, weil", "mein name ist", "ich möchte mich kurz vorstellen", "erlauben sie mir".
- Telling the person whom the seller is looking for (TARGETING_PHRASES): "richtet sich an", "is aimed at", "aimed at companies", "target group", "zielgruppe", "zielgruppen", "ideal customer", "idealkunde", "idealkunden"; and, in one sentence, a bound of the profile's company sizes (each band's lowest and highest number, and the round number just below the lowest, "200" for 201–500) next to employees, people, staff, Mitarbeitende, Mitarbeiter or Beschäftigte (with their endings).

### Claim words (PF-11, more added in PF-13 and PF-18): **APPROVED (2026-12-04; PF-18 on 2026-12-05)**

The list CLAIM_WORDS in lib/email/draftWords.ts, approved by the owner, the PF-13 words too. In PF-18 the owner added the stems "integrat" and "automat" and the German "integrier" and "automatisch"; the forms spelled out for them are the builder's. A draft may use one of these only if your business description uses the same word; the lead record does not count (its company name and job title may be written as they are).

One exception (PF-18, the owner, 2026-12-05): "designed for" and "built for" are no claim where your description says whom the offer is for: it has "for" or "für", or says "We sell … to …" or "Wir verkaufen … an …". Their German twin "konzipiert" is freed only by "for", "für" or "verkaufen … an" (the builder's choice).

| Status | Language | Words and phrases |
| - | - | - |
| APPROVED (2026-12-04) | English | "real-time" (also "real time", "realtime"), "automatic", "automatically", "automated", "seamless", "seamlessly", "integrates", "integrated", "integration", "AI-powered", "cloud-based" (also "cloudbased"), "24/7", "without extra", "without additional", "no extra", "all-in-one", "effortless", "instant", "instantly" |
| APPROVED (2026-12-04) | English (PF-13) | "specifically", "specially", "designed for", "built for", "made for", "tailored", "tailor-made", "purpose-built", "significantly", "dramatically", "drastically", "substantially", "considerably", "faster" |
| APPROVED (2026-12-04) | German | "Echtzeit", "automatisch", "automatisiert", "nahtlos", "integriert", "Integration" (also "Integrationen"), "KI-gestützt", "cloudbasiert", "rund um die Uhr", "ohne zusätzliche", "keine zusätzliche" (also with "kein" and "keinen"), "mühelos", "sofort" |
| APPROVED (2026-12-04) | German (PF-13) | "speziell", "eigens", "konzipiert", "maßgeschneidert", "deutlich", "erheblich", "drastisch", "schnell" |
| APPROVED (2026-12-05) | English (PF-18) | "integrate" (also "integrates"), "integrating", "automate" (also "automates"), "automating". Not "automation": it names an industry |
| APPROVED (2026-12-05) | German (PF-18) | "integrieren", "integriere", "integrierst", "integrierbar", "integrierend" (the last two also with their endings). "integriert" and "automatisch" were on the list already |

A space and a hyphen count the same, a plural "s" may follow, and the German adjectives count with their endings ("automatisches", "ohne zusätzlichen", "schnelle"). Left off on purpose: "fast" (German for "almost"), "quick", "quickly", "kurz" and "simplify".

### Greetings a draft may start with (PF-18): **APPROVED (2026-12-05)**

The list OPENINGS in lib/email/draftWords.ts, decided by the owner. The first line of a draft's text must start with one of these, in the draft's language.

| Status | Language | Openings |
| - | - | - |
| APPROVED (2026-12-05) | English | "Hi", "Hello", "Dear", "Good morning", "Good afternoon" |
| APPROVED (2026-12-05) | German | "Guten Tag", "Hallo", "Sehr geehrte", "Sehr geehrter", "Liebe", "Lieber" |

### English words in German drafts (PF-13)

The list ENGLISH_IN_GERMAN in lib/email/draftWords.ts, from the round file PF-13. Ours, and not complete. It is used only for German drafts, and your description does not allow a word on it. The lead's company name and job title may be written as they are.

| Caught | Words |
| - | - |
| anywhere inside a word | "retrofit", "sensing", "tracking", "feature", "workflow", "insight", "benefit", "challenge" |
| as a whole word, also as a hyphenated part of one | "call", "calls" |

## Email template without AI (lib/email/template.ts)

The pieces of the email that code builds from the record. It reads: greeting + the first name in English (PF-97; the full name in German) ; the reason to write, one sentence (PF-36: the start in role when the lead is new in role, else the job; it replaces "I am writing to you because …" and "ich schreibe Ihnen, weil …"); the gap in [brackets] for the user to write; the question; closing and name gap. {title}, {company} and {month} are filled from the record (the month in the language of the draft: "October 2026", "Oktober 2026"). The subject is "subject" + company, or "short" when that is longer than 100 characters. The sign-off name of Settings takes the place of the name gap (PF-36).

| Status | Piece | English | German |
| - | - | - | - |
| APPROVED (2026-12-04) | subject | "A question for" | "Eine Frage zu" |
| APPROVED (2026-12-04) | short | "A short question" | "Eine kurze Frage" |
| APPROVED (2026-12-04) | greeting | "Hello" | "Guten Tag" |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36; replaces the approved "why", "as", "at" and "end") | startedAs: the lead is new in role, with a job title | "You started as {title} at {company} in {month}." | "Sie sind seit {month} als {title} bei {company} tätig." |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36) | startedAt: new in role, no job title in the record | "You started at {company} in {month}." | "Sie sind seit {month} bei {company} tätig." |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36) | worksAs: not new in role, with a job title | "You work as {title} at {company}." | "Sie sind als {title} bei {company} tätig." |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36) | worksAt: not new in role, no job title | "You work at {company}." | "Sie sind bei {company} tätig." |
| DRAFT (PF-97) | fromSite: a reason found on the company's website, as the first line (replaces the start or the job line) | "Your website says: “{quote}”" | "Auf Ihrer Website steht: „{quote}“" |
| APPROVED (2026-12-04) | gap | "[Add one sentence about what you offer and why it matters for this job.]" | "[Ergänzen Sie einen Satz zu Ihrem Angebot und dazu, warum es für diese Aufgabe zählt.]" |
| APPROVED (2026-12-04) | ask | "Would a 15-minute call next week be useful?" | "Passt Ihnen nächste Woche ein Gespräch von 15 Minuten?" |
| APPROVED (2026-12-04) | closing | "Kind regards" | "Mit freundlichen Grüßen" |
| APPROVED (2026-12-04) | sign | "[Your name]" | "[Ihr Name]" |

## CSV import (lib/csv/messages.ts)

Shown on the import page.

| Status | Kind | Sentence |
| - | - | - |
| REPLACED (PF-79: a next step added) | empty_file | The file is empty. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | empty_file | The file is empty. Choose a file with a header row and one lead per row. |
| REPLACED (PF-79: a next step added) | no_name_column | The file has no column with a person's name. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | no_name_column | The file has no column with a person's name. Add a Full Name column, or First Name and Last Name, then choose the file again. |
| REPLACED (PF-79: a next step added) | no_company_column | The file has no column with a company name. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | no_company_column | The file has no column with a company name. Add a Company column, then choose the file again. |
| APPROVED (2026-12-04) | no_name | No name in this row. |
| APPROVED (2026-12-04) | no_company | No company name in this row. |
| APPROVED (2026-12-04) | too_many_cells | This row has more cells than the header row. |
| APPROVED (2026-12-04) | broken_quotes | The quotation marks in this row are broken. |
| APPROVED (2026-12-04) | unclosed_quote | A quotation mark is opened here and never closed. This row and the rest of the file could not be read. |
| APPROVED (2026-12-04) | unreadable | This row could not be read. |

## CSV export (lib/csv/export.ts)

Column names in the downloaded file ("Export"). A company size is written as for example "201-500 people"; the values of fit are "Strong", "Medium", "Low" (the owner, 2026-12-08, PF-51; before that "high", "medium", "low"); a reason reads "field: outcome (value)", or "field: outcome (title, role from job title)" and the same for level when it was read from the title.

| Status | File | Column names |
| - | - | - |
| APPROVED (2026-12-04) | HubSpot | "First name", "Last name", "Email", "Job title", "LinkedIn URL", "Company name", "Company domain name", "Industry", "LinkedIn company page", "Pipefinch industry", "Pipefinch full name" |
| APPROVED (2026-12-04) | Pipedrive | "Person - Name", "Person - First name", "Person - Last name", "Person - Email", "Organization - Name", "Organization - Website", "Organization - Industry", "Organization - LinkedIn profile" |
| DRAFT (PF-96) | Pipedrive, the job title and the LinkedIn address (were "Person - Job title" and "Person - LinkedIn URL", which Pipedrive's import put into Person label and Email) | "Pipefinch job title", "Pipefinch LinkedIn URL" |
| APPROVED (2026-12-04) | both | "Pipefinch role", "Pipefinch levels", "Pipefinch company size", "Pipefinch company HQ country", "Pipefinch company HQ city", "Pipefinch job start date", "Pipefinch last verified", "Pipefinch fit", "Pipefinch reasons", "Pipefinch email status", "Pipefinch name split" |
| APPROVED (2026-12-04) | both, value | "from full name" (in "Pipefinch name split": the first and last name in that row were split off the full name) |

## Server start (lib/access/codeRule.ts)

Seen by whoever starts the server, in its log. The value of the code is never shown.

| Status | Kind | Sentence |
| - | - | - |
| APPROVED (2026-12-04) | access code too short | PIPEFINCH_ACCESS_CODE is too short: it needs at least 24 characters. Use a long random code, or leave it unset. |

## README.md (PF-10)

Read on GitHub; not shown by the app. The whole file, with the descriptions of its three pictures, is APPROVED (2026-12-05, docs/DECISIONS.md). The first line under "What is real and what is demo" was reworded in PF-18, with words the owner approved on 2026-12-05. One section added by PF-25, approved by the owner, 2026-12-05:

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-05) | README.md, heading (PF-25) | The business side |
| APPROVED (2026-12-05) | docs/DETAILS.md (was in README.md until PF-65), the line under it, with its two links | How it could earn money: planned prices (nothing is for sale) and a one-page business case. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-51) | docs/DETAILS.md (was in README.md until PF-65), the description of the first picture (was "… a small table of invented leads and three steps", true before PF-50) | The first page: the promise, a way into the demo and a picture of the Leads page with invented leads |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-61) | docs/DETAILS.md (was in README.md until PF-65), under "Credits" | The checks for dead clicks, silent failures and polish (docs/qa-kit/) are adapted from [ECC](https://github.com/affaan-m/ECC), MIT licence, © 2026 Affaan Mustafa. ECC itself is not installed. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-62) | docs/DETAILS.md (was in README.md until PF-65), time to first value | Time to first value: two clicks, "Try the demo" and "Confirm", take you from the home page to the first ranked lead, in about 1.4 seconds on a computer and on a phone-sized screen. A browser test measured it on 9 December 2026 on the local build, not on the live site, and it is the app's own time, not the time a person takes to read. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-62) | docs/DETAILS.md (was in README.md until PF-65), built with | Built with Claude Code. Claude Code was the builder and the owner, a product management student, was the product manager. The instruction and the report of every round are in docs/rounds/, and every decision, with its source, is in docs/DECISIONS.md. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-62) | docs/DETAILS.md (was in README.md until PF-65), "How quality is kept", Tests | Tests, from the runs of 9 December 2026. 2,423 unit tests in 99 files and 351 browser tests passed; 22 browser tests are skipped by design (each belongs to one screen size, or takes pictures). The browser tests include an accessibility scan of the pages, the app used by keyboard alone, the structure a screen reader is given, and a sweep that presses every control on every page, on a computer and on a phone, and fails on a click that shows nothing or on a control smaller than 40 by 40 pixels. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-62) | docs/DETAILS.md (was in README.md until PF-65), "The honest limits", browsers | The full browser tests run in Chromium only. A shorter set runs on Safari's engine and on Firefox. Nothing has been tried on a real iPhone, and nobody has listened to the pages with a screen reader such as VoiceOver; the tests check the keyboard and the structure a screen reader is given, which is not the same. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-62) | docs/DETAILS.md (was in README.md until PF-65), the words for the pictures (alt text), eleven | The words for each picture, as in the README: the lead's panel with its reasons; the first page; Find leads; the Leads page; a draft shown in place after one press on Draft first email (a template made by code); the dark theme; a phone; a draft on a phone, light and dark. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-63) | docs/DETAILS.md (was in README.md until PF-65), under the demo features | Tried with n8n and Google Sheets: see docs/CRM-WEBHOOK.md. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-65) | README.md, the first sentence | Pipefinch is a workspace for B2B sales. You say what you sell and to whom, and it shows which leads to approach first and why, with a reason for each one that you can check against the lead's record. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-65) | README.md, the line of links | Live site · Demo, no sign-up · Case study |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-65) | README.md, the words for the picture (alt text) | A lead's panel on the Leads page, with the person, the company and "Why this fit": each reason names the record field it rests on. The people are invented. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-65) | README.md, "How it works" (four bullets) and the paragraph under them | You describe your business in two sentences. An AI proposes a customer profile, you correct it and confirm it. Nothing is searched before that. / A rule written in code ranks the leads. Each reason names the field of the lead record it rests on, so you can check it. / You pick leads, look up a work email, and get a first email drafted in English or German. / You export a CSV with HubSpot or Pipedrive column names, or send the leads to your own webhook. Pipefinch never sends an email itself. // The demo needs no sign-up and ranks invented people and companies. Real search, email lookup and AI drafts need an access code, which I give to people I choose. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-65) | README.md, "What I'm proud of" (three bullets) | The AI has to show its proof. A field of the customer profile that does not quote my own words is left empty, every ranking reason names a field of the record, and code checks every email draft and replaces one that fails with a template. / A real or paid call only on an explicit go. No test can reach the network (a guard fails any that tries), a real search returns at most 5 records, and every service runs on a free plan with no card. / Cut on purpose. The AI does two jobs, the profile and the draft. Search, ranking, import and export are plain code, and Pipefinch never sends an email: you copy it and send it yourself. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-65) | README.md, "Built with" | Next.js 16 (App Router), TypeScript and Tailwind 4. People Data Labs for leads, Hunter for work emails, Groq for the AI, with Claude Haiku through OpenRouter as an option for email drafts. Hosted on Vercel. Vitest and Playwright for the tests. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-65) | README.md, "Run it locally", the line about keys | To switch on the live features, copy .env.example to .env.local and put your own keys there. That file is never committed, and no key is in this repository. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-65) | README.md, "Status and limits" (three bullets) | A demo, not a product for sale. See the planned prices and a one-page business case. The free plans allow about 18 real searches a month for everyone together. / The AI is good, not perfect. The profile builder matched my answer key on 3 of 5 test businesses (the target was 4 of 5). In the last live check my checks accepted 4 of 5 email drafts. Read a draft before you use it. / Not tried yet: importing the CSV files into HubSpot, Pipedrive or Apollo, a real iPhone, and a screen reader. "Send to my CRM" was tried once, with n8n and Google Sheets (how). On 9 December 2026, 2,423 unit tests and 351 browser tests passed. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-65) | README.md, the line of more links and the last line | More: the details · every decision, with its source · the rounds it was built in · privacy // Built by Chinmay Kashyap as a product portfolio project, with Claude Code as the builder. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-63) | docs/CRM-WEBHOOK.md, "Tried with n8n on 2026-12-09" (five lines and two pictures) | Tried by the owner and the reviewer, about 03:42 Berlin time (PF-63). In the owner's n8n Cloud trial: a Webhook step, Split Out on body.leads, and Google Sheets "Append row". From the live site two invented demo leads were sent; two rows arrived, every column filled, with no email address. Passed, first try. A Google Sheet is not a CRM: no real CRM has been tried. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-63) | docs/CRM-WEBHOOK.md, "Connecting it in n8n" (tried, the nine steps) | Tried on 2026-12-09, in n8n Cloud version 3.5, with Google Sheets as the place the leads go (DRAFT words). The steps are as they were done; the words of n8n's screens are as they showed then and may change. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-63) | docs/CRM-WEBHOOK.md, "Import the workflow" | The tried workflow is kept in this repository. It holds no sheet link and no sign-in of anyone: you add your own (DRAFT words). |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-63) | docs/CRM-WEBHOOK.md, own computer | Not tried on a computer of your own. … The try of 2026-12-09 used n8n Cloud, not an n8n on a computer of your own. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-63) | docs/CRM-WEBHOOK.md, the words for the two pictures | The three steps in n8n: Webhook (POST), Split Out, and Append row in sheet. / The sheet after the send: a header row and two rows of invented leads, Taylor Example and Alex Sample, with their drafts. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-61) | docs/MONITORING.md, under "Good to know" | If a part of the site breaks for a reason of our own, one line says `"event":"route_error"` with the part, the kind of error and the file and line (PF-61). It never holds what was sent. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-51) | docs/RANKING.md, above the three levels | The screens and the downloaded file call the three levels Strong, Medium and Low (the owner, 2026-12-08). In the code and in what a browser keeps, a Strong fit is still `high`. |

## The business case (PF-25)

| Status | Text | Where it lives |
| - | - | - |
| APPROVED (2026-12-05) | The whole one-page go-to-market case | docs/BUSINESS-CASE.md |
| APPROVED (2026-12-05) | The line that links it, at the end of "What is left" in the approved case study: "How it could earn money: a one-page business case." (PF-30 took out "as a draft", by the reviewer's decision; the owner's approval of the case study stands, as the round file says) | docs/CASE-STUDY.md |

## Real companies for visitors (PF-32, dropped in PF-33, not built)

| Status | Where | Sentence |
| - | - | - |
| DRAFT, never to be used: the feature is not built | none of them is in the app | The visitor's words and the privacy sentences proposed in docs/PLAN-REAL-COMPANIES.md, sections 8 and 12 |
| APPROVED (2026-12-06, by the reviewer) | docs/PLAN-REAL-COMPANIES.md, at the top (PF-33, the reviewer's words) | Not built. The first-day test did not meet its bar (docs/day0/OSM-DAY0.md, 2026-12-06). Kept as a record. |
| APPROVED (2026-12-06, by the reviewer) | docs/CASE-STUDY.md, heading (PF-33; the mark under it was removed by PF-34) | Real companies for visitors, tested and dropped |
| APPROVED (2026-12-06, by the reviewer) | docs/CASE-STUDY.md, under that heading (PF-33) | The question: can a visitor get 5 to 10 real companies for free? The source tried was OpenStreetMap. The bar was fixed before the first query: in at least 3 of 4 German cities, each of transport and logistics, software and IT, and manufacturing needs at least 10 named companies, at least 40% of them with a website. Result: 1 of 4 cities passed, so the feature was dropped and nothing of it is on the site. 4 of the 8 requests, among them the first three, were refused because the public OpenStreetMap server was at capacity. What the query asks for did not change; after the third refusal it claimed less of the server's time and memory. What would change the answer is a company database that records industry and size, which costs money and is out of scope. |
| APPROVED (2026-12-06, by the reviewer) | docs/CASE-STUDY.md, first paragraph, one number changed (PF-33) | The records cover 3 to 6 December 2026 |

## PF-35: ranking reasons, the demo's front door, the import page, the outreach board and polish (app/wording.ts, lib/workspace/store.ts, lib/eval)

Every sentence row here was **APPROVED by the reviewer on 2026-12-06** (PF-36), as written, with one edit: the sentence above for the first page with AI off (the row says so). The two rows that replace an approved sentence are marked where that sentence stood: "How fit is decided" and "Outreach board". The new title words are in docs/RANKING.md and are still a DRAFT, as is each family of lib/leads/industryFamilies.ts (in PF-36 the reviewer moved "mechanical or industrial engineering" into "machinery and automation"), the order of the levels and the "new in role" window.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-06, the reviewer; PF-35) | a reason: the lead's level is above the one asked ({title} is the job title, or the level the record states; {level} the level asked) | {title} is above {level}, which counts as a match |
| APPROVED (2026-12-06, the reviewer; PF-35) | a reason: the lead is far above the levels asked | Much more senior than the levels you chose |
| APPROVED (2026-12-06, the reviewer; PF-35) | a reason: the industry is in the same family as one of the profile's | {industry} is in the same family as {with} |
| APPROVED (2026-12-06, the reviewer; PF-35) | a reason: the job started lately, with a month and a year; for an invented demo lead it adds the next row after it | New in role: started {month} |
| APPROVED (2026-12-06, the reviewer; PF-35) | after that reason, for an invented demo lead | (as of 6 Dec 2026) |
| APPROVED (2026-12-06, the reviewer; PF-35) | the one line in "How fit is decided" about levels above | A buyer level above the levels asked counts as a match, up to two steps above the highest one. Further above than that is Medium at best. |
| APPROVED (2026-12-06, the reviewer; PF-35) | in a lead's panel, opens the fields the reasons rest on | Show the record |
| APPROVED (2026-12-06, the reviewer; PF-35) | Person facts in a lead's panel: the role and level read from the title, after the value | (from job title) (the existing words "from job title", approved with the reasons) |
| APPROVED (2026-12-06, the reviewer, with this one edit made by the reviewer in PF-36; PF-35) | first page when the server has AI off | AI is switched off on this public demo. Try an example, fill in the profile yourself, or rank your own list. |
| APPROVED (2026-12-06, the reviewer; PF-35) | first page, button that opens the import page | Rank your own list (CSV) |
| REPLACED (PF-106; APPROVED (2026-12-06, the reviewer; PF-35)) | leads page, when no invented lead is Strong or Medium for a profile of the visitor's own | None of the 40 invented demo leads fit this profile. Rank your own list instead, or try an example. |
| APPROVED (2026-12-06, the reviewer; PF-35) | the button that shows the Low rows after that | Show them anyway |
| APPROVED (2026-12-06, the reviewer; PF-35) | import page, opens the list of columns | Which columns are read |
| APPROVED (2026-12-06, the reviewer; PF-35) | import page, the list of columns | Needed: a name (Full Name, or First Name and Last Name) and a Company. |
| APPROVED (2026-12-06, the reviewer; PF-35) | import page, the list of columns | Read when present: Job Title (also Title, Position), Company Domain (also Website), Company Size (a head count such as 250, also # Employees), Industry, Company Country (the country where the company has its headquarters), Company City, Role, Levels, LinkedIn URL, Email, Job Start Date and Last Verified. |
| APPROVED (2026-12-06, the reviewer; PF-35) | import page, the list of columns | A plain Country or City column is not read: in most files it says where the person lives, not where the company is. |
| APPROVED (2026-12-06, the reviewer; PF-35) | import page, the list of columns | Any other column is left out. |
| APPROVED (2026-12-06, the reviewer; PF-35) | import page, button; the file holds five invented rows (lib/csv/sample.ts) | Download a sample file |
| APPROVED (2026-12-06, the reviewer; PF-35) | import page, when no profile is confirmed in this tab and some are saved: field name and its first choice | "Use a saved profile", "Choose a saved profile" |
| APPROVED (2026-12-06, the reviewer; PF-35) | name of an imported file's saved list (lib/workspace/store.ts, `IMPORT_NAME_PREFIX`) | Imported: {file name} |
| APPROVED (2026-12-06, the reviewer; PF-35) | a lead's panel and the bar over ticked leads, button | Add to outreach |
| APPROVED (2026-12-06, the reviewer; PF-35; and the owner, 2026-12-08) | a lead's panel, when the lead is already on the board, and the fourth number card of the Leads page | On the outreach board |
| APPROVED (2026-12-06, the reviewer; PF-35) | under the table, after "Add to outreach" | Added to the outreach board: {count}. |
| APPROVED (2026-12-06, the reviewer; PF-35) | the page for an address that matches nothing: tab title, heading, text, second link | "Pipefinch — page not found", "Page not found", "There is no page at this address. Go to Find leads, or back to the first page.", "First page" |
| APPROVED (2026-12-06, the reviewer; PF-35) | "Facts from the record used in this draft": a country and a city are written as names (United Kingdom, Stuttgart) | no new words |
| APPROVED (2026-12-06, the reviewer; PF-35) | country names: capitals by rule, except "and", "of", "the" inside a name; four exceptions (Côte d'Ivoire, U.S. Virgin Islands, Cocos (Keeling) Islands, Heard Island and McDonald Islands) | no new words |

## PF-36: the sign-off name, the empty profile card, and the privacy lines (app/wording.ts, app/privacy/text.ts)

Every row here was **APPROVED by the owner on 2026-12-07**, except the empty profile card with AI off, approved by the reviewer (listed with the other first-page sentences above).

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36) | Settings, heading of the new section | Email sign-off |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36) | Settings, the field's label | Your name for the sign-off |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36) | Settings, under the field | Put on its own line under the closing phrase of every draft, and in place of “[Your name]” in a template. |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36) | Settings, buttons | Save name, Remove name |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36) | Settings, after saving or removing | Name saved in this browser. / Name removed from this browser. |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36) | Privacy page, "Owner mode, with live features", after the line about an email draft | For a person who started in their role in the last three months, Groq also receives the month and year of the start. |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36) | Outreach page, one line above the board's table. Emailed counts every lead at Emailed, Replied or Not now; a prepared draft counts as an AI draft; a lead whose draft kind is not known counts in the first numbers only | Replied: {replied} of {emailed} emailed. AI drafts: {aiReplied} of {aiEmailed}. Templates: {templateReplied} of {templateEmailed}. |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36) | Privacy page, "What is kept", after the line about the outreach board | For a lead on the board, the kind of draft you last copied (AI draft, prepared draft or template) is kept there too, to count replies by kind. It is never sent, and not in the CSV file. |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-36) | Privacy page, "What is kept", before the line about the theme | Your sign-off name is kept in this browser and is never sent to our server. |

## PF-38: OpenRouter for the email drafts (app/privacy/text.ts, lib/eval/emailRun.ts, lib/eval/cost.ts)

Every row here was **APPROVED by the owner on 2026-12-07**, except the first row, which PF-40 (part B6) replaced before it was ever approved. The others are printed by the owner's eval command on the owner's computer.

| Status | Where | Sentence |
| - | - | - |
| REPLACED (PF-40, part B6; never approved) | Privacy page, "Owner mode, with live features", after the line about the month of the start | If the owner has set OpenRouter for email drafts on their own computer, the details above go to OpenRouter, and to the company that runs the model there, instead of Groq. Every such request asks for no data collection and for Zero Data Retention. The profile suggestion stays with Groq. This public site has no such setting and sends nothing to OpenRouter. |
| APPROVED (2026-12-07, the owner; PF-40 round file, B6) | Privacy page, "With an access code: live features", replaces the PF-38 line above | If OpenRouter is set for email drafts, the details above go to OpenRouter, and to the company that runs the model there, instead of Groq. Every such request asks for no data collection and for Zero Data Retention. The profile suggestion stays with Groq. |
| APPROVED (2026-12-07, the owner; PF-40 round file, B6) | Privacy page, "With an access code: live features", the last of the section's lines about the services | Each service has a free monthly allowance. When it is used up, the button says so and nothing is sent. |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-38) | eval, first line | Request hash: {hash} (provider {provider}, model {model}, {n} drafts) |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-38) | eval, OpenRouter only, before any call | Cost estimate: {n} calls, about {tokens} input tokens at $0.10 per million and answers at $0.50 per million (prices read 2026-12-07; they may change). |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-38) | eval, OpenRouter only, before any call | Likely cost about ${x}; at most ${y} if every answer used all 4096 tokens it may. Hard cap for this run: ${cap}: a call that could take the run past it is not made. |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-38) | eval, OpenRouter only, after the calls | Counted cost of this run: about ${x} (cap ${cap}; every token counted at the output price of $0.50 per million). |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-38) | eval, after a refusal for money | Stopped after {case}: OpenRouter refused the request for money (HTTP 402, no credits left, or 403, the key's limit is spent). No further call was made. Check the credits and the key's limit on openrouter.ai. |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-38) | eval, when the cap would be passed | Stopped before {case}: this run has cost about ${x}, and one more call could take it past its cap of ${cap}. No further call was made. |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-38) | eval, a wrong DRAFT_PROVIDER | No call was made. DRAFT_PROVIDER must be groq or openrouter. |
| APPROVED (2026-12-07, the owner; was DRAFT, PF-38) | prepared-drafts run, after a refusal for money | OpenRouter refused the request for money (HTTP 402, no credits left, or 403, the key's limit is spent). No further call was made. Check the credits and the key's limit on openrouter.ai, then run the same command again: drafts in the file are not asked for again. |

## AI instruction texts

**No real run until the owner approves the text.** Approval is one dated line in docs/DECISIONS.md.

| Status | Text | Where it lives |
| - | - | - |
| APPROVED (2026-12-04, second version) | Customer-profile instructions. The body is sent, with the industry list of lib/leads/vocab.ts put in its place; the title line is not sent. SHA-256, first 10 hex: `e51de7b701` for what is sent, `1070d2a3b4` for the file (both pinned in tests/aiModel.test.ts) | docs/wording/ICP-INSTRUCTIONS.md |
| APPROVED (2026-12-04) | The description is sent after it, between a line `<description>` and a line `</description>`, with nothing else added | lib/icp/propose.ts |
| APPROVED (2026-12-04) | The answer format: our field names and allowed values, no sentences | lib/icp/proposal.ts |
| REPLACED (PF-97: reworded, see the next row) | **APPROVED (2026-12-07, the owner; PF-37, PF-39): rules 1 to 20.** Rules 1 to 12 were APPROVED on 2026-12-03, 13 and 14 on 2026-12-04, 15 on 2026-12-04; rule 14 changed and rule 16 added on 2026-12-04 (PF-13); rules 17 to 19 added in PF-36 and approved on 2026-12-07 at 01:04; rules 17 and 18 reworded and rule 20 added in PF-37, approved on 2026-12-07 at 02:06; rules 1 and 20 reworded in PF-39 for the answer in five parts, approved by the owner in chat on 2026-12-07 | First-email instructions. The body is sent, the title line is not. SHA-256, first 10 hex: `c82fc81955` for what is sent, `7d1fa6be1b` for the file (both pinned in tests/draft.test.ts; PF-37's text, rules 1 to 20 before the PF-39 rewording, had `1f2b67410c` and `1c80f15c5c`; PF-36's draft had `674da7041d` and `2a10a53789`, and the text the owner approved with rules 1 to 16 had `bc1431f8bf` and `b937630c80`). Request hash of the eval's five drafts with `openai/gpt-oss-120b`: `ee24daacb1` (pinned in tests/emailEval.test.ts; with OpenRouter and `anthropic/claude-haiku-5.5`: `febc63678f`; before PF-39 they were `44e02048dc` and `58d82a2ba8`; it was `e5e5a2e609` for live check 1, with PF-36's wording, and `7b874ff92b` for the four drafts with rules 1 to 16) | docs/wording/EMAIL-INSTRUCTIONS.md |
| DRAFT (PF-97, 2026-12-16; the reviewer's critique of the live demo) | AI instruction text, sent with every draft request | The whole of docs/wording/EMAIL-INSTRUCTIONS.md, reworded. First-email instructions, reworded: rules 1, 4, 6, 8, 17, 20, 21 and 22 are new or changed (first name in English; the reason found on the company's website first, said to come from it, nothing added; one sentence that links it to the offer; under 90 words); the other rules are as the owner approved them. SHA-256, first 10 hex: `fe38d51bbf` for what is sent, `9074e09e66` for the file (pinned in tests/draft.test.ts). Request hash of the eval's five drafts with `openai/gpt-oss-120b`: `56b8f32e54` (it was `ee24daacb1`) (pinned in tests/emailEval.test.ts) |
| APPROVED (2026-12-04) | After it: the lead's facts between `<facts>` lines, the seller's description between `<seller>` lines, the buyers between `<buyers>` lines, and the language between `<language>` tags | lib/email/draft.ts |
| APPROVED (2026-12-04); fields changed in PF-39 | The email answer format: subject, greeting, reason, offer, ask, closing, factsUsed with a fixed list of field names, no sentences. Our code builds the body from the five parts (lib/email/draftParts.ts) | lib/email/draft.ts |


## PF-40: real leads for code holders (lib/search/messages.ts, app/wording.ts, app/privacy/text.ts)

The sentences of the round file are approved as written (2026-12-07, the owner, through the reviewer's round file). The two sentences PF-40 added on its own were approved by the owner on 2026-12-09 (PF-59).

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-07, PF-40 round file) | APP_MESSAGES.search_used_up: a search is refused because the last answer of People Data Labs said fewer than 10 credits are left, or a 402 came back (shared key) | This month's free real leads are used up. Try an example, or rank your own list. |
| REPLACED (PF-79: a next step added) | APP_MESSAGES.email_used_up: an email lookup is refused because Hunter's account call said fewer than 2 are left, or a 429 came back (shared key) | This month's free email lookups are used up. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | APP_MESSAGES.email_used_up: an email lookup is refused because Hunter's account call said fewer than 2 are left, or a 429 came back (shared key) | This month's free email lookups are used up. You can still draft and export without an address. |
| APPROVED (2026-12-07, PF-40 round file; plan sentence 5) | on the leads page, above the list of a live search, only when a number is known; {n} is filled in by code | Real leads left this month: about {n} |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-40) | APP_MESSAGES.too_many_tries: ten wrong access codes from one network address within 15 minutes; a code from it is not looked at until the 15 minutes are over | Too many wrong codes. Try again in 15 minutes. |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-40) | Privacy page, "What is kept", after the line about today's count | It also keeps in its memory the last number of free monthly credits the lead database and the email service reported, and the number of wrong access codes sent from each network address in the last 15 minutes. |

## PF-41: after the first real check (lib/search/messages.ts, app/wording.ts, app/plans/text.ts, app/privacy/text.ts)

The sentences of the round file are approved as written (2026-12-07, the owner, through the reviewer's round file). Rows marked DRAFT are new or changed sentences that the owner has not approved yet (none on 2026-12-09, after PF-71).

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-07, PF-41 round file, B) | on the leads page, when nothing is chosen after a reload and a real search is kept in this browser | Your last search was kept in this browser. |
| APPROVED (2026-12-07, the reviewer, PF-42 round file, A2) | the button beside that sentence (app/wording.ts, lastSearchOpen); it opens the kept list | Open the saved leads |
| APPROVED (2026-12-07, PF-41 round file, D2) | the title of the box for the access code on "Find leads" and "Leads" (it was "Owner mode") | Access code |
| APPROVED (2026-12-07, PF-41 round file, D1) | the note by "Draft first email" (the words after "to Pipefinch's server, and to" were "Groq") | A draft prepared in advance for an invented lead is shown without sending anything. Otherwise this sends the lead's details and your description and buyers to Pipefinch's server, and to the AI service named on the privacy page if AI is on and your code is right. |
| APPROVED (2026-12-07, PF-41 round file, E2) | on the leads page, in the notice of a real search, under "Real leads left this month"; "Plans" is a link to /plans | Free version: up to 5 real leads per search, from a small monthly allowance shared by everyone. Want more? See Plans: a Pro plan and bring-your-own-key are planned. |
| APPROVED (2026-12-07, PF-41 round file, E3) | on the Plans page, after Pro | Bring your own key (planned): use your own People Data Labs or Hunter key, within your own credits. |
| APPROVED (2026-12-07, the reviewer, PF-42 round file, A2) | APP_MESSAGES.search_too_many: a real search with the shared key asks for more than 5 leads (the page offers 1 and 5, so only a changed request can meet it) | A real search asks for 1 to 5 leads. Ask for fewer and try again. |
| REPLACED (PF-106: the buttons' own names; APPROVED (2026-12-07, the reviewer, PF-42 round file, A2; "at most 10" became "at most 5")) | Privacy page, "With an access code", what People Data Labs receives | When you press 'Search', People Data Labs receives the filters of your confirmed profile (industries, company sizes, headquarters countries, buyer roles and levels, and what to leave out) and the number of leads asked for, at most 5. It does not receive your description. |

## PF-42: better example emails in the public demo (scripts/demo-drafts.ts, lib/eval/demoDraftsRun.ts, lib/eval/demoDraftsReviewFile.ts)

Nothing here is shown on a page: these are lines the owner reads in the Terminal and in the reviewer's local reading file. They were approved by the reviewer for the owner on 2026-12-09 (PF-71); he reads them later. The mark "Mark: [ ] send as written [ ] small flaw [ ] no" is the reviewer's own wording from the round file (approved).

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-42) | Terminal, `--redo-all`, after the plan | Already redone with this request: {n}. They are not asked for again. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-42) | Terminal, `--redo-all`, after a draft our checks refused | rejected. The old draft stays |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-42) | Terminal, `--redo-all`, after a draft our checks accepted | accepted (replaces the old draft; not shown in the demo until read) |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-42) | Terminal, `--dry` | Dry run: no call was made. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-42) | Terminal, an option that does not exist | Unknown option "{option}". Nothing was asked. Options: --redo-all, --dry, --review-file. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-42) | Terminal, `--review-file` | Wrote local-data/demo-drafts-review.md ({n} jobs). It is a local working file and is not committed. No call was made. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-42) | the reading file, under each draft | Our checks on the old draft: pass / refused. {reasons} |


## PF-43: asking again for the drafts today's checks refuse (lib/eval/demoDraftsRun.ts, lib/eval/demoDraftsArgs.ts)

Nothing here is shown on a page: these are lines the owner reads in the Terminal. They were approved by the reviewer for the owner on 2026-12-09 (PF-71); he reads them later. The reason "It tells the person whom you sell to: “{words}”." is the existing, approved one (PF-36); the round file approved its reuse for the offer part (PF-43, B2).

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-43) | Terminal, `--redo-refused`, after the plan | In the file already: {n}. Refused by today's checks: {n}. Calls to make: {n}. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-43) | Terminal, `--redo-refused`, after that | Already asked with this request: {n}. They are not asked for again. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-43) | Terminal, `--redo-all` with `--redo-refused` | --redo-all and --redo-refused cannot be used together: the first asks for every draft, the second only for those today's checks refuse. Nothing was asked. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-43) | Terminal, an option that does not exist | Unknown option "{option}". Nothing was asked. Options: --redo-all, --redo-refused, --dry, --review-file. |

## PF-47: "This is wrong", by email (app/wording.ts, app/results/ThisIsWrong.tsx, app/results/wrongMail.ts)

Pipefinch sends nothing: these words stand on the page, and in a message that the visitor's own email app opens. The subject is approved by the round file; the owner approved every other sentence on 2026-12-09 (PF-59).

| Status | Where | Sentence |
| - | - | - |
| REPLACED (PF-60: the two links below) | the small link in a lead's panel and under an email draft | This is wrong |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-60) | the small link under an email draft, on the Leads page and on Saved lists | Report a wrong draft |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-60) | the small link at the end of a lead's panel | Report a wrong lead |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | the form, above the choices | What is wrong? |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | choice | The company is not a fit |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | choice | The person is not the right contact |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | choice | The reason given is wrong |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | choice (chosen already under a draft) | The email draft is wrong |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | choice | Something else |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | the form, above the note | Note (optional) |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | the button, a mailto: link | Open in my email app |
| APPROVED (2026-12-08, PF-47 round file, C2) | the message's subject | Pipefinch: this is wrong |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | the message's first line: "What is wrong: {choice}" | What is wrong |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | the message's second line: "Note: {note}" | Note |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | the message's third line: "Position in the list: {n} of {n}" | Position in the list |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | between the two numbers | of |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | the message's fourth line: "Reason codes: {codes}" | Reason codes |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | after "Note:" when nothing was typed | none |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-47) | when the saved list no longer holds the draft's lead | not known |
| REPLACED (PF-48: the approved sentence is under "Privacy page") | about this link | If you press "This is wrong", your email app opens a message to us with what you chose and wrote. Nothing is sent unless you send it. |
| REPLACED (PF-48: the approved sentence is under "Privacy page") | about the log lines of this round | For each call to an outside service, the server writes one line to its log: which service, whether it worked, how long it took, and how many tokens or records. The line holds no name, company, email address, description, draft, access code or network address. |

## PF-48: the "This is wrong" message names the kind of list (app/wording.ts, app/results/wrongMail.ts)

The line stands after the position: "List: {one of: an example's name, the two below, or not known}". An example's name is the name of an invented business (lib/demo/examples.ts), already shown on "Find leads".

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-48) | the message, after the position: "List: {kind}" | List |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-48) | after "List:" for a real search | a search you ran |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-48) | after "List:" for a saved list, on "Saved lists" or opened from there | a saved list |

## PF-49: the profile form (app/wording.ts, app/profile/, lib/icp/pickers.ts)

The levels and departments are shown under these names; the values sent to the server are the same as before. A department's name is its value with a first capital ("Operations", "Human resources"). The round file also names "Head": the data has no such level, so there is no such button.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-08) | under "Buyers" | Who signs or uses what you sell: their department and how senior they are. |
| APPROVED (2026-12-08) | the dropdown that adds a buyer (was "Add a buyer role") | Add a department |
| APPROVED (2026-12-08) | level buttons, and the profile on the Leads page (PF-50) | "Owner", "C-level", "VP", "Director", "Manager", "Partner", "Senior", "Entry level" |
| NOT OFFERED (PF-50) | shown only on a profile that already holds the level | "Trainee", "Unpaid role" |
| APPROVED (2026-12-08) | a buyer without a department: its name on its row, in the dropdown and on the Leads page (the approved words with a first capital) | Any role (owners and top managers) |
| APPROVED (2026-12-08) | a buyer without a role that has neither Owner nor C-level (was "owner or cxo") | a buyer without a role needs the level Owner or C-level |
| APPROVED (2026-12-08, PF-49 round file, B5) | screen readers only, after a choice | {name} added |
| APPROVED (2026-12-08, PF-49 round file, B4) | the "×" of a chip, and "Remove" on a buyer's row, for screen readers | "Remove United States" |

A department with no level chosen shows the approved "No level chosen: any level". A picker at its limit shows the approved "That is the most you can choose. Remove one to add another."

## PF-50: the new look (app/wording.ts, app/page.tsx, app/results/)

The numbers are counted from the list on screen and from the outreach board this browser keeps. "Strong" is the highest of the three fit levels, as every screen names it since PF-51. The home page's header uses sentences already listed above ("How it works", "Plans", "Privacy", "Find leads").

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-08, PF-50 round file, C4) | the headline of the Leads page | {n} strong leads for this profile |
| APPROVED (2026-12-08, the owner) | the headline with exactly one | 1 strong lead for this profile |
| APPROVED (2026-12-08, the owner) | the headline with none | No strong leads for this profile |
| APPROVED (2026-12-08, the owner) | number card (one: "Strong fit") | Strong fits |
| APPROVED (2026-12-08, the owner) | number card with exactly one | Strong fit |
| APPROVED (2026-12-08, the owner) | number card (one: "Medium fit") | Medium fits |
| APPROVED (2026-12-08, the owner) | number card with exactly one | Medium fit |
| APPROVED (2026-12-08, the owner) | number card | Leads in this list |
| APPROVED (2026-12-08, the owner) | number card with exactly one | Lead in this list |
| APPROVED (2026-12-08, PF-50 round file, C5) | home page, top right | Enter access code |
| APPROVED (2026-12-08, the owner) | home page, what the picture shows (for screen readers) | The Leads page: a headline, four numbers and a ranked list of invented leads, each with its fit. |

## PF-56: for screen readers (app/wording.ts, app/results/numbers.ts)

Never on screen. A region that is always there in the app's frame says it when a search ends. The home page's top menu is named "Pipefinch" for screen readers (the approved brand name).

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-56) | after a search | Search finished: {count} leads. |
| APPROVED (2026-12-09, the owner; was DRAFT, PF-56) | after a search that gives exactly one | Search finished: 1 lead. |

## PF-68: what the reviewer found walking the live site (app/wording.ts)

The short answer over a lead's reasons, the fold that holds them one by one, the note on Find leads, and the label on the home page's picture. {points} is a list of the profile's points in these words: industry, company size, country, buyer role, buyer level ("industry, country and buyer role"). The screens now show an industry, a role and a level as people write them ("Transportation, trucking and railroad", "Operations", "C-level"); the lists keep the provider's values.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-68) | a lead's panel, "Why this fit", first line | Matches your profile on {points}. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-68) | a lead's panel, "Why this fit", after it, when a point does not match | Does not match on {points}. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-68) | a lead's panel, "Why this fit", when the record states nothing for a point | The record does not say: {points}. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-68) | a lead's panel, "Why this fit", when what the record states is not on our lists | Cannot be judged from the record: {points}. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-68) | a lead's panel, the fold that holds each reason on its own line | The reasons, one by one |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-68) | Find leads, under the description box (was above the question; Groq is explained) | Sends your text to Pipefinch's server, and to Groq (the AI service Pipefinch uses) if AI is on. Leave out names and contact details. |
| APPROVED (2026-12-09, approved by the reviewer for the owner, at his request; was DRAFT, PF-68) | the home page, on the picture of the Leads page, which is a link to the demo | Open the demo |

## PF-73: company research (app/wording.ts, lib/research/messages.ts, app/privacy/text.ts)

The reviewer approved these sentences and the two AI instruction texts, [RESEARCH-INSTRUCTIONS.md](wording/RESEARCH-INSTRUCTIONS.md) and [BRIEF-INSTRUCTIONS.md](wording/BRIEF-INSTRUCTIONS.md), for the owner on 2026-12-13, at his request; he has not read them. The sentences of the five saved examples (lib/demo/researchSites.ts and researchAnswers.ts) are invented data, DRAFT as well.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: heading | Company research |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: the button | Research this company |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: on the button while it works | Reading their website… |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: under the button, for a real lead | Reads public pages of this company's website and sends their text, your description and the job title to the AI service. |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: under the button, for an invented lead | A saved example for this invented company. Nothing is sent. |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: over the saved example | These pages are invented and the answer was written by hand. Pipefinch's code checked every quote. |
| REPLACED (PF-106; APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73)) | a lead's panel, company research: heading of the score; {score} is 1 to 10 | Fit score: {score} out of 10 |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: one point of the score from the profile | {points} of {max} · {point}: {outcome} |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: one point of the score from their website | +{points} · {reason} |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: in a point of the score | matches |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: in a point of the score | does not match |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: in a point of the score | the record does not say |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: in a point of the score | any level will do |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: heading of the reasons to call | Why now |
| REPLACED (PF-79: a next step added; was approved by the reviewer, 2026-12-13) | a lead's panel, company research: when there is no reason to call | No reason to call now was found on their website. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | a lead's panel, company research: when there is no reason to call | No reason to call now was found on their website. Check their news yourself before you call. |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: kind of a reason to call | They are hiring for sales |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: kind of a reason to call | They are hiring |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: kind of a reason to call | They have something new |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: kind of a reason to call | They are growing |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: kind of a reason to call | They raised money |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: kind of a reason to call | They have a new leader |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: kind of a reason to call | They have a new partner |
| REPLACED (PF-74: no longer shown; was APPROVED, 2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: kind of a reason to call | Also on their website |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: under a quote, the page it is from | Their home page |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: under a quote, the page it is from | Their about page |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: under a quote, the page it is from | Their product page |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: under a quote, the page it is from | Their careers page |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: under a quote, the page it is from | Their news page |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: when something failed the checks; {count} is how many | Left out because no source could be found for it: {count} |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: heading of the brief | Call prep brief |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: heading in the brief | What they do |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: heading in the brief | What may be hurting them |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: under that heading | These are guesses from their pages. |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: heading in the brief | Questions to ask |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: heading in the brief | Ways to open |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: opens the quote behind a sentence | Where this comes from |
| REPLACED (PF-79: a next step added; was approved by the reviewer, 2026-12-13) | a lead's panel, company research: why there is no brief | No call brief: it needs your business description of 20 to 2,000 characters. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | a lead's panel, company research: why there is no brief | No call brief: it needs your business description of 20 to 2,000 characters. Add it on Find leads, then research again. |
| REPLACED (PF-79: a next step added; was approved by the reviewer, 2026-12-13) | a lead's panel, company research: why there is no brief | No call brief: today's AI calls are used up. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | a lead's panel, company research: why there is no brief | No call brief: today's AI calls are used up. Try again tomorrow. |
| REPLACED (PF-79: a next step added; was approved by the reviewer, 2026-12-13) | a lead's panel, company research: why there is no brief | No call brief: the AI's answer could not be used. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | a lead's panel, company research: why there is no brief | No call brief: the AI's answer could not be used. Read their website yourself before you call. |
| REPLACED (PF-79: a next step added; was approved by the reviewer, 2026-12-13) | a lead's panel, company research: why there is no brief | No call brief: nothing the AI wrote could be traced to a source. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | a lead's panel, company research: why there is no brief | No call brief: nothing the AI wrote could be traced to a source. Read their website yourself before you call. |
| REPLACED (PF-79: a next step added; was approved by the reviewer, 2026-12-13) | a lead's panel, company research: why there is no brief, for an invented lead | The saved call brief was written for the example “Sample Dispatch”, so it is not shown for your own offer. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | a lead's panel, company research: why there is no brief, for an invented lead | The saved call brief was written for the example “Sample Dispatch”, so it is not shown for your own offer. Choose that example on Find leads to see it. |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: the small link at its end | Report wrong research |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: over the box for the note | What is wrong? |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: the button under the box | Save note |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: after the note is saved | Saved in this browser. It is not sent. |
| REPLACED (PF-79: a next step added; was approved by the reviewer, 2026-12-13) | a lead's panel, company research: when it cannot be done (ai_off) | Company research is switched off on this server. Nothing was sent to the AI. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | a lead's panel, company research: when it cannot be done (ai_off) | Company research is switched off on this server. Nothing was sent to the AI. Read their website yourself before you call. |
| REPLACED (PF-79: a next step added; was approved by the reviewer, 2026-12-13) | a lead's panel, company research: when it cannot be done (access) | Company research needs the access code. Nothing was sent to the AI. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | a lead's panel, company research: when it cannot be done (access) | Company research needs the access code. Nothing was sent to the AI. Type the code in the “Access code” box. |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: when it cannot be done (bad_request) | The research request was not understood. Open the lead again and try once more. |
| REPLACED (PF-79: a next step added; was approved by the reviewer, 2026-12-13) | a lead's panel, company research: when it cannot be done (no_website) | This lead has no company website, so there is nothing to read. Nothing was sent to the AI. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | a lead's panel, company research: when it cannot be done (no_website) | This lead has no company website, so there is nothing to read. Nothing was sent to the AI. Look the company up yourself before you call. |
| REPLACED (PF-79: a next step added; was approved by the reviewer, 2026-12-13) | a lead's panel, company research: when it cannot be done (site_unreadable) | The company's website could not be read. Nothing was sent to the AI. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | a lead's panel, company research: when it cannot be done (site_unreadable) | The company's website could not be read. Nothing was sent to the AI. Try again later, or read it yourself. |
| REPLACED (PF-79: a next step added; was approved by the reviewer, 2026-12-13) | a lead's panel, company research: when it cannot be done (site_forbids) | The company's website asks programs not to read it, so Pipefinch did not. Nothing was sent to the AI. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | a lead's panel, company research: when it cannot be done (site_forbids) | The company's website asks programs not to read it, so Pipefinch did not. Nothing was sent to the AI. Read it yourself before you call. |
| REPLACED (PF-79: a next step added; was approved by the reviewer, 2026-12-13) | a lead's panel, company research: when it cannot be done (site_empty) | The website holds too little text to work with. Nothing was sent to the AI. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | a lead's panel, company research: when it cannot be done (site_empty) | The website holds too little text to work with. Nothing was sent to the AI. Read it yourself before you call. |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: when it cannot be done (daily_cap) | Today's AI calls with the shared key are used up. Try again tomorrow. |
| REPLACED (PF-79: a next step added; was approved by the reviewer, 2026-12-13) | a lead's panel, company research: when it cannot be done (not_set_up) | The AI service is not set up on this server, so nothing was sent to it. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | a lead's panel, company research: when it cannot be done (not_set_up) | The AI service is not set up on this server, so nothing was sent to it. Read their website yourself for now. |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | a lead's panel, company research: when it cannot be done (unknown) | The research did not work. Try again later. |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | Privacy page, under "The public demo" | 'Research this company' on a demo lead shows a saved example made in your browser, and nothing is sent for it. |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | Privacy page, under "With an access code: live features" | When you press 'Research this company', that lead's details go to Pipefinch's server, which reads up to five public pages of the company's own website, as far as the site's rules for robots allow. |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | Privacy page, under "With an access code: live features" | The AI service then receives the text of those pages, which may name people, with the company's name, your business description and your lead's job title. It does not receive your lead's name. For research the AI service is OpenRouter, with no data collection and Zero Data Retention asked for, unless the server is set to Anthropic. |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | Privacy page, under "With an access code: live features" | If the server is set to Anthropic, then Anthropic receives what is described here for Groq and OpenRouter: the profile suggestion, the email drafts and the research. |
| APPROVED (2026-12-13, approved by the reviewer for the owner, at his request; was DRAFT, PF-73) | Privacy page, under "What is kept" | A note you save about wrong research stays in this browser and is never sent. |

## PF-74: research you can trust (app/wording.ts)

One new sentence on the site, and both AI instruction texts changed, [RESEARCH-INSTRUCTIONS.md](wording/RESEARCH-INSTRUCTIONS.md) and [BRIEF-INSTRUCTIONS.md](wording/BRIEF-INSTRUCTIONS.md). All three were DRAFT until 2026-12-14. On 2026-12-13 the reviewer approved them, at the owner's request, **for the Phase B run only**. This is not the owner's approval; final approval comes after the results. **PF-75 then changed both instruction texts again**, so that approval does not cover what they say now, and PF-76 changed the brief's once more (a pain is the company's own). "Also on their website" (PF-73) is no longer shown.

**2026-12-14:** the reviewer, an AI model, approved the sentence below and both instruction texts as they are, at the owner's request. This is the reviewer's approval, **not the owner's**.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-14, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-74) | a lead's panel, company research: under a quote that is not in English; {language} is its language, in English | In {language}, as they wrote it. |

## PF-79: every page checked (app/error.tsx, app/wording.ts)

The page for a part of the app that breaks. The other sentences PF-79 changed or added are in their own tables above.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | when a page breaks: heading | Something went wrong |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | when a page breaks: what to do | Press “Try again”. If it happens again, reload the page. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-79) | when a page breaks: the button | Try again |

## PF-80: how it works, drawn (README.md)

The words of the diagram under "How it works". They are on GitHub only, not in the app. Approved by the reviewer on 15 December 2026, not by the owner.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, above the diagram | A lead's way through the app. Yellow boxes are the only places an AI works, green boxes are code that checks it, and the other boxes are plain code or you. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | You describe your business in two sentences |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | AI: proposes a customer profile (Groq) |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | Code check: a field that does not quote your words stays empty |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | You correct and confirm it. Nothing is searched before that |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | Code: ranks the leads. Each reason names a field of the lead record |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | You pick a lead |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | Code: reads up to 5 public pages of the company's website |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | AI: finds reasons to call now (Claude Sonnet) |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | Code check: each quote stands word for word on the page it names |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | AI: writes a call brief (Claude Sonnet) |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | Code check: quotes, names and numbers match. What fails is not shown |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | Code: fit score 1 to 10 from the profile matches and the checked reasons |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | AI: drafts a first email (Groq, or Claude Haiku) |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | Code check: length, names and numbers against the record and your words |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | Code: a template instead |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram | You read, copy and send it yourself |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-80) | README, diagram (the two arrows) | passes · fails |

## PF-83: your own company (app/wording.ts)

All approved by the reviewer on 15 December 2026 (an AI model, not the owner). Added in the round of 15 December 2026.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | Find leads, label of a field | Your company's name (optional) |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | Find leads, label of a field | Your company's website (optional) |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | Find leads, under the two fields | Leads who work at your own company are left out of every list. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | Find leads, label of a box | Companies to leave out (optional) |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | Find leads, under that label | Existing customers, competitors or partners: names or web addresses, one per line. Their leads are left out of every list. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | under "Left out by your profile", and before a left-out lead's company | your own company |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | under "Left out by your profile", and before a left-out lead's company | on your leave-out list |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | under "Left out by your profile": the count; {n} is a number, {reason} one of the two lines above | {n} left out: {reason}. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | Find leads, when the website is not a web address | That does not look like a web address. Type one like example.com, or leave the field empty. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | the profile at a glance, name of a line | Your company |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | the profile at a glance, name of a line | Companies left out |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | Find leads, under the two fields, only when AI is on | With a website, Pipefinch reads up to 3 of its pages when it suggests a profile. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | under a field of a proposed profile whose quote is from a page of your website | From your website |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | under a proposed profile: how many pages of your website were read; {n} is a number | Pages of your website read, together with your description: {n}. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | under a proposed profile: the website could not be reached | Your website could not be read, so this profile comes from your description only. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | under a proposed profile: the website's rules ask robots to stay away | Your website asks robots not to read it, so this profile comes from your description only. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | under a proposed profile: the website has almost no text | Your website has too little text to read, so this profile comes from your description only. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | under a proposed profile: the server has reading of websites switched off | Reading websites is switched off here, so this profile comes from your description only. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | under a proposed profile: what was typed is not a web address (the server's answer) | That does not look like a web address, so this profile comes from your description only. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | AI instruction text, added after the profile instructions only when pages of your website are sent | The whole of docs/wording/ICP-SITE-NOTE.md (four rules: quote from the description or from one page, copy exactly, the description wins, say nothing the pages do not say). The approved text in docs/wording/ICP-INSTRUCTIONS.md is not changed. |
| REPLACED (PF-106: the buttons' own names; APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83)) | /privacy, "With an access code: live features" | If you give your company's website, the server reads up to 3 public pages of it when you press 'Suggest a profile', as far as the site's rules for robots allow, and the AI service receives their text, which may name people, together with your description. If the site cannot be read, only your description is sent. The profile is still yours to change and confirm. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | /privacy, "With an access code: live features" | Your company's name and website and your list of companies to leave out are not sent to the lead database. Pipefinch's own code uses them to leave those companies' leads out of every list. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-83) | /privacy, "What is kept" | Your company's name, website and list of companies to leave out are kept in the same place, inside each confirmed profile, and nowhere else. |

## PF-84: job titles the word list cannot read (app/wording.ts, app/privacy/text.ts)

All approved by the reviewer on 15 December 2026 (an AI model, not the owner). The reason says it when the AI read the role or the level from the job title; the download of a CSV says it too (in English, as the other reason notes: "role read by AI from job title").

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-84) | the reason of a role that the AI read from the job title | role read by AI from the job title |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-84) | the reason of a level that the AI read from the job title | level read by AI from the job title |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-84) | Settings, heading of the card | Job titles read by AI |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-84) | Settings, under that heading | When a job title is not in our word list, the AI reads it once per search. The readings are kept in this browser only, so that you can download them and mark the ones that are right. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-84) | Settings, how many are kept; {n} is a number | {n} job titles read by AI are kept in this browser. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-84) | Settings, when none is kept | No job title has been read by AI yet. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-84) | Settings, button | Download the job titles |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-84) | Settings, button | Clear the job titles |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-84) | Settings, after that button | The job titles are cleared. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-84) | /privacy, "With an access code: live features" | After a live search, job titles that Pipefinch's own word list cannot read are sent to the AI service in one list, without names or companies, with Pipefinch's instructions. The AI only names a role and a level from fixed lists, or says it cannot tell; the reasons say when a reading was made by AI. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-84) | /privacy, "What is kept" | The job titles that AI read, with the role and level it gave each, are kept in this browser, so that you can download them from Settings. |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-84) | AI instruction text, sent with the job titles of a search | The whole of docs/wording/TITLE-INSTRUCTIONS.md (six rules: one answer per title; the role and the level only from the fixed lists, or "cannot tell"; say "cannot tell" whenever the title does not say it; use only the words of the title). |

## PF-85: reasons that were thrown away (docs/wording/RESEARCH-INSTRUCTIONS.md)

No sentence on the site changed. One AI instruction text changed.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-15, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-85) | AI instruction text, sent with the pages of a company | docs/wording/RESEARCH-INSTRUCTIONS.md, two changes. Rule 3 now ends: "The one exception is an open job: in a list of open jobs, the job's title (or its line, such as "Lead Security Engineer Apply") is the quote." Rule 4 now names a release: "a release (a line of release notes or of a changelog, such as "v7.0 Events, Discover & more")". |

## PF-86: a seller's walk (app/wording.ts)

Six sentences, for the five fixes of docs/rounds/PF-86-issues.md.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-16, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-86) | Leads, a line above the table after a file is downloaded; {file} and {count} are filled in | Downloaded {file}. Leads in it: {count}. |
| APPROVED (2026-12-16, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-86) | Find leads, on a phone, under the box: a link to the profile that stands further down | Your profile is below. Check it before you confirm. |
| REPLACED (PF-101: new wording, see the PF-101 section) · was APPROVED (2026-12-16, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-86) | First page, after the note under the two buttons | On the demo you choose an example instead of describing your business. |
| APPROVED (2026-12-16, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-86) | Find leads, under the box, when AI is off and the text is not an example's | AI is off on this demo, so this text is not read. Choose an example, or fill in the profile yourself. |
| APPROVED (2026-12-16, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-86) | Under an email draft, when no name is saved for the sign-off | Your name is not on this draft. Save it under Email sign-off in Settings and new drafts carry it. |
| APPROVED (2026-12-16, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-86) | Under an email draft, the link beside that sentence | Open Settings |

## PF-87: the CSV against the CRMs' import rules (app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| REPLACED (PF-96: not true, the real import of 16 December created all 8 contacts without an email; see the PF-96 section) | Leads, after a HubSpot download, added to the line that names the file; {count} is a number | Leads without an email address: {count}. HubSpot's contact import needs an email for each contact. |
| APPROVED (2026-12-16, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-87) | Leads, after a Pipedrive download, added to the line that names the file; {count} is a number | Leads without an email address: {count}. Pipedrive suggests an email or phone number for each person. |

## PF-88: the meaning check (docs/wording/MEANING-INSTRUCTIONS.md)

No sentence on the site changes. One AI instruction text is new; it is not read by any visitor, and it is used only when MEANING_CHECK_ENABLED is exactly "true" (off by default).

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-16, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-88) | AI instruction text, sent with the claims of one research to a second model | The whole of docs/wording/MEANING-INSTRUCTIONS.md (nine rules: one answer per claim; true only if the quote says what the sentence says; false for a quote about someone else, a denial or a plan, something old, a bare name or a slogan; use only the words of the two texts; when unsure, false). |

## PF-89: every number true (README.md)

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-16, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-89) | README.md, "Status and limits", the bullet "Research has had little real use" | Research has had little real use. It was tried on eleven companies from my own computer, not yet on the live site: two refused automated readers and nine were read. In the latest paid run (15 December 2026), all six companies gave three or more reasons to call that passed the quote check; one doubtful line was ruled supported by my AI reviewer. (The reviewer changed the builder's wording to this.) |
| APPROVED (2026-12-16, by the reviewer, an AI model, at the owner's request; not the owner's approval; was DRAFT, PF-89) | README.md, "Status and limits", the last bullet (counts only) | On 16 December 2026, 3,154 small code tests passed, and 448 browser tests passed with 23 skipped and none failed. |

## PF-97: the email draft uses what we found; plain names for fields; footer (app/wording.ts, lib/email, docs/wording/EMAIL-INSTRUCTIONS.md)

The instruction text and the template's new line are in the tables above (rows marked PF-97). The footer line and the access-code line were **approved by the reviewer (an AI), at the owner's request, 16 Dec 2026; not the owner's approval.** Everything else here is DRAFT.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-16, by the reviewer, an AI model, at the owner's request; not the owner's approval) | the footer of every page: the first half of the line "Built by Chinmay Kashyap · Read the case study" | Built by Chinmay Kashyap |
| APPROVED (2026-12-16, by the reviewer, an AI model, at the owner's request; not the owner's approval) | the footer of every page: the second half, a link to https://chinmaykashyap.com/work/pipefinch/case-study | Read the case study |
| REPLACED (PF-101: new wording, see the PF-101 section) · was APPROVED (2026-12-16, by the reviewer, an AI model, at the owner's request; not the owner's approval) | the access-code box, under its note; the address is a link | The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com. |
| DRAFT (PF-97) | the Leads page, the fourth number card, when the outreach board also holds leads of other saved lists; {total} is the number beside "Outreach" in the sidebar | On the outreach board ({total} in all lists) |
| DRAFT (PF-97) | the reason a draft is refused when it was given a reason found on the company's website and does not use it | It does not use the reason found on the company’s website. |
| APPROVED (same words as an approved label, PF-97) | the plain name of the field `person.fullName` on a lead's panel, in a draft's facts and in "Show the record" | Name |
| DRAFT (PF-97) | the plain name of the field `person.firstName` on a lead's panel, in a draft's facts and in "Show the record" | First name |
| DRAFT (PF-97) | the plain name of the field `person.lastName` on a lead's panel, in a draft's facts and in "Show the record" | Last name |
| DRAFT (PF-97) | the plain name of the field `person.jobTitle` on a lead's panel, in a draft's facts and in "Show the record" | Job title |
| DRAFT (PF-97) | the plain name of the field `person.role` on a lead's panel, in a draft's facts and in "Show the record" | Role |
| DRAFT (PF-97) | the plain name of the field `person.levels` on a lead's panel, in a draft's facts and in "Show the record" | Level |
| DRAFT (PF-97) | the plain name of the field `person.linkedinUrl` on a lead's panel, in a draft's facts and in "Show the record" | Person on LinkedIn |
| DRAFT (PF-97) | the plain name of the field `person.startedInRole` on a lead's panel, in a draft's facts and in "Show the record" | Started in this role |
| APPROVED (same words as an approved label, PF-97) | the plain name of the field `company.name` on a lead's panel, in a draft's facts and in "Show the record" | Company |
| DRAFT (PF-97) | the plain name of the field `company.domain` on a lead's panel, in a draft's facts and in "Show the record" | Company website |
| APPROVED (same words as an approved label, PF-97) | the plain name of the field `company.sizeRange` on a lead's panel, in a draft's facts and in "Show the record" | Company size |
| APPROVED (same words as an approved label, PF-97) | the plain name of the field `company.industry` on a lead's panel, in a draft's facts and in "Show the record" | Industry |
| APPROVED (same words as an approved label, PF-97) | the plain name of the field `company.hqCountry` on a lead's panel, in a draft's facts and in "Show the record" | Company HQ country |
| DRAFT (PF-97) | the plain name of the field `company.hqCity` on a lead's panel, in a draft's facts and in "Show the record" | Company HQ city |
| DRAFT (PF-97) | the plain name of the field `company.linkedinUrl` on a lead's panel, in a draft's facts and in "Show the record" | Company on LinkedIn |
| DRAFT (PF-97) | the plain name of the field `jobStartDate` on a lead's panel, in a draft's facts and in "Show the record" | Job start date |
| DRAFT (PF-97) | the plain name of the field `lastVerified` on a lead's panel, in a draft's facts and in "Show the record" | Last verified |
| DRAFT (PF-97) | the plain name of the field `email.address` on a lead's panel, in a draft's facts and in "Show the record" | Email address |
| DRAFT (PF-97) | the plain name of the field `email.status` on a lead's panel, in a draft's facts and in "Show the record" | Email status |
| DRAFT (PF-97) | the plain name of the field `email.source` on a lead's panel, in a draft's facts and in "Show the record" | Email source |
| DRAFT (PF-97) | the plain name of the field `source` on a lead's panel, in a draft's facts and in "Show the record" | Where the record comes from |
| DRAFT (PF-97) | /privacy, "With an access code: live features", after the line about the month of a start in role | If you have pressed 'Research this company' for that lead, the first reason to call that it found, in the company's own words from its website, goes with the draft request too. |

## PF-95: the meaning check result (README.md)

| Status | Where | Sentence |
| - | - | - |
| DRAFT (PF-95) | README.md, "Status and limits", the bullet "A meaning check was run once…" | A meaning check was run once, and it is off on the live site. On 16 December 2026 a second AI model (Claude Haiku 5.5) judged 20 sentence-and-quote pairs I wrote by hand, 10 that support and 10 that do not: 19 of 20 right, none of the 10 non-supporting pairs wrongly accepted, and one true pair rejected. That is one run on a small set, not proof that it works on real companies. |

## PF-96: fixes from the real CRM import test (app/wording.ts, README.md)

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-16, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-96) | Leads, after a HubSpot download, added to the line that names the file; {count} is a number; replaces the PF-87 sentence | Leads without an email address: {count}. HubSpot still imports them, but can't match them to contacts you already have, so importing the same file twice makes duplicates. |
| DRAFT (PF-96) | Export menu on Leads and on Outreach, under the two buttons, first line | HubSpot: choose “Contacts and Companies”, in one file. The contacts-only quick import leaves out the company columns. |
| DRAFT (PF-96) | Export menu on Leads and on Outreach, under the two buttons, second line | Pipedrive: map Industry, job title and LinkedIn by hand, to text fields of your own. Pipedrive has no field that takes them as they are. |
| DRAFT (PF-96) | README.md, "Status and limits", the first part of the bullet "Not tried yet" (the rest of the bullet is unchanged) | **Not tried yet:** importing the CSV files into Apollo, a real iPhone, and a screen reader. HubSpot and Pipedrive were tried once, on 16 December 2026, with the demo's 8 leads and free accounts: HubSpot made 8 contacts and 5 companies with no errors; Pipedrive added 13 records, merged 3 organisations and skipped none, but put two columns into the wrong fields. Those two are renamed since, and not imported again yet. |

## PF-98: final polish before applications (app/wording.ts, lib/access/where.ts, app/privacy/text.ts, README.md)

All rows here were **approved by the reviewer (an AI), at the owner's request, 17 Dec 2026; not the owner's approval.** The older rows they extend stay above as history.

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-98) | the footer of every page, second line, and once on the first page under "Try the demo" | Still being built: this is an early version, and more features are on the way. |
| REPLACED (PF-101: new wording, see the PF-101 section) · was APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-98) | the first page, under "Find leads" | Needs the access code |
| REPLACED (PF-101: new wording, see the PF-101 section) · was APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-98) | PF-98: everywhere the code is asked for or mentioned: the box under its note (as before; now one constant, lib/access/where.ts), the privacy page's section "With an access code: live features" (new line after the first), the README (after each line that says a code is needed) | The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com. |
| REPLACED (PF-101: new wording, see the PF-101 section) · was APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-98) | a draft's panel, why a template (replaces the PF-79 sentence; the line is added) | A draft by AI needs the access code. Type it in the “Access code” box. The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com. |
| REPLACED (PF-101: new wording, see the PF-101 section) · was APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-98) | APP_MESSAGES.wrong_access_code (the line is added) | That access code is not right. Check it and type it again. The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com. |
| REPLACED (PF-101: new wording, see the PF-101 section) · was APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-98) | APP_MESSAGES.too_many_tries (the line is added) | Too many wrong codes. Try again in 15 minutes. The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com. |
| REPLACED (PF-101: new wording, see the PF-101 section) · was APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-98) | APP_MESSAGES.email_needs_access (the line is added) | Email lookup needs the access code. Type it in the “Access code” box. The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com. |
| REPLACED (PF-101: new wording, see the PF-101 section) · was APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-98) | RESEARCH_MESSAGES.access (the line is added) | Company research needs the access code. Nothing was sent to the AI. Type the code in the “Access code” box. The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com. |
| REPLACED (PF-101: new wording, see the PF-101 section) · was APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-98) | PROFILE_MESSAGES.access (the line is added) | Suggesting a profile from your own text needs the access code. Try one of the examples. The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com. |
| REPLACED (PF-101: new wording, see the PF-101 section) · was APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-100) | the first page, right under "Needs the access code" (the address is a mailto link; the same sentence as in the access-code box) | The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com. |

## PF-99: the README after PF-97 and PF-98 (README.md)

The two lines about the access code and about being built are the ones the reviewer approved on 16 and 17 December (see PF-97 and PF-98 above). The rest is **DRAFT until the owner approves it.**

| Status | Where | Sentence |
| - | - | - |
| DRAFT (PF-99) | README.md, "What is new in this version", new first bullet | **A first email that starts from what was found (17 December 2026).** When research has found a reason to call, the email opens with the company's own words, greets an English reader by first name, and asks for one thing. The facts under a draft and in a lead's panel have plain names ("Job title", "Company"), not field codes. The AI's new instructions have not yet been tried on a real model (see the limits below). |
| DRAFT (PF-99) | README.md, new section "Demo or real run", the sentences under the table | The first page has two ways in: "Try the demo" and "Find leads". The demo sends nothing and needs no sign-up. |
| DRAFT (PF-99) | README.md, "Status and limits", new bullet | **The new email instructions are untried.** The 17 December wording (greet by first name, open with the found reason, under 90 words) is checked by code only where AI is off. A paid check on 8 invented leads, old email against new for blind rating, is prepared and not yet run, so it is not known whether the AI writes better emails now. |
| DRAFT (PF-99) | README.md, "Status and limits", new bullet (the counts, which were the end of the bullet "Not tried yet") | **Tests.** On 17 December 2026, 3,211 small code tests passed, and 467 browser tests passed with 23 skipped; one more browser test timed out on a slow machine and passed when run alone straight after. |
| DRAFT (PF-99) | README.md, "Demo or real run", the table (five rows: leads, customer profile, work email, first email, company research; each says what the demo does and what a real run does) | See README.md. Every cell restates what docs/DETAILS.md and the privacy page already say. |

## PF-100b: the profile suggestion after a real run (lib/icp/messages.ts)

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-100b) | the notes under a suggested profile, when the words a company size rests on count places (locations, stores), not people; {words} is the quote | Company size left open: “{words}” counts places, not employees. Choose a size yourself. |
| APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-100b) | lib/ranking/titleRules.ts, OTHER_FUNCTION_PHRASES (docs/RANKING.md): job-title words that mean other work than the buyer role asked | corporate development, business development, strategy, administrative, administration, corporate affairs, investor relations, communications, public relations, treasury, tax, real estate |

## PF-101 (UX-1): one wording for the access code, and one note under the two buttons (lib/access/where.ts, app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-101) | everywhere the code is asked for or mentioned: the box under its note, the privacy page's section "With an access code: live features", the README (replaces "The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com."; no word about a CV; the address is a mail link) | Needs an access code. Ask for one at contact@chinmaykashyap.com. |
| APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-101) | the first page, the one note under the two buttons (Try the demo, Find leads); the address is a mail link; replaces the note "The demo uses invented people and companies. No lead database is searched and no email is sent.", the line "On the demo you choose an example instead of describing your business." and the line "Needs the access code" under Find leads | The demo uses invented people and companies and needs no code. Finding real leads needs an access code. Ask for one at contact@chinmaykashyap.com. |
| APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-101) | a draft's panel, why a template | A draft by AI needs the access code. Type it in the “Access code” box. Needs an access code. Ask for one at contact@chinmaykashyap.com. |
| APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-101) | APP_MESSAGES.wrong_access_code | That access code is not right. Check it and type it again. Needs an access code. Ask for one at contact@chinmaykashyap.com. |
| APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-101) | APP_MESSAGES.too_many_tries | Too many wrong codes. Try again in 15 minutes. Needs an access code. Ask for one at contact@chinmaykashyap.com. |
| APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-101) | APP_MESSAGES.email_needs_access | Email lookup needs the access code. Type it in the “Access code” box. Needs an access code. Ask for one at contact@chinmaykashyap.com. |
| APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-101) | RESEARCH_MESSAGES.access | Company research needs the access code. Nothing was sent to the AI. Type the code in the “Access code” box. Needs an access code. Ask for one at contact@chinmaykashyap.com. |
| APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-101) | PROFILE_MESSAGES.access | Suggesting a profile from your own text needs the access code. Try one of the examples. Needs an access code. Ask for one at contact@chinmaykashyap.com. |
| APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-101) | README.md, "Researching a real company is a live feature." (the sentence before the access-code line, in "How the demo and a real run differ") | Researching a real company is a live feature. |
| APPROVED (2026-12-17, by the reviewer, an AI model, at the owner's request; not the owner's approval; PF-101) | README.md, "Status and limits", the sentence before the access-code line | The demo needs no sign-up and ranks invented people and companies. Real search, email lookup, company research and AI drafts are live features. I give the code to people I choose. |

## PF-106: your own list (app/import, lib/csv)

**DRAFT until the reviewer or the owner approves it.** A sentence that replaces an older one says so in the older row.

| Status | Where | Sentence |
| - | - | - |
| DRAFT (PF-106) | app/wording.ts, UI.importNote | Your file is read in this browser and is not uploaded. Once ranked, its leads are saved in this browser until you delete them in Saved lists, so anyone using this browser can see them. Without an access code, a draft for one of them is made in this browser and nothing is sent for it. |
| DRAFT (PF-106) | app/wording.ts, UI.importColumnsNeeded | Needed: a name (Full Name, or First Name and Last Name) and a Company. German names such as Vorname, Nachname, Firma, Funktion, Branche and Mitarbeiter are read too. |
| DRAFT (PF-106) | app/wording.ts, UI.importColumnsCountry | A plain Country, Land or City column is not read by itself: in most files it says where the person lives. For a country column the page asks you. |
| DRAFT (PF-106) | app/wording.ts, UI.importDrop | Drop your file here, or choose it. |
| DRAFT (PF-106) | app/wording.ts, UI.importFormats | CSV, up to 2 MB. From Excel: File, Save as, CSV UTF-8. |
| DRAFT (PF-106) | app/wording.ts, UI.importChosen | File read: {name} |
| DRAFT (PF-106) | app/wording.ts, UI.importExcel | This is an Excel workbook, not a CSV file. In Excel choose File, Save as, CSV UTF-8, then choose that file here. |
| DRAFT (PF-106) | app/wording.ts, UI.importNotCsv | This is not a CSV file. Export your list as CSV, then choose that file. |
| DRAFT (PF-106) | app/wording.ts, UI.importColumnsYours | Your columns, and what each is read as |
| DRAFT (PF-106) | app/wording.ts, UI.importNotInFile | Not in my file |
| DRAFT (PF-106) | app/wording.ts, UI.importExample | {column} (for example: {value}) |
| DRAFT (PF-106) | app/wording.ts, UI.importAsk | Is the column “{column}” the country where the company is? It is not read until you say so. |
| DRAFT (PF-106) | app/wording.ts, UI.importAskYes | Yes, the company's country |
| DRAFT (PF-106) | app/wording.ts, UI.importAskNo | No, leave it out |
| DRAFT (PF-106) | app/wording.ts, UI.importReadAs | Read as |
| DRAFT (PF-106) | app/wording.ts, UI.importReadAsOne | “{from}” as {to} ({count}) |
| DRAFT (PF-106) | app/wording.ts, UI.importNotRead | Could not be judged, so these count as not stated |
| DRAFT (PF-106) | app/wording.ts, UI.importNotReadOne | {field} “{from}” ({count}) |
| DRAFT (PF-106) | app/wording.ts, UI.importRepeats | {count} people appear more than once (for example rows {rows}). All rows are kept: check before you write twice. |
| DRAFT (PF-106) | app/wording.ts, UI.importSkippedShow | Show the skipped rows |
| DRAFT (PF-106) | app/wording.ts, UI.confirmForList | Confirm profile and rank my list |
| DRAFT (PF-106) | app/wording.ts, UI.importConsent | Before you write to anyone on your list, check that you may. In Germany cold email can need prior consent. |
| DRAFT (PF-106) | app/wording.ts, UI.fieldFullName | Full name |
| DRAFT (PF-106) | app/wording.ts, UI.fieldCountry | Company country |
| DRAFT (PF-106) | lib/csv/messages.ts, IMPORT_MESSAGES.no_name_column | No column with a person's name was found. Choose it under “Your columns”, or add a Full Name column to the file. |
| DRAFT (PF-106) | lib/csv/messages.ts, IMPORT_MESSAGES.no_company_column | No column with a company name was found. Choose it under “Your columns”, or add a Company column to the file. |
| DRAFT (PF-106) | app/privacy/text.ts, the public demo (replaces the CSV line) | A CSV file you load is read in your browser and is not uploaded. Without an access code, a draft for one of its leads is made in your browser and nothing is sent for it. Asking for an email address or company research for one of its leads, or for a draft with a code, sends that lead's details to Pipefinch's server. |
| DRAFT (PF-106) | lib/csv/words.ts, GERMAN_INDUSTRIES: a German industry word in a file, and the value it is read as | lebensmittel = food production, lebensmittelindustrie = food production, lebensmittelherstellung = food production, süßwaren = food production, backwaren = food production, feinkost = food production, getränke = food & beverages, getränkeindustrie = food & beverages, molkerei = dairy, milchwirtschaft = dairy, kosmetik = cosmetics, logistik = logistics and supply chain, spedition = logistics and supply chain, gesundheitswesen = hospital & health care, pflege = hospital & health care, maschinenbau = machinery, bauwesen = construction, baugewerbe = construction, softwareentwicklung = computer software, großhandel = wholesale, einzelhandel = retail, automobilindustrie = automotive, chemie = chemicals, chemieindustrie = chemicals, pharmaindustrie = pharmaceuticals, versicherung = insurance, versicherungen = insurance, energieversorgung = utilities, bildung = education management, gastronomie = restaurants, immobilien = real estate, werbung = marketing and advertising, landwirtschaft = farming, verpackung = packaging and containers, kunststoff = plastics, elektrotechnik = electrical/electronic manufacturing, medizintechnik = medical devices, unternehmensberatung = management consulting, telekommunikation = telecommunications, textil = textiles, möbel = furniture |
| DRAFT (PF-106) | lib/csv/words.ts, COUNTRY_CODES | de = germany, at = austria, ch = switzerland, gb = united kingdom, ie = ireland, nl = netherlands, fr = france |
| DRAFT (PF-106) | lib/ranking/titleRules.ts (docs/RANKING.md): German production, plant and technical heads read as operations (director where the word means head), and field service | produktionsleiter, produktionsleitung, leiter produktion, fertigungsleiter, leiter fertigung, werksleiter, werkleiter, werksleitung, betriebsleiter, betriebsleitung, technischer leiter, technische leitung, leiter technik, field service (and the female forms) |
| DRAFT (PF-106) | lib/ranking/titleRules.ts (docs/RANKING.md): read as human resources | leiter personal, leiterin personal, leitung personal, personalleitung, "People & Culture" |
| DRAFT (PF-106) | app/wording.ts, UI.slowAnswer | This is taking longer than usual. Wait, or reload the page and try again. |
| DRAFT (PF-106) | app/wording.ts, UI.offline | No connection. Stay on this page: a link may not open until you are back online. |
| DRAFT (PF-106) | app/wording.ts, UI.descriptionFull | The box is full. Anything after 2,000 characters was left out. |
| DRAFT (PF-106) | app/wording.ts, UI.leaveOutOver | Only the first {max} entries are used. {n} more are not: shorten the list. |
| DRAFT (PF-106) | app/wording.ts, UI.leaveOutWrongLength | {n} lines are not used: each needs 2 to 100 characters. |
| DRAFT (PF-106) | app/wording.ts, UI.andMore | and {n} more |
| DRAFT (PF-106) | app/wording.ts, UI.alreadyOnOutreach | Already on the outreach board. |
| DRAFT (PF-106) | app/wording.ts, UI.moreSummary | More (optional): your company, companies to leave out, industries |
| DRAFT (PF-106) | app/wording.ts, UI.knownIndustriesNoteNoAi | Optional, up to 5. They are put into the profile form. |
| DRAFT (PF-106) | app/wording.ts, UI.noneNamed | Your text names none. |
| DRAFT (PF-106) | app/privacy/text.ts, what is kept | What you type on Find leads is also kept in this browser for the open tab, so that a reload does not lose it. Closing the tab removes it. |
| DRAFT (PF-106) | app/wording.ts, UI.download | Export picked |
| DRAFT (PF-106) | app/wording.ts, UI.researchScore | Research score: {score} out of 10 |
| DRAFT (PF-106) | app/wording.ts, UI.rowMisses | Misses: {points} |
| DRAFT (PF-106) | app/wording.ts, UI.rowUnknown | Unknown: {points} |
| DRAFT (PF-106) | app/wording.ts, UI.rowAll | All match |
| DRAFT (PF-106) | app/wording.ts, UI.rowNew | New in role |
| DRAFT (PF-106) | app/wording.ts, UI.shortSize | size |
| DRAFT (PF-106) | app/wording.ts, UI.shortRole | role |
| DRAFT (PF-106) | app/wording.ts, UI.shortLevel | level |
| DRAFT (PF-106) | app/wording.ts, UI.orderNote | Order: fit first, then new in role, points matched, newest check date, name. |
| DRAFT (PF-106) | app/wording.ts, UI.askedFor | You asked for {point}: {values}. |
| DRAFT (PF-106) | app/wording.ts, UI.fitRule | Strong: every point matches. Medium: the role matches and only one other point is missed or unknown. Otherwise Low. |
| DRAFT (PF-106) | app/wording.ts, UI.showOnly | Show only: {what} |
| DRAFT (PF-106) | app/wording.ts, UI.researchScoreNote | Not the fit above: up to 7 points for the profile, up to 3 for reasons to call found on the website. |
| DRAFT (PF-106) | app/wording.ts, UI.draftNoticeOwn | Made in your browser from this lead's details. Nothing is sent. |
| DRAFT (PF-106) | app/wording.ts, UI.ownBadge | Your own list |
| DRAFT (PF-106) | app/wording.ts, UI.ownBadgeShort | Your list |
| DRAFT (PF-106) | app/wording.ts, UI.demoBadgeShort | Demo |
| DRAFT (PF-106) | app/wording.ts, UI.countryNotStated | Country not stated |
| DRAFT (PF-106) | app/wording.ts, UI.searchList | Search name or company |
| DRAFT (PF-106) | app/wording.ts, UI.seeRanked | See your ranked list ({count}) |
| DRAFT (PF-106) | app/wording.ts, UI.importSavedEarlier | The files you ranked earlier are in |
| DRAFT (PF-106) | app/wording.ts, UI.importSkippedDownload | Download the skipped rows (CSV) |
| DRAFT (PF-106) | app/wording.ts, UI.noDemoFit | None of the invented demo leads fit this profile. Rank your own list instead, or try an example. |
| DRAFT (PF-106) | app/wording.ts, UI.missedMost | Missed most often: {point} ({count} of {total}). Loosen it on Find leads to see more. |
| DRAFT (PF-106) | lib/search/messages.ts, APP_MESSAGES.too_many_requests | Too many requests from your connection. Wait a minute, then try again. |
| DRAFT (PF-106) | app/wording.ts, UI.describeHome | Say what you sell, confirm the customer you want, and get a ranked list of leads with a reason for each. |
| DRAFT (PF-106) | app/wording.ts, UI.describeFind | Describe your business or start from an example, and check the customer profile your leads are ranked against. |
| DRAFT (PF-106) | app/wording.ts, UI.describeLeads | Ranked leads, each with the points it matches and misses. Export them for HubSpot or Pipedrive. |
| DRAFT (PF-106) | app/wording.ts, UI.describeSaved | The profiles, ranked lists and drafts saved in this browser. |
| DRAFT (PF-106) | app/wording.ts, UI.describeOutreach | The leads you picked, with where each stands. Kept in this browser. |
| DRAFT (PF-106) | app/wording.ts, UI.describeImport | Rank your own CSV list against a customer profile. The file is read in your browser and is not uploaded. |
| DRAFT (PF-106) | app/wording.ts, UI.describeSettings | Your sign-off name, the theme, your CRM webhook, and deleting what this browser keeps. |
| DRAFT (PF-106) | app/wording.ts, UI.describePlans | What Pipefinch could cost. Nothing is sold here. |
| DRAFT (PF-106) | app/privacy/text.ts, with an access code | When you press 'Confirm profile and find leads', People Data Labs receives the filters of your confirmed profile (industries, company sizes, headquarters countries, buyer roles and levels, and what to leave out) and the number of leads asked for, at most 5. It does not receive your description. |
| DRAFT (PF-106) | app/privacy/text.ts, with an access code | When you press 'Suggest my customer profile', Groq receives your business description. When you press 'Draft first email', the AI service receives the lead's name, job title, role, level, company name, size, industry and headquarters, with your description, your buyers and the language. |
| DRAFT (PF-106) | app/privacy/text.ts, with an access code | If you give your company's website, the server reads up to 3 public pages of it when you press 'Suggest my customer profile', as far as the site's rules for robots allow, and the AI service receives their text, which may name people, together with your description. If the site cannot be read, only your description is sent. The profile is still yours to change and confirm. |

## PF-107: rank your own list, the third way in (app/page.tsx, app/import)

**DRAFT until the reviewer or the owner approves it.**

| Status | Where | Sentence |
| - | - | - |
| DRAFT (PF-107) | app/wording.ts, UI.ownHeading | Already have a list? |
| DRAFT (PF-107) | app/wording.ts, UI.ownText | A CSV from a trade fair, your CRM or an old customer file is ranked against the customer you describe, with a reason on every line. |
| DRAFT (PF-107) | app/wording.ts, UI.ownPrivacy | Your browser reads the file; it is not uploaded. No code is needed. |
| DRAFT (PF-107) | app/wording.ts, UI.ownCaseStudy | Case study: how Pipefinch was built |
| DRAFT (PF-107) | app/wording.ts, UI.rulePoints | Five points are checked: industry, company size, country, buyer role and buyer level. |
| DRAFT (PF-107) | app/wording.ts, UI.importStepsName | Steps |
| DRAFT (PF-107) | app/wording.ts, UI.importStepFile | Choose your file |
| DRAFT (PF-107) | app/wording.ts, UI.importStepWho | Say who you sell to |
| DRAFT (PF-107) | app/wording.ts, UI.importStepList | Get your ranked list |
| DRAFT (PF-107) | app/wording.ts, UI.importSavedFirst | Saved in this browser: the first {max} of {count}. Export the list to keep all of it. |
| DRAFT (PF-107) | app/wording.ts, UI.savedOnly | the first {count} kept |
| DRAFT (PF-107) | app/wording.ts, UI.forListLine | First say who you sell to: fill in the profile yourself, or start from an example. Then confirm it, and your list is ranked. |
| DRAFT (PF-107) | app/wording.ts, UI.showMore | Show {count} more ({left} left) |
