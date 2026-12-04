# Wording

Every sentence a user can read, and every instruction text given to an AI, is a **DRAFT** until the owner approves it. Approval is one dated line in docs/DECISIONS.md; then mark the row APPROVED here.

`tests/repoRules.test.ts` fails when a sentence in the code is missing from this list.

## The frame of the app (app/Shell.tsx, app/TopBar.tsx, app/ThemeSwitch.tsx, app/Footer.tsx, app/wording.ts)

On every screen but the first page: a sidebar (a drawer on a phone), a top bar with the screen's title, and the footer.

| Status | Where | Sentence |
| - | - | - |
| DRAFT | name of the sidebar's links, for screen readers | Main |
| DRAFT | the name | Pipefinch |
| DRAFT | sidebar links, also the screens' headings and top-bar actions | "Find leads", "Leads", "Saved lists", "Import CSV", "Settings", "Privacy" |
| DRAFT | badge at the bottom of the sidebar while no live data is switched on | Demo data |
| DRAFT | name of the phone's drawer, for screen readers | Menu |
| DRAFT | phone menu button, and the button that closes the drawer (screen readers) | "Open menu", "Close menu" |
| DRAFT | button that closes a lead's panel (screen readers) | Close |
| DRAFT | theme list, and its name | "Theme", "System", "Light", "Dark" |
| DRAFT | theme button in the top bar ({theme} is the present choice) | Change theme (now: {theme}) |
| DRAFT | name of the footer's links, for screen readers | Footer |
| DRAFT | footer link | Privacy |
| DRAFT | link after each short line about what a button sends, to /privacy | What is sent? |

## The leads page and a lead's panel (/results, app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| DRAFT | default tab title | Pipefinch — demo mode |
| DRAFT | description | A B2B sales workspace. This version shows invented demo data only. |
| DRAFT | tab title | Pipefinch — leads |
| DRAFT | page heading | Leads |
| DRAFT | notice | Every person and company below is invented. No lead database is searched and no email is sent. |
| DRAFT | profile heading, the example list | Example profile (fixed for this demo) |
| DRAFT | profile heading, a searched list | Your confirmed profile |
| DRAFT | profile row | Industries |
| DRAFT | profile row | Company size |
| DRAFT | profile row | Company HQ country |
| DRAFT | profile row | Buyers |
| DRAFT | profile row | Left out: job titles containing |
| DRAFT | rule heading, opens the rule | How fit is decided |
| DRAFT | rule | High: every point is met. |
| DRAFT | rule | Medium: the buyer role is met, and exactly one other point is not met or has no evidence. A known buyer level that is not asked for is always Low. |
| DRAFT | rule | Low: everything else. |
| DRAFT | rule | “No evidence” means the record does not say. It never counts as met. |
| DRAFT | table name, demo leads | Demo leads (invented) |
| DRAFT | table name, live data (not reachable from the public demo) | Leads |
| DRAFT | heading under the table | Left out by the example profile |
| DRAFT | name of the filters, for screen readers, and the filters | "Filters", "Fit", "Country", "Industry" |
| DRAFT | a filter that shows everything | All |
| DRAFT | how many the filters show | {shown} of {total} leads |
| DRAFT | nothing passes | No lead passes these filters. |
| DRAFT | columns | "Select", "Name", "Company", "Industry", "Size", "Country", "Fit" |
| DRAFT | tick box over the column (screen readers) | Select all shown leads |
| DRAFT | tick box of a row, followed by the person's name (screen readers) | Select |
| DRAFT | fit badge in the table, and in the fit filter | "High", "Medium", "Low" |
| DRAFT | fit badge in the panel | "High fit", "Medium fit", "Low fit" |
| DRAFT | name of the panel, for screen readers | Lead details |
| DRAFT | headings in the panel | "Person", "Company", "Why this fit" |
| DRAFT | a reason's point | "Industry", "Company size", "Company HQ country", "Buyer role", "Buyer level" |
| DRAFT | a reason that is met | {point} matches: {value} |
| DRAFT | a reason that is not met | {point} does not match: {value} |
| DRAFT | a reason where the record is silent | {point}: the record does not say |
| DRAFT | a reason where the record's value proves nothing | {point}: cannot be judged from: {value} |
| DRAFT | after a reason read from the title, in brackets | "from job title" |
| DRAFT | reason, with a profile that accepts any industry | Any industry is accepted |
| DRAFT | reason, with a buyer without a role | Any role is accepted at this level |
| DRAFT | missing value (lib/leads/display.ts) | Not stated |
| DRAFT | size (lib/leads/display.ts) | "1–10 people", "1,001–5,000 people", "10,001+ people" |
| DRAFT | nothing to show, after a profile was changed or deleted | No list yet |
| DRAFT | under that | Confirm a customer profile and its ranked leads appear here. |

