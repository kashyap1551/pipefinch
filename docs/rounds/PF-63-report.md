# PF-63 report — "Send to my CRM" tried with a real n8n, and the workflow kept

Branch `pf-63-n8n`, built on `pf-62-readme`. Pushed, not merged. No AI call, no network call, no package installed, no `.env*` file read. The try itself was done by the owner and the reviewer before this round; I only recorded it.

## Decide before merging

1. **This branch holds PF-61 and PF-62.** Merging it brings all three.
2. **Look at the two pictures in `docs/n8n/` yourself** (they are in docs/CRM-WEBHOOK.md). I read both and saw only the three steps and two invented rows, but you know what of yours could be in a picture.
3. **`docs/n8n/pipefinch-send-to-crm-n8n.gif` (3 MB) is not committed.** The round names three files; this one was in the folder too and may show your n8n address or your Drive. It stays untracked until you decide.
4. **The case study draft has no part called "What was tested".** The round asked for two lines there, so they stand in "How it was built", next to the 5 December try. They say "my n8n Cloud trial"; say whether you want it named.

## What changed

- **The workflow is in the repository:** `docs/n8n/pipefinch-to-google-sheets.json`, with `n8n-workflow.png` and `sheet-rows.png`. I read the file in full before committing it: the sheet link is the placeholder "PASTE YOUR GOOGLE SHEET LINK HERE", the Google sign-in is a name with no id, and there is no document id, email address or trial address in it. (Its three step ids are n8n's own random ones, not yours.) Nothing of the owner's was found, so the round did not fail.
- **docs/CRM-WEBHOOK.md:** "No CRM and no n8n has been tried." is replaced by "Tried with n8n on 2026-12-09" (four lines, the last saying that a Google Sheet is not a CRM, and the two pictures). "Connecting it in n8n" is rewritten in nine steps as they were done, with the ten columns and their expressions, marked tried. New "Import the workflow". The "own computer" steps stay, marked "not tried on a computer of your own".
- **README:** one line under the demo's features: "Tried with n8n and Google Sheets: see docs/CRM-WEBHOOK.md." (a working link).
- **Private case study draft:** the try and the kept workflow in "How it was built"; "Send the fit score to the CRM too" as point 6 of "What I would do next"; what you must check, at its top.
- **A test, `tests/n8nWorkflow.test.ts` (12 tests):** the workflow is the three steps in order with the right origin and path; the sheet link is the placeholder; no 44-character id; no credential id (a credential is a name only); no email address; no n8n Cloud trial address in that file or in any file git holds or would commit; CRM-WEBHOOK.md has its new sections, its two pictures (alt text, under 300 KB) and links that exist; the README line is there. The markdown helper moved to `tests/support/markdown.ts`, shared with the README test.

## New DRAFT words, word for word

(each is a DRAFT row in docs/WORDING.md)

- README: Tried with n8n and Google Sheets: see docs/CRM-WEBHOOK.md.
- docs/CRM-WEBHOOK.md, the try: Tried by the owner and the reviewer, about 03:42 Berlin time (PF-63). In the owner's n8n Cloud trial: a Webhook step (`POST`, path `pipefinch-leads`, allowed origin https://pipefinch.vercel.app), Split Out on `body.leads`, and Google Sheets "Append row" to a sheet in the owner's Google Drive (n8n has access to Google Sheets only, not to Drive). From https://pipefinch.vercel.app two invented demo leads, Taylor Example and Alex Sample, both with a draft, were ticked and sent with n8n's production address. Pipefinch showed "Sent to" and the n8n host, then "Leads: 2." Two rows arrived in the sheet, every column filled, with no email address. Passed, first try. A Google Sheet is not a CRM: no real CRM has been tried.
- "Connecting it in n8n", its opening: Tried on 2026-12-09, in n8n Cloud version 3.5, with Google Sheets as the place the leads go (DRAFT words). The steps are as they were done; the words of n8n's screens are as they showed then and may change. The workflow can also be imported: see "Import the workflow" below. (The nine steps and their table follow in the file.)
- "Import the workflow", its opening: The tried workflow is kept in this repository: pipefinch-to-google-sheets.json. It holds no sheet link and no sign-in of anyone: you add your own (DRAFT words). (Its five steps follow in the file.)
- "Own computer", its opening: Not tried on a computer of your own. General steps, read by the reviewer on 2026-12-05; not read by the owner. The try of 2026-12-09 used n8n Cloud, not an n8n on a computer of your own.
- The words for the two pictures: The three steps in n8n: Webhook (POST), Split Out, and Append row in sheet. / The sheet after the send: a header row and two rows of invented leads, Taylor Example and Alex Sample, with their drafts.
- Also: "n8n Cloud's trial ends after 14 days. The workflow file below is what survives it." (in "Connecting it in n8n").

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 98 test files, 2,412 passed; build OK. The README's test count was moved from 2,400 in 97 files to this.
- **One flake, honestly:** the first run failed on `tests/demoDraftsRun.test.ts` ("says how many calls…"), which took 5.6 s against its 5 s limit while the machine was busy. I did not touch it; the next full run passed. It may fail again on a slow machine.
- **Break checks,** each seen red and restored: a fake 44-character id in the sheet link (two tests red); a credential `id` added; a trial address added to another committed file (docs/MONITORING.md, restored byte for byte).
- Not run: the browser suite (nothing in the app or the pictures changed).
- Not done: n8n's own documentation was not read again; the steps come from the real try and the exported file, and the words of n8n's screens "as of version 3.5" are the round's, not checked by me.
- GitHub: left to the reviewer.

## The 4D lines

- **Measured:** leads sent: 2 (Taylor Example, Alex Sample); rows that arrived: 2, every column filled, no email address; tries before it passed: 1.
- **Cut and why:** the 3 MB GIF is not committed (not named by the round; it may show the owner's addresses).
- **Left for Deploy:** n8n Cloud's trial ends after 14 days; the JSON file is what survives it. The owner's look at the two pictures.

## Closing

- **Out of scope:** any change to how Pipefinch sends; other CRMs; sending the fit score (listed as a next step).
- **A failure that would surprise a junior engineer:** an exported workflow looks like harmless settings, but it is where a sheet link, a Google document id or a credential id gets published by accident. That is why a test now reads it, and why the n8n address check covers every file, not only that one.
- **Did we solve the right problem?** It proves that the webhook works with a real tool on the live site, once. It proves it for Google Sheets, not for a CRM that has its own rules about fields and duplicates.
