# PF-2N report: the core engine (unattended night round)

**Status:** branch `pf-2n-core`, last code commit e692f2d (this report is committed after it). `npm run verify` green: tsc, lint 0 errors 0 warnings, 299 tests (143 before), build. `npm run e2e` green on desktop and phone, with no accessibility violation. No provider was called, nothing was installed, nothing was pushed.

Before the branch: the reviewer's files were committed on `pf-1-foundation` (90fe20f).

## Parts

| Part | Result |
| - | - |
| A. Ranking with reasons | **Done** (3f15570). Rule in plain words: docs/RANKING.md. |
| B. Search service and route | **Done** (448dbfd). Tested with a pretend sender only. |
| C. Email lookup for one picked lead | **Done** (e7fcf0f). Same. |
| D. CSV import | **Done** (b9fc572), with one limit: Sales Navigator has no export of its own, so there is no column list for it. |
| E. CSV export | **Done** (76113aa). Never tried in a real HubSpot or Pipedrive. |
| F. Demo page | **Done** (e692f2d). 19 invented leads ranked with their reasons, 1 left out, and the fit rule shown. |

## Needs the owner

No step was skipped for lack of permission. These need a decision or a hand:

1. **Fix PF-1c before running it.** It re-signs `pf-1-foundation` and `main`, but `pf-2n-core` now sits on the same 5 old commits, which carry the personal email address. As written, it would leave `pf-2n-core` on the old history. The round needs to re-sign all three branches.
2. **Imported files mostly rank "Low".** Role and level are never read from job titles, so a CSV without those columns has "no evidence" for both, and a lead without a met role is Low. Choose: keep it, ask the user to supply the role, or approve a written rule that reads role and level from the title.
3. **Check the "medium" rule.** Right department but wrong seniority, at a matching company, is Medium. On the demo page a Sales Development Representative shows as Medium.
4. **Before the app is public:** the daily caps live in memory. They reset when the server restarts, and on Vercel each running copy counts separately, so they do not reliably protect the free credits. Guesses at the access code are not limited either: use a long random code.
5. **A user's own key works without the access code.** The round did not say either way; the code guards only the shared keys. Confirm.
6. **Confirm the CSV columns.** HubSpot, Pipedrive and Apollo names were read from search excerpts of their help pages, because those sites are not on the list of pages I may open. To check: allow `knowledge.hubspot.com`, `support.pipedrive.com` and `knowledge.apollo.io`, and try one invented file in HubSpot and Pipedrive. Likely snags: "Pipefinch …" columns need custom fields; HubSpot's "Industry" is a fixed pick list that may reject our lowercase values; Pipedrive may need a custom field for job title and manual matching of columns.
7. **Approve the DRAFT wording** (docs/WORDING.md: page, API answers, import messages, export column names) and docs/RANKING.md.

## Decisions added

docs/DECISIONS.md, "Core engine (PF-2N)" and "CSV columns: facts and sources". In short: the fit rule; who may use the shared keys; how the caps count; the cap counter is in memory; one sender limited to the two providers; import never guesses; export keeps what the CRMs have no standard column for in "Pipefinch …" columns.

## Surprising

- **One test expectation of mine was corrected.** In the new ranking test I typed the fixture names with capitals; the fixture holds them in lowercase. I changed the spelling only. The expected order, fit and reasons stayed as first written.
- **The old browser test was rewritten** for the new page (cards instead of a table). It is now stricter: any accessibility violation fails it, not only serious ones.
- **One command of mine was refused:** I had included the example env file in a list of config files to read. The deny rule blocked it; nothing was read, and I re-ran without it.
- **Two changes to PF-1 code:** the cap store now reads and saves in one step, so two searches at once cannot both take the last units; both providers gained an "unreachable" message.
- **An imported lead with only a full name cannot have its email looked up:** Hunter needs first and last name, and names are not split.