A reason in the panel reads "Industry matches: computer software", and under it the field name of the lead record as it is: "company.industry = computer software". A reason read from the title reads "Buyer level matches: Vertriebsleiter (from job title)" over "person.jobTitle = Vertriebsleiter".

## Find leads (/start, app/wording.ts)

Role, level and industry values are shown as our lists write them (an underscore becomes a space). The "demo leads" notice above a searched list is the leads page's notice followed by "demo caveat", or by "demo leads of an example" when an example's description was used. /profile now leads here.

| Status | Where | Sentence |
| - | - | - |
| DRAFT | tab title | Pipefinch — find leads |
| DRAFT | page heading | Find leads |
| DRAFT | in the empty right column | Your customer profile appears here. Suggest it from your description, choose an example, or fill it in yourself. |
| DRAFT | text box label | What does your business sell, and to whom? |
| DRAFT | counter, after the numbers | "characters" |
| DRAFT | example menu | Try an example |
| DRAFT | example menu, first entry | Choose an example |
| DRAFT | **by the suggest button: what is sent** | Sends your text to Pipefinch's server, and to Groq if AI is on. Leave out names and contact details. |
| DRAFT | button | Suggest my customer profile |
| DRAFT | button while waiting | Suggesting a profile… |
| DRAFT | list under "AI is switched off" | Examples you can try |
| DRAFT | demo examples in the menu (lib/demo/examples.ts, PF-8) | "Sample Dispatch (United States)", "Example Chill (United Kingdom)", "Demo Ledger (India)", "Exempel Mätning (Sweden)", "Muster Sensorik (Germany)", with their invented descriptions |
| DRAFT | no answer from the server | The server could not be reached. Try again. |
| DRAFT | heading | Check and change the profile |
| DRAFT | screen readers only | A profile is ready to check. |
| DRAFT | where a profile came from | Suggested by AI from your text. Check every field before you confirm. |
| DRAFT | where a profile came from | A fixed example profile, written by hand. No AI was used. |
| DRAFT | before the notes (the AI's remarks, and what Pipefinch left out) | Notes |
| DRAFT | before a quote | From the text |
| DRAFT | field without a quote | not enough information |
| DRAFT | field name | Never sell to these industries |
| DRAFT | tick box | Any industry |
| DRAFT | empty field | Nothing chosen |
| DRAFT | buyer without a level | No level chosen: any level |
| DRAFT | field name | Levels |
| DRAFT | buttons | "Add", "Remove" |
| DRAFT | lists | "Add an industry", "Add a company size", "Add a country", "Add a buyer role", "Add a level", "Add an industry to leave out" |
| DRAFT | screen readers only, before a number | "Buyer" |
| DRAFT | **by the confirm button: what is sent** | Sends the profile, not your text, to Pipefinch's server. Saved in this browser. |
| DRAFT | button, in the bar at the bottom | Confirm profile and find leads |
| DRAFT | button while waiting | Searching… |
| DRAFT | before the empty fields | Fill these before you confirm |
| DRAFT | demo caveat | The demo leads were not made for your profile, so many may fit poorly. |
| DRAFT | demo leads of an example | These demo leads were invented to go with the example you chose. |
| DRAFT | heading under a searched table | Left out by your profile |
| DRAFT | a buyer without a role: its name in the profile | any role (owners and top managers) |
| DRAFT | a buyer without a role that has neither owner nor cxo | a buyer without a role needs the level owner or cxo |
| DRAFT | button that opens an empty profile form | Fill it in myself |
| DRAFT | where a profile came from | Filled in by you. No AI was used. |
| DRAFT | screen readers only | A form is ready to fill in. |
| DRAFT | label of the picker on the description step, and name of its chosen list | Industries you already know |
| DRAFT | under that label | Optional, up to 5. They replace the AI's industries and are not sent to the AI. |
| DRAFT | industry picker: placeholder | Type to search industries |
| DRAFT | industry picker: nothing matches | No industry matches your search. |
| DRAFT | industry picker: the most are chosen | That is the most you can choose. Remove one to add another. |
| DRAFT | under the industries the user picked before the AI, in place of a quote | "chosen by you" |
| DRAFT | warning under both industry fields, once for each industry that is in both | You chose {industry} and also 'never sell to' {industry}. Leads in {industry} will be left out. |

The industry picker's labels in the profile form are "Add an industry" and "Add an industry to leave out", listed above.

### Industry groups (lib/leads/industryGroups.ts)

Pipefinch's own headings over the lead database's 147 industry names, shown in the picker while the search box is empty.

| Status | Group |
| - | - |
| DRAFT | Health |
| DRAFT | Finance and insurance |
| DRAFT | Industry and manufacturing |
| DRAFT | Transport and logistics |
| DRAFT | Food, drink and hospitality |
| DRAFT | Technology and media |
| DRAFT | Retail and consumer |
| DRAFT | Public sector and education |
| DRAFT | Professional services |
| DRAFT | Energy, farming and materials |
| DRAFT | Arts, sport and leisure |

## Working screens: Owner mode (app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| DRAFT | heading, opens the field | Owner mode |
| DRAFT | field name | Access code |
| DRAFT | under the field | Unlocks live search, email lookup and AI drafts where the server allows them. The code is kept only in this page's memory and is forgotten when you reload. |
| DRAFT | how many leads a search asks for, shown once a code is typed | Leads to ask for (a live search costs one credit per lead) |

## Working screens: picking and email lookup (app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| DRAFT | bar over the table while leads are ticked, its name (screen readers) | Selected leads |
| DRAFT | in that bar, after the number | selected |
| DRAFT | in that bar, when a filter hides some of them | {count} not shown by the filters |
| DRAFT | button that unticks everything | Clear |
| DRAFT | **by the button in the panel: what is sent** | Sends first name, last name and company web address to Pipefinch's server. Nothing is sent for demo leads. |
| DRAFT | button | Find email |
| DRAFT | button while waiting | Looking up… |
| DRAFT | before an address | Work email |
| DRAFT | before an address the record already has | Email in the record |
| DRAFT | after an address | verified |
| DRAFT | after an address | guessed, not verified |
| DRAFT | after an address | not checked |
| DRAFT | under a demo result | Invented demo result. No lookup was made. |
| DRAFT | link, shown when the record has a LinkedIn address | Open on LinkedIn |

## Working screens: email draft (app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| DRAFT | **by the button in the panel: what is sent** | Sends this lead's details and your description and buyers to Pipefinch's server, and to Groq if AI is on and your code is right. |
| DRAFT | field name (screen readers) | Language |
| DRAFT | choice | English |
| DRAFT | choice | German |
| DRAFT | button | Draft first email |
| DRAFT | button while waiting | Drafting… |
| DRAFT | heading, followed by the person's name | Email draft for |
| DRAFT | above an AI draft | Drafted by AI and checked by code. The checks can miss things: read it before you use it. |
| DRAFT | above a template | Template made by code from the record's fields. No AI was used. |
| DRAFT | why a template | AI is switched off. |
| DRAFT | why a template | A draft by AI needs the access code. |
| DRAFT | field name | Subject |
| DRAFT | screen readers only | Email text |
| DRAFT | list name | Facts from the record used in this draft |
| DRAFT | **on every draft** (the reviewer's sentence) | Pipefinch never sends emails. In Germany and the EU, cold email to businesses can need prior consent — check before you send. |
| DRAFT | button | Copy |
| DRAFT | after copying | Copied. |
| DRAFT | when copying is refused | Copying did not work. Select the text and copy it yourself. |

## Working screens: download (app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| DRAFT | button in the top bar, opens the two choices | Export |
| DRAFT | over the choices, with nothing ticked | All shown leads: {count} |
| DRAFT | over the choices, with leads ticked | Selected leads: {count} |
| DRAFT | field name in the bar of selected leads (screen readers) | File for |
| DRAFT | choice | HubSpot |
| DRAFT | choice | Pipedrive |
| DRAFT | button in the bar of selected leads | Export CSV |

## Working screens: Import page (/import) (app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| DRAFT | tab title | Pipefinch — import |
| DRAFT | page heading | Import CSV |
| DRAFT | heading over the file field | Rank your own list |
| DRAFT | **notice: what is sent where** | Your CSV file is read in this page and is not uploaded. Once ranked, its leads are saved in this browser until you delete them in Saved lists. Finding or drafting an email for a lead sends that lead's details, as said in the lead's panel. |
| DRAFT | link to "Find leads" without a confirmed profile | Set up a customer profile |
| DRAFT | field name | CSV file |
| DRAFT | file over the limit | That file is too large. The limit is 2 MB. |
| DRAFT | file that cannot be opened | The file could not be read. |
| DRAFT | before the number | Leads read |
| DRAFT | before the number | Rows skipped |
| DRAFT | table name | Skipped rows |
| DRAFT | column | Row |
| DRAFT | column | Why |
| DRAFT | before the column names | Columns not used |
| DRAFT | without a confirmed profile | Confirm a customer profile first. Your imported leads are then ranked against it. |
| DRAFT | when no row could be used | No leads could be read from this file. |
| DRAFT | heading | Ranked against your confirmed profile |
| DRAFT | table name | Imported leads |
| DRAFT | screen readers only | The file has been read. |
| DRAFT | a buyer with no level chosen | any level |

## Landing page (/, app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| DRAFT | page title | Pipefinch — know who to sell to |
| DRAFT | **the one-line promise** | Know who to sell to this week, and why. |
| DRAFT | the line under it | Describe your business, check the customer profile, and get ranked leads with reasons you can check. |
| DRAFT | second button, to the public repository | View on GitHub |
| DRAFT | name of the small table beside the headline (screen readers) | Preview of the leads table |
| DRAFT | under that table | Invented leads. |
| DRAFT | heading over the three steps | How it works |
| DRAFT | step 1 | Describe your business |
| DRAFT | under step 1 | Say in two sentences what you sell, and to whom. |
| DRAFT | step 2 | Check the customer profile |
| DRAFT | under step 2 | Change anything that is wrong, then confirm it. No leads are searched before that. |
| DRAFT | step 3 | Get ranked leads and a first email |
| DRAFT | under step 3 | Each lead comes with reasons you can check against its record. Draft a first email, then send it yourself. |
| DRAFT | button | Try the demo |
| DRAFT | **the honest note** | The demo uses invented people and companies. No lead database is searched and no email is sent. |

## Privacy page (/privacy, app/privacy/text.ts)

| Status | Where | Sentence |
| - | - | - |
| DRAFT | page title | Pipefinch — privacy |
| DRAFT | page heading | Privacy |
| DRAFT | page intro | Plain facts about what this version of Pipefinch does with data. |
| DRAFT | section heading | Who runs it |
| DRAFT | Who runs it | Pipefinch is a personal portfolio project by Chinmay Ramesh Kashyap. |
| DRAFT | Who runs it | There is no contact address yet. |
| DRAFT | section heading | The public demo |
| DRAFT | The public demo | Every person and company the demo shows is invented. |
| DRAFT | The public demo | AI and live lead search are switched off. No lead database, email service or AI is called. Pipefinch sends nothing on to any other company. |
| DRAFT | The public demo | 'Send to my CRM' is the one way leads leave for another address: your browser posts the leads you picked to the webhook address you gave, only after you confirm. Pipefinch's server takes no part in it. |
| DRAFT | The public demo (new, PF-8) | 'Send to my CRM' sends, for each lead you picked: full name, first and last name, job title, company name, company web address, company country, LinkedIn link, the reasons, and the draft if there is one. Email addresses are not sent. |
| DRAFT | The public demo | Some buttons send what you typed to Pipefinch's own server, which answers and does not store it: your business description when you ask for a profile, the confirmed profile when you rank leads, and one lead's details with your profile and description when you ask for an email draft. |
| DRAFT | The public demo (new, PF-8) | Leave out names and contact details of people from your description. Choosing an example sends nothing. |
| DRAFT | The public demo (new, PF-8) | 'Find email' on a demo lead shows an invented result made in your browser, and nothing is sent for it. |
| DRAFT | The public demo | A CSV file you load is read in your browser and is not uploaded. Asking for an email address or a draft for one of its leads sends that lead's details to Pipefinch's server. |
| DRAFT | section heading | Owner mode, with live features |
| DRAFT | Owner mode | Live features work only where they are switched on and only with the owner's access code. They are meant for the owner's own computer. |
| DRAFT | Owner mode | Groq, an AI service, receives your business description when a profile is suggested. |
| DRAFT | Owner mode | For an email draft, Groq receives the lead's name, job title, role, level, company name, company size, industry and headquarters, with your business description, your buyers and the language. Pipefinch's instructions to the AI go with each request. |
| DRAFT | Owner mode | People Data Labs, a lead database, receives the search filters from your confirmed profile: industries, company sizes, headquarters countries, buyer roles and levels, and what to leave out, with the number of leads asked for. It does not receive your description. |
| DRAFT | Owner mode | Hunter, an email service, receives one picked person's first name, last name and company web address. |
| DRAFT | Owner mode | The keys for these services are kept in the server's settings. They are never sent to your browser. |
| DRAFT | Owner mode | The access code you type is sent with your requests to Pipefinch's server and is kept only in the open page. Reloading forgets it. |
| DRAFT | section heading | What is kept |
| DRAFT | What is kept | Pipefinch's server stores no descriptions, profiles, leads or email drafts. It keeps today's count of live calls in its memory, to hold daily limits. |
| DRAFT | What is kept | If an AI call fails, the server writes one line of technical detail to its log. The code is made to leave keys, names and the text that was sent out of that line. |
| DRAFT | What is kept | The company that hosts a copy of this site may keep its own technical logs. Pipefinch's code does not control those. |
| DRAFT | What is kept | Your browser keeps, in its own storage: confirmed profiles with your description, the last ranked list of each, email drafts, a log of downloads and sends, and the webhook address you gave. Anyone who can use this browser can see them. |
| DRAFT | What is kept | A list ranked from your own CSV file, or from a live search, is saved there too, with the people in it. |
| DRAFT | What is kept | A light or dark theme you choose is saved there as well. |
| DRAFT | What is kept (reworded, PF-8) | You can delete one profile on the Saved lists page, or everything on the Settings page. |
| DRAFT | What is kept | The access code and the keys for other services are never saved. |
| DRAFT | What is kept | Pipefinch sets no cookies and uses no analytics. |
| DRAFT | section heading | Email |
| DRAFT | Email | Pipefinch never sends emails. You copy a draft and send it yourself. |
| DRAFT | Email | 'Open on LinkedIn' opens LinkedIn in a new tab, only when you press it. |
| DRAFT | Email (new, PF-8) | 'View on GitHub' on the first page opens GitHub, only when you press it. |

## Saved lists (/workspace) and saving in the browser (app/wording.ts)

A saved profile's first name is made by code from its industries and headquarters countries, for example "restaurants · Germany, Austria" ("any industry" where any will do). The user can rename it.

| Status | Where | Sentence |
| - | - | - |
| DRAFT | link, page heading | Saved lists |
| DRAFT | tab title | Pipefinch — saved lists |
| DRAFT | top of the page, and in Settings | Saved in this browser only. Anyone who can use this browser can see it. |
| DRAFT | for a moment, before the browser has read | Reading what this browser has saved… |
| DRAFT | storage blocked | This browser does not allow saving, so nothing is kept. |
| DRAFT | nothing saved | Nothing is saved yet. Confirm a customer profile and it appears here. |
| DRAFT | link under that | Find leads |
| DRAFT | quiet note by a list or a draft | Saved in this browser. |
| DRAFT | a save that failed | This could not be saved in this browser. |
| DRAFT | section heading | Saved profiles and lists |
| DRAFT | columns | "Name", "Leads", "Saved on (UTC)", "Actions" |
| DRAFT | buttons | "Open", "Rename", "Delete", "Cancel" |
| DRAFT | field name | New name |
| DRAFT | button | Save name |
| DRAFT | question before deleting a profile | Delete this profile with its list and drafts? |
| DRAFT | button | Yes, delete |
| DRAFT | heading before a profile's name | Saved profile |
| DRAFT | above an opened profile | This is now your confirmed profile: your own CSV list is ranked against it too. |
| DRAFT | section heading | Saved drafts |
| DRAFT | before a lead's name | Saved draft for |
| DRAFT | no draft saved | No draft is saved yet. |
| DRAFT | above a saved demo list | These leads are invented. |
| DRAFT | table name of an opened list | Saved leads |
| DRAFT | above a list that was cut | Only the first 200 leads of this list were saved. |
| DRAFT | section heading | Downloads and sends |
| DRAFT | nothing logged | Nothing has been downloaded or sent yet. |
| DRAFT | columns | "Date (UTC)", "To", "Leads" |

## Settings (/settings, app/wording.ts)

| Status | Where | Sentence |
| - | - | - |
| DRAFT | tab title | Pipefinch — settings |
| DRAFT | page heading | Settings |
| DRAFT | section heading | Your CRM webhook |
| DRAFT | **under the address** | Nothing is sent until you confirm. |
| DRAFT | button | Save address |
| DRAFT | button | Remove address |
| DRAFT | after saving | Address saved in this browser. |
| DRAFT | after removing | Address removed from this browser. |
| DRAFT | section heading | Appearance |
| DRAFT | section heading | Your data |
| DRAFT | button | Delete everything |
| DRAFT | question before deleting everything | This deletes every saved profile, list, draft, the log and the webhook address from this browser. It cannot be undone. |
| DRAFT | button | Yes, delete everything |
| DRAFT | after deleting | Everything Pipefinch saved in this browser was deleted. |
| DRAFT | deleting failed | This could not be deleted. Clear this site's data in your browser's settings. |

## Send to my CRM (app/results/CrmSend.tsx, app/wording.ts)

{host}, {count}, {drafts} and {status} are filled in by code. docs/CRM-WEBHOOK.md is a draft too.

| Status | Where | Sentence |
| - | - | - |
| DRAFT | how the log names it | Webhook |
| DRAFT | button | Send to my CRM |
| DRAFT | field name | Webhook address (https) |
| DRAFT | under the field | The address of a webhook you set up, for example in n8n. It is kept in this browser only. |
| DRAFT | button | Continue |
| DRAFT | not an address | That is not a web address. Paste the whole address, starting with https://. |
| DRAFT | not https | Only addresses that start with https:// are accepted. |
| DRAFT | user name or password in the address | An address with a user name or password in it is not accepted. |
| DRAFT | **the question before sending** | Send to {host}? Leads: {count}, with an email draft: {drafts}. |
| DRAFT | **by the button: what is sent** | Sends names, company details, reasons and drafts from your browser. No email addresses. |
| DRAFT | buttons | "Yes, send", "Change address" |
| DRAFT | button while waiting | Sending… |
| DRAFT | success | Sent to {host}. Leads: {count}. |
| DRAFT | no answer | Sending to {host} failed. Check that the address is right and accepts requests from this page. The leads may or may not have arrived: look there before you send again. |
| DRAFT | error answer | {host} answered with an error (status {status}). Look there before you send again. |

## Profile suggestion: answers (lib/icp/messages.ts)

| Status | Kind | Sentence |
| - | - | - |
| DRAFT | ai_off | AI is switched off. Try one of the examples. |
| DRAFT | access | Suggesting a profile from your own text needs the access code. Try one of the examples. |
| DRAFT | daily_cap | Today's AI calls with the shared key are used up. Try one of the examples, or try again tomorrow. |
| DRAFT | bad_request | Describe your business in 20 to 2,000 characters. |
| DRAFT | not_set_up | The AI service is not set up on this server. |
| DRAFT | rate_limited | The AI service is busy. Wait a minute, then try again. |
| DRAFT | bad_response | The AI sent an answer we could not use. Try again. |
| DRAFT | unreachable | The AI service could not be reached. Try again later. |
| DRAFT | unknown | The profile suggestion failed. Try again later. |

What Pipefinch adds under the notes when a proposed value is not on its lists, for example: `Left out, not on Pipefinch's lists: industry "robots", country "Atlantis".`

| Status | Where | Sentence |
| - | - | - |
| DRAFT | start of the added line | Left out, not on Pipefinch's lists |
| DRAFT | before each value | "industry", "country", "industry to leave out" |
| DRAFT | a dropped buyer | "buyer without a role (levels:" followed by its levels, or "none" |

## The eval's five test businesses (lib/eval/businesses.ts)

Until PF-8 these were the demo's example menu; they are test data now. Invented businesses. The descriptions are the exact inputs of docs/quality/TEST-BUSINESSES.md (**DRAFT for the owner**, answer keys included). Each fixed profile is that key's "core" column; the quotes under its fields were chosen by hand by the builder.

| Status | Where | Sentence |
| - | - | - |
| DRAFT | names | "Kassenwerk (10 people)", "Lagerlicht (60 people)", "Prüfwerk Analytics (300 people)", "Nordlohn (1,200 people)", "Atlas Freight Systems (5,000 people)" |

## Lead database errors (lib/providers/messages.ts, `pdl`)

Shown on "Find leads" when a live search fails (owner mode only).

| Status | Kind | Sentence |
| - | - | - |
| DRAFT | bad_request | The lead database did not accept this search. Change the profile and try again. |
| DRAFT | auth | The lead database did not accept the key. Check the key in your settings. |
| DRAFT | out_of_credits | The lead database account has no credits left. |
| DRAFT | no_match | No people matched this profile. Try wider filters. |
| DRAFT | rate_limited | Too many searches in a short time. Wait a minute, then try again. |
| DRAFT | server | The lead database has a problem on its side. Try again later. |
| DRAFT | unreachable | The lead database could not be reached. Try again later. |
| DRAFT | bad_response | The lead database sent an answer we could not read. |
| DRAFT | unknown | The search failed for a reason we do not recognise. |

## Email service errors (lib/providers/messages.ts, `hunter`)

Shown in a lead's panel after "Find email". For a demo lead only "no_match" appears, as an invented result.

| Status | Kind | Sentence |
| - | - | - |
| DRAFT | bad_request | The email service did not accept these details. Check the name and company domain. |
| DRAFT | auth | The email service did not accept the key. Check the key in your settings. |
| DRAFT | out_of_credits | The email service account has reached its usage limit. |
| DRAFT | no_match | No work email was found for this person. |
| DRAFT | rate_limited | Too many email lookups in a short time. Wait a moment, then try again. |
| DRAFT | legal_block | This person has asked the email service not to process their data. Do not contact them using this tool. |
| DRAFT | pending | The email check is still running. Try again shortly. |
| DRAFT | try_later | The email could not be checked just now. Try again later. |
| DRAFT | server | The email service has a problem on its side. Try again later. |
| DRAFT | unreachable | The email service could not be reached. Try again later. |
| DRAFT | bad_response | The email service sent an answer we could not read. |
| DRAFT | unknown | The email lookup failed for a reason we do not recognise. |

## Pipefinch's own answers: search and email lookup (lib/search/messages.ts)

Sent by the API and shown by the working screens. The two "lookup_needs_…" sentences show in a lead's panel.

| Status | Kind | Sentence |
| - | - | - |
| DRAFT | search_bad_request | The search request was not understood. Check the profile and try again. |
| DRAFT | search_cap | The daily search limit of the shared key does not cover this search. Ask for fewer leads or try again tomorrow. |
| DRAFT | search_not_set_up | The shared lead database key is not set up. |
| DRAFT | wrong_access_code | That access code is not right. |
| DRAFT | own_keys_off | Using your own key is switched off here. |
| DRAFT | email_bad_request | The email request was not understood. Pick one lead and try again. |
| DRAFT | email_cap | Today's email lookups with the shared key are used up. Try again tomorrow. |
| DRAFT | email_not_set_up | The shared email service key is not set up. |
| DRAFT | email_data_off | Email lookup is switched off in this demo. |
| DRAFT | email_needs_access | Email lookup needs the access code. |
| DRAFT | lookup_needs_two_names | No email lookup for this lead: it needs a first and a last name. A full name is split only when it is exactly two words. |
| DRAFT | lookup_needs_domain | No email lookup for this lead: the company's web address is missing. |

## Email draft: answers (lib/email/draftMessages.ts)

Sent by `POST /api/draft`, shown above the template that takes the draft's place.

| Status | Kind | Sentence |
| - | - | - |
| DRAFT | rejected | The AI's draft was rejected and is not shown. |
| DRAFT | bad_request | The draft request was not understood. Confirm a profile and try again. |
| DRAFT | needs_description | A draft by AI needs your business description of 20 to 2,000 characters. |
| DRAFT | daily_cap | Today's AI calls with the shared key are used up. Use the template, or try again tomorrow. |
| DRAFT | not_set_up | The AI service is not set up on this server. |
| DRAFT | rate_limited | The AI service is busy. Wait a minute, then try again. |
| DRAFT | bad_response | The AI sent an answer we could not use. Try again. |
| DRAFT | unreachable | The AI service could not be reached. Try again later. |
| DRAFT | unknown | The email draft failed. Try again later. |

## Email draft: why our checks reject a draft (lib/email/draftMessages.ts)

Shown after the "rejected" sentence, at most four. Where a thing was found, it follows in quotation marks, for example: `It names a city that is not in the record or your description: “munich”.`

| Status | Kind | Sentence |
| - | - | - |
| DRAFT | empty | It has no subject or no text. |
| DRAFT | long | Its text is longer than 120 words. |
| DRAFT | subject | Its subject is longer than 100 characters. |
| DRAFT | fact | It lists a fact that is not what the record says |
| DRAFT | company | It names a company that is not in the record or your description |
| DRAFT | title | It names a job title that is not in the record or your description |
| DRAFT | city | It names a city that is not in the record or your description |
| DRAFT | country | It names a country that is not in the record or your description |
| DRAFT | industry | It names an industry that is not in the record or your description |
| DRAFT | name | It uses a name that is not in the record or your description |
| DRAFT | number | It states a number that is not in the record or your description |
| DRAFT | banned | It uses a phrase Pipefinch does not allow |
| DRAFT | link | It contains a link, a web address or an email address. |
| DRAFT | address | It guesses a form of address, which the record does not state |
| DRAFT | informal | The German text says “du”. It must use the formal “Sie”. |
| DRAFT | noSie | The German text never uses the formal “Sie”. |

The banned phrases themselves (flattery, invented familiarity, English and German) are the list BANNED_PHRASES in lib/email/draftWords.ts. **DRAFT** for the owner.

## Email template without AI (lib/email/template.ts)

The pieces of the email that code builds from the record. It reads: greeting + full name; why + (as + job title +) at + company + end; the gap in [brackets] for the user to write; the question; closing and name gap. The subject is "subject" + company, or "short" when that would be too long.

| Status | Piece | English | German |
| - | - | - | - |
| DRAFT | subject | "A question for" | "Eine Frage zu" |
| DRAFT | short | "A short question" | "Eine kurze Frage" |
| DRAFT | greeting | "Hello" | "Guten Tag" |
| DRAFT | why | "I am writing to you because you work" | "ich schreibe Ihnen, weil Sie" |
| DRAFT | as | "as" | "als" |
| DRAFT | at | "at" | "bei" |
| DRAFT | end | "." | "tätig sind." |
| DRAFT | gap | "[Add one sentence about what you offer and why it matters for this job.]" | "[Ergänzen Sie einen Satz zu Ihrem Angebot und dazu, warum es für diese Aufgabe zählt.]" |
| DRAFT | ask | "Would a 15-minute call next week be useful?" | "Passt Ihnen nächste Woche ein Gespräch von 15 Minuten?" |
| DRAFT | closing | "Kind regards" | "Mit freundlichen Grüßen" |
| DRAFT | sign | "[Your name]" | "[Ihr Name]" |

## CSV import (lib/csv/messages.ts)

Shown on the import page.

| Status | Kind | Sentence |
| - | - | - |
| DRAFT | empty_file | The file is empty. |
| DRAFT | no_name_column | The file has no column with a person's name. |
| DRAFT | no_company_column | The file has no column with a company name. |
| DRAFT | no_name | No name in this row. |
| DRAFT | no_company | No company name in this row. |
| DRAFT | too_many_cells | This row has more cells than the header row. |
| DRAFT | broken_quotes | The quotation marks in this row are broken. |
| DRAFT | unclosed_quote | A quotation mark is opened here and never closed. This row and the rest of the file could not be read. |
| DRAFT | unreadable | This row could not be read. |

## CSV export (lib/csv/export.ts)

Column names in the downloaded file ("Export"). A company size is written as for example "201-500 people"; the values of fit are "high", "medium", "low"; a reason reads "field: outcome (value)", or "field: outcome (title, role from job title)" and the same for level when it was read from the title.

| Status | File | Column names |
| - | - | - |
| DRAFT | HubSpot | "First name", "Last name", "Email", "Job title", "LinkedIn URL", "Company name", "Company domain name", "Industry", "LinkedIn company page", "Pipefinch industry", "Pipefinch full name" |
| DRAFT | Pipedrive | "Person - Name", "Person - First name", "Person - Last name", "Person - Email", "Person - Job title", "Person - LinkedIn URL", "Organization - Name", "Organization - Website", "Organization - Industry", "Organization - LinkedIn profile" |
| DRAFT | both | "Pipefinch role", "Pipefinch levels", "Pipefinch company size", "Pipefinch company HQ country", "Pipefinch company HQ city", "Pipefinch job start date", "Pipefinch last verified", "Pipefinch fit", "Pipefinch reasons", "Pipefinch email status", "Pipefinch name split" |
| DRAFT | both, value | "from full name" (in "Pipefinch name split": the first and last name in that row were split off the full name) |

## Server start (lib/access/codeRule.ts)

Seen by whoever starts the server, in its log. The value of the code is never shown.

| Status | Kind | Sentence |
| - | - | - |
| DRAFT | access code too short | PIPEFINCH_ACCESS_CODE is too short: it needs at least 24 characters. Use a long random code, or leave it unset. |

## AI instruction texts

**No real run until the owner approves the text.** Approval is one dated line in docs/DECISIONS.md.

| Status | Text | Where it lives |
| - | - | - |
| APPROVED (2026-12-04, second version) | Customer-profile instructions. The body is sent, with the industry list of lib/leads/vocab.ts put in its place; the title line is not sent. SHA-256, first 10 hex: `e51de7b701` for what is sent, `1070d2a3b4` for the file (both pinned in tests/aiModel.test.ts) | docs/wording/ICP-INSTRUCTIONS.md |
| DRAFT | The description is sent after it, between a line `<description>` and a line `</description>`, with nothing else added | lib/icp/propose.ts |
| DRAFT | The answer format: our field names and allowed values, no sentences | lib/icp/proposal.ts |
| APPROVED (rules 1 to 12 on 2026-12-03, rules 13 and 14 on 2026-12-04) | First-email instructions. The body is sent, the title line is not. SHA-256, first 10 hex: `2b0a7ba0c9` for what is sent, `f9016cf9e7` for the file (both pinned in tests/draft.test.ts) | docs/wording/EMAIL-INSTRUCTIONS.md |
| DRAFT | After it: the lead's facts between `<facts>` lines, the seller's description between `<seller>` lines, the buyers between `<buyers>` lines, and the language between `<language>` tags | lib/email/draft.ts |
| DRAFT | The email answer format: subject, body, factsUsed with a fixed list of field names, no sentences | lib/email/draft.ts |
