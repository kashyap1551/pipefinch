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
