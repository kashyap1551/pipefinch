# PF-87 report: the CSV export against the CRMs' import rules

16 December 2026. Branch `overnight-1216`. Round file with the pass bars: docs/rounds/PF-87.md (written before any change). No paid call.

## What the official pages say (read 16 December 2026)

| CRM | Rule | Page |
| - | - | - |
| HubSpot | "Be a .csv, .xlsx, or .xls file"; one sheet | https://knowledge.hubspot.com/import-and-export/set-up-your-import-file |
| HubSpot | "Be UTF-8 encoded if the file includes foreign language characters." | same |
| HubSpot | "Include a header row in which each column header corresponds to a property in HubSpot." | same |
| HubSpot | Contacts: "Email" (First name and Last name are extras). Companies: "at least one of Name or Company domain name" | same |
| HubSpot | Company domain name "only accepts values up to the top-level domain"; what follows is removed | same |
| HubSpot | Dates day-month-year, month-day-year or year-month-day with `/`, `-` or `.`; phone "+[country code][number]" | same |
| HubSpot | Fewer than 1,000 columns; free tools 20 MB and 500,000 rows a day; paid 512 MB and 1,048,576 rows a file | same |
| HubSpot | Several values in a cell are separated by semicolons; blank cells are ignored | same |
| HubSpot | Duplicates are avoided by a unique identifier (Email for contacts, Company domain name for companies) | https://knowledge.hubspot.com/import-and-export/import-objects |
| Pipedrive | XLS, XLSX or CSV; one tab; a header row; at most 200,000 rows and 50 MB | https://support.pipedrive.com/en/article/importing-data-into-pipedrive-with-spreadsheets |
| Pipedrive | People need a name; organizations need a name; "If mandatory fields are missing, the import won't create any items"; an email or phone number is recommended for people | https://support.pipedrive.com/en/article/importing-mandatory-fields |

**Not stated by the pages** (so not tested as rules, only recorded): a byte order mark; the delimiter, quoting and line breaks inside a value; the exact header names Pipedrive maps by itself (so our "Person - " and "Organization - " prefixes are unchecked); Pipedrive's date and phone formats; a cell that starts with `=`, `+`, `-` or `@`. Pipedrive's import-fields and mapping pages list fields by kind only (image lists, no header strings).

## What was done

- **tests/csvRules.test.ts** (30 tests): a rule table (each rule has its CRM and page; each silence has what we do and why), and checks on both files and the outreach board's file: UTF-8 with a byte order mark and a strict decode; an **independent RFC 4180 reader written in the test** reads the file back (commas, quotes, semicolons, line breaks and spaces at the ends of values come back identical); every row has the header's cell count; no header twice; fewer than 1,000 columns; no phone column; our own dates `YYYY`, `YYYY-MM` or `YYYY-MM-DD`; several values in a cell between semicolons; HubSpot: only documented default properties or "Pipefinch …" headers, a company name or domain on every row, a domain without scheme, path, query or space, an exact Industry option or empty; Pipedrive: a person's and an organization's name on every row; the largest file the app can make (66,000 leads, a generous ceiling for the 2 MB import limit) is under 20 MB, 50 MB and 200,000 rows.
- **Two findings, both fixed:**
  1. A record's company domain was written as it stood. HubSpot keeps only the part up to the top-level domain. The export now writes the cleaned domain in both files (`lib/csv/export.ts`). Nothing the app builds has a messy domain, so this is a guard.
  2. HubSpot's page says a contact needs an Email, and many leads have none yet. The file is not changed (dropping rows would lose leads the seller chose). The line after a download now says how many leads have no email and what the CRM's page says about it. **Two DRAFT sentences** (docs/WORDS-TO-APPROVE.md).
- **One bar amended and recorded** (docs/rounds/PF-87.md, "Amendment"): a start date of only a year is allowed, since it cannot be misread and a month would be invented.
- **The 5-minute manual import test** is in docs/MORNING.md.

## Checks

`npm run verify` before the commit: tsc OK, lint 0/0, 132 files, 3,114 tests, build OK. The full browser run of 16 December (port 3203, 32.5 minutes): **438 passed, 23 skipped, 0 failed**, including the two new tests of this round on a computer and a phone. This is also the clean full run that PF-86 lacked (its own run had four 30-second timeouts under load).

