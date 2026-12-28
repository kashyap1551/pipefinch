# What is normal elsewhere, and what Pipefinch has

27 December 2026 (PF-105). Compared: the CSV import of **HubSpot**, **Pipedrive** and **Clay**, from their public help pages, read by an AI helper on 27 December. Apollo was also meant to be compared; its help site refused automated reading (HTTP 403), so nothing here is said about it. No design, words or pictures were copied.

Sources:

- HubSpot: [set up your import file](https://knowledge.hubspot.com/import-and-export/set-up-your-import-file), [the import tool](https://knowledge.hubspot.com/import-and-export/understand-the-import-tool), [import records for one object](https://knowledge.hubspot.com/import-and-export/import-records-for-a-single-object), [the CRM database](https://knowledge.hubspot.com/get-started/manage-your-crm-database)
- Pipedrive: [importing with spreadsheets](https://support.pipedrive.com/en/article/importing-data-into-pipedrive-with-spreadsheets), [mapping your fields](https://support.pipedrive.com/en/article/importing-mapping-your-fields), [errors and skip files](https://support.pipedrive.com/en/article/importing-errors-and-skip-files), [duplicates](https://support.pipedrive.com/en/article/how-does-the-merge-duplicates-feature-identify-duplicates-in-pipedrive)
- Clay: [CSV import](https://university.clay.com/docs/csv-import-overview)

| What people take for granted | Who does it | Pipefinch before tonight | Answer |
| - | - | - | - |
| A sample file to download | HubSpot, Pipedrive | yes | we have it |
| Drag the file onto the page | HubSpot, Clay | no: only the browser's file box | we should have it (small) |
| Says which file types and how large | HubSpot, Pipedrive | size said only when too large | we should have it (small) |
| Columns matched by name, shown, and changeable by hand | HubSpot, Pipedrive, Clay | matched by name, not shown, not changeable | we should have it |
| A look at the first rows before going on | HubSpot, Pipedrive | no | we should have it (small) |
| Leave a column out | HubSpot | unused columns are listed | we should have it (small, part of the column screen) |
| Excel files (.xlsx) | HubSpot, Pipedrive | no, CSV only | not our job tonight: reading .xlsx needs a new package or much new code. The page should say "save as CSV" instead (small) |
| Rows that could not be used, with a reason | Pipedrive (a file to download), HubSpot | yes, on screen | we have it; a file to download is a small extra |
| Duplicates noticed | HubSpot (not inside one file, says its page), Pipedrive | no | we should have it (small): say which rows look like the same person, and leave them in |
| Undo or delete an import | Pipedrive (48 hours, admins) | delete the saved list | we have it |
| A consent or "may you contact them" note at import | HubSpot | at the draft only | we should have it (small): one sentence on the import page |
| Why a record got its score | not covered by the pages read | yes, every lead names the field | we have it |
| Filter and sort the list | HubSpot | yes | we have it |
| Search the list by name | not on the pages read; the builder's knowledge of list tools, not checked | no | we should have it (small) |
| Saved views and lists | HubSpot | saved lists | we have it |
| Export to the CRMs | (is the CRM) | HubSpot and Pipedrive files | we have it |
| Team accounts, shared lists, roles and permissions | all three | no | not our job: everything stays in one browser, on purpose |
| Enrichment, sequences, sending email | Clay and others | no | not our job: Pipefinch never sends, and buys no data about your list |

The small "should have it" lines are in tonight's list (docs/rounds/PF-103-issues.md, 67 to 73).
