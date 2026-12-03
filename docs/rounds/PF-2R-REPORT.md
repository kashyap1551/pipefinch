# PF-2R report: review fixes from PF-2N

**Status:** branch `pf-2r-review`, last code commit a6d4b32 (this report is committed after it). `npm run verify` green: tsc, lint 0 errors 0 warnings, 448 tests (307 before), build. `npm run e2e` green on desktop and phone, with no accessibility violation. No lead, email or AI provider was called, nothing was installed, nothing was pushed. Two points are only partly done: C (one settings file) and E (Apollo, and HubSpot's industry list).

## Parts

| Part | Result |
| - | - |
| A. Role and level from the job title | **Done** (e287ed8). English and German word table, printed in docs/RANKING.md. Used only where the record says nothing; the page says "from job title". |
| B. Medium rule | **Done** (091849a). A known level that is not asked for is Low. The Sales Development Representative on the demo page is now Low. |
| C. Where live data may run, own keys, access code | **Done, except the example settings file** (68dfc77), see "Skipped". Demo-only decision recorded; `OWN_KEYS_ENABLED` added; access codes under 24 characters are refused. |
| D. Names for email lookup | **Done** (5195b8f). There is no lookup button yet, so the "why not" sentence shows on a lead's card. |
| E. CSV columns | **Partly** (a6d4b32). HubSpot and Pipedrive pages read; Apollo's refused. HubSpot's list of industries was not found. |

## Skipped or not verified

1. **The example settings file does not name `OWN_KEYS_ENABLED`.** CLAUDE.md rule 1 forbids opening any env file, and CLAUDE.md wins over the round. Please add the line `OWN_KEYS_ENABLED=` to `.env.example` yourself. The name is explained in README.md. One command of mine listed that file among code files to read; the deny rule refused it and nothing was read.
2. **HubSpot's "Industry" column is empty for almost every lead.** HubSpot's help pages do not list the allowed values. Only one value, "Airlines/Aviation", appears there as an example. Our value is always in "Pipefinch industry". To finish: send the list of Industry options from your HubSpot property settings, or from the spreadsheet linked on https://knowledge.hubspot.com/records/enrich-your-contact-and-company-data (a site I may not open).
3. **Apollo column names are not confirmed from an opened page.** Apollo's help site refused (HTTP 403). Search excerpts of its pages agree with the names we read. A real export file would settle it.
4. **No test import into HubSpot, Pipedrive or Apollo.**

## Found on the way

- **Short access code:** the server still starts, but every page answers with an error that names `PIPEFINCH_ACCESS_CODE` and never shows the value. Checked on this machine with an invented code. If your own `.env.local` has a shorter code, `npm run dev` will do this until you lengthen it.
- **Own keys are now off unless you switch them on.** With live data on and own keys off, a request carrying an own key is refused, so the shared key is never spent in its place. Three messages no longer suggest "use your own key".
- **Demo page:** both Medium leads had a known wrong level and became Low. I changed one invented lead (Noah Exemple) to have no role and no level, so the page still shows a Medium and one "from job title".
- **HubSpot:** the company's LinkedIn page now goes into HubSpot's own column "LinkedIn company page".
- **Pipedrive:** people have no job title field by default, and no LinkedIn field was listed. Create both as custom person fields before importing. Whether Pipedrive maps our "Person - …" headers by itself is not stated; you may have to match columns by hand.

## Existing tests that changed

Each change follows from a decision in this round.

- New expected results for part B: the entry-level example is Low; the demo order, the top three of a search and the demo's Medium and Low lists moved.
- Part A: one test now also blanks the job title (otherwise "Head of Sales" supplies the role); the expected result is the same. A reason read from a title may carry the extra mark "inferred".
- Part C: the switch settings now include own keys; tests that use an own key switch it on; the invented access code in three test files was lengthened to pass the 24-character rule; two lists of setting names gained the new one.

## DRAFT for you to approve

- The job-title word table (docs/RANKING.md). Worth a look: "Founder & CEO" counts as owner and cxo; "Geschäftsführer" as cxo; an assistant gets no level; "Intern" alone is ignored (in German it means "internal"); "Chief Revenue Officer" gets a level but no role.
- The changed fit rule (docs/RANKING.md).
- New or changed sentences (docs/WORDING.md): "from job title"; the Medium rule on the page; the own-keys refusal; the two "no email lookup" sentences; the three shortened messages; the short-code server error; the export columns "Pipefinch industry" and "LinkedIn company page", and the "from job title" note inside exported reasons.

## Not part of this round

docs/rounds/PF-3.md has an uncommitted change that was there before I started (it now points to `career-copilot-auto`). I left it as it is.
