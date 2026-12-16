# Morning

**Summary (written at the end of the night).** To be filled in.

---

# Steps for you (details; the summary above links here)

## PF-87: the 5-minute import test in a free HubSpot and a free Pipedrive account

What it is for: the tests prove the file is well formed and follows what the two help pages say. The pages are silent on a few things (a byte order mark, Pipedrive's header names, what happens to a leading apostrophe). Only a real import can settle them. The leads in the files are **invented** (the demo's), so the contacts you create are fake: delete them at the end.

1. Open https://pipefinch.vercel.app/start?example=US (or the app on your computer), press "Confirm profile and find leads", then **Export**, then **HubSpot**. Press **Export** and **Pipedrive** too. Two files land in Downloads: `pipefinch-hubspot.csv` and `pipefinch-pipedrive.csv`. Note the line under the headline: it says how many leads are in the file, and how many have no email address.
2. **HubSpot** (free account): Contacts, **Import**, "Start an import", "File from computer", "One file", "One object", object **Contacts**, upload `pipefinch-hubspot.csv`. On the mapping page look for and write down:
   - Did **First name, Last name, Email, Job title, LinkedIn URL, Company name** map by themselves? (Yes or no for each.)
   - Do the columns starting "Pipefinch" show as unmapped? (They should; choose "Don't import column".)
   - Does the first column read **First name** (not "ï»¿First name" or other odd letters at the front)? That settles the byte order mark.
   - Does HubSpot warn that rows have no email? (It should, for every demo lead: they have none yet.) Write what it says and how many rows it will import.
   - Finish the import. Open one contact with an umlaut in the name or company, if there is one, and check it reads right.
3. **HubSpot, companies**: do the same with object **Companies**; you need the columns **Company name** and **Company domain name**. Write down whether the domain came through as `name.example.com` and whether Industry stayed empty.
4. **Pipedrive** (free account): Settings, **Import data**, "From a spreadsheet", upload `pipefinch-pipedrive.csv`. On the mapping page write down which of **Person - Name, Person - First name, Person - Last name, Person - Email, Organization - Name, Organization - Website, Organization - Industry** Pipedrive mapped by itself (the pages do not say). Finish the import; check that people are linked to their organizations.
5. **Delete** the invented contacts, companies and people you made (select all from the import, delete).
6. Tell the reviewer: for each CRM, (a) what mapped by itself, (b) rows imported and rows skipped, with the CRM's reason, (c) anything odd. The report docs/rounds/PF-87-report.md has the list of what the pages say, so the reviewer can see what the test was meant to settle.

## PF-88: the meaning check (about 2 minutes, costs under 1 cent)

Nothing is turned on. The check is off, and the 20 test pairs have not been run on a real model.

1. **See the cost first (free):** in the Terminal, in the project folder, run `npm run pf88`. It prints the pairs, the model, the price and the estimated cost (about US$0.001; worst case US$0.006) and makes no call.
2. **Run it for real (your go):** `PF88_GO=yes npm run pf88`. It uses your own OpenRouter key from `.env.local` (you do not paste it anywhere) and **stops before the spend passes US$0.05**. It writes what the model said to `private/pf88/result.json`.
3. **Read the last lines.** The bar: at least 18 of 20 right, no pair that does not support judged "supports", at most 2 true pairs rejected. Tell the reviewer the lines, and which pairs missed.
4. **Do not turn the check on in the app yet.** The setting is `MEANING_CHECK_ENABLED=true`; it needs the instruction text docs/wording/MEANING-INSTRUCTIONS.md approved first (it is a DRAFT) and the run above to pass.

## PF-90: the user test kit (about 20 minutes to read, then you recruit)

Three files in `private/` (not in git): `USER-TEST-SCRIPT.md`, `USER-TEST-RECRUITING.md`, `USER-TEST-RESULTS-SHEET.md`.

1. Read the three files. Tell the reviewer in chat what to change, or "approved"; then a round can move them into docs/.
2. Ask six or seven people you know who sell for a small company. One person at a time, with the message in the recruiting file. Whether to give a thank-you is your call.
3. Book 30 minutes each. Have a stopwatch, the results sheet, and the demo address `https://pipefinch.vercel.app/start?example=US`.
4. Before the first session, write on the sheet your guess of the minutes from "lead opened" to "email I would send".