## Limits

- The pages were read by a helper that opens pages; the quotes above are its, and the pages may change.
- Nothing was imported into a real HubSpot or Pipedrive: the owner's manual test settles the byte order mark, Pipedrive's header names and the apostrophe guard.
- The test of file size uses invented rows with short values; real values are longer, but the import takes at most 2 MB of input, so the ceiling holds by a wide margin (the test passes with a factor of several to spare).

## The real import, 16 December 2026 (added by PF-96)

After this report was written, the reviewer imported the demo's export of 16 December (8 invented leads, none with an email address) into a free HubSpot and a free Pipedrive account. The results are as the reviewer reported them; the builder has not seen the two accounts.

### HubSpot (Contacts + Companies, one file)

- 8 rows, 13 new records (8 contacts, 5 companies), 8 associations, **0 errors**.
- Mapped by itself: First name, Last name, Email, Job title, LinkedIn URL, Company name, Company domain name, Industry, LinkedIn company page. The "Pipefinch …" columns stay unmapped. The byte order mark is fine.
- The contacts-only quick import does not map the company columns.
- HubSpot needs one of Email, First name or Last name to create a contact. An email is needed only to update an existing one. **So finding 2 above was wrong,** and so was the sentence it led to.

### Pipedrive

- 13 added, 3 organisations merged, 0 skipped. The byte order mark is fine.
- **Two columns mapped wrongly:** "Person - LinkedIn URL" went to Email (Work), and "Person - Job title" went to Person label.
- Industry stayed empty: our values are not in Pipedrive's industry list.
- HQ country and city mapped to the organisation address.

### What PF-96 changed

1. The line after a HubSpot download now reads: "Leads without an email address: {count}. HubSpot still imports them, but can't match them to contacts you already have, so importing the same file twice makes duplicates." (approved by the reviewer, an AI, at the owner's request, 16 December 2026).
2. In the Pipedrive file, "Person - Job title" is now "Pipefinch job title" and "Person - LinkedIn URL" is now "Pipefinch LinkedIn URL". "Person - " stays only on Name, First name, Last name and Email, and a test holds that. Pipefinch's own import reads both the new and the old names.
3. The Export menu says, under its two buttons, how to import each file: HubSpot as "Contacts and Companies" in one file; Pipedrive with Industry, job title and LinkedIn mapped by hand. (There was no export help before. Both sentences are DRAFT.)
4. README "Not tried yet" says that the two imports were tried, with date and counts (DRAFT).

### What the help pages say about it (read 16 December 2026, by a helper that opens pages)

| CRM | The page says | Page |
| - | - | - |
| Pipedrive | "Pipedrive automatically maps your spreadsheet columns to fields based on column names." | https://support.pipedrive.com/en/article/importing-data-into-pipedrive-with-spreadsheets |
| Pipedrive | Common import fields of a person: "Name, phone, email, label, marketing status". "LinkedIn profile" is listed for organizations, not for people | https://support.pipedrive.com/en/article/import-fields |
| Pipedrive | "Fields like instant messenger, postal address, notes, birthday and job title don't exist by default in Pipedrive." | https://support.pipedrive.com/en/article/data-fields-in-pipedrive |
| Pipedrive | "If you're missing a field during mapping, you can create a new custom field directly from this screen without restarting the import." | https://support.pipedrive.com/en/article/import-fields |
| Pipedrive | What happens to a value that is not one of a field's options (our industries): **not stated** on the pages read | |
| HubSpot | Required for contacts: "Contacts: Email. You can also include First name and Last name for basic identifying information." **The import did not behave like that:** it created all 8 contacts without an email. We go by the import | https://knowledge.hubspot.com/import-and-export/set-up-your-import-file |

### Still open

- **One more Pipedrive import.** The pages do not say how Pipedrive decides that a column name fits a field, so that the two new names stay out of Email and Person label is expected, not seen.
- What either CRM does with the apostrophe we put before a value that starts with `=`, `+`, `-` or `@` was not part of this test.
