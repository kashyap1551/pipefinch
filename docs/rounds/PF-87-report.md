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
