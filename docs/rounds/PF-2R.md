# PF-2R — Review fixes from PF-2N (one lane; can run unattended)

Reviewer decisions on the PF-2N "Needs the owner" list (2026-12-03). No installs, no provider calls, no push. If a step would ask for permission, skip it, note it, continue.

Branch: from `pf-2n-core` (after PF-1c), `git switch -c pf-2r-review`. Commit per part when `npm run verify` is green, messages `PF-2R <part>: …`.

## A. Role and level from the job title (decision: approve a written rule)
- lib/ranking/titleRules.ts: a keyword table, English and German, mapping job-title words to PDL roles and levels (e.g. "Head of Sales", "Vertriebsleiter" → sales + director; "Geschäftsführer", "CEO", "Inhaber" → cxo/owner; "SDR", "Werkstudent", "Praktikant" → entry/training). Whole-word, case-insensitive; the first matching rule wins; the table lives in one place and is printed in docs/RANKING.md (DRAFT for the owner).
- Use it ONLY when the record has no role/level from the provider (CSV imports, gaps). The reason then says it was read from the title: outcome as usual, `fieldPath: person.jobTitle`, plus `inferred: true`, and the UI text "from job title". Never overrides provider data.
- Tests: German and English titles, ambiguous titles stay "no evidence", provider data wins.

## B. Medium rule (decision: tighten)
- A KNOWN level outside the ICP's levels → Low, even with the right department. An UNKNOWN level with the right department stays Medium. Update docs/RANKING.md, the ranking tests and the demo expectations; the SDR demo lead should now be Low.

## C. Where live data may run (decision)
- v1 public deployment is **demo only** (DATA_ENABLED off there). Live data runs only on the owner's own machine (`npm run dev` with .env.local). Record this as a dated decision; this makes the in-memory caps acceptable for v1 (PDL's own monthly limit is the hard stop; no money can be spent on free plans).
- Add `OWN_KEYS_ENABLED` (default off, exact "true" only): a user's own key is accepted only when DATA_ENABLED and OWN_KEYS_ENABLED are both on. Access code still required for the shared keys. Tests for every combination; .env.example gets the new name (names only).
- Access code: reject codes shorter than 24 characters at startup (clear error naming the variable, never the value); document "use a long random code".

## D. Names for email lookup
- When an imported lead has only a full name: split into first/last ONLY if it is exactly two words; otherwise the lookup is not offered and the UI says why (DRAFT). Tests.

## E. CSV columns, verified
- The allow-list now includes knowledge.hubspot.com, support.pipedrive.com and knowledge.apollo.io. Re-check every HubSpot, Pipedrive and Apollo column name against those official pages, fix any mismatch, put each URL in docs/DECISIONS.md.
- HubSpot "Industry" is a fixed pick list: map our values to HubSpot's allowed values where an exact equivalent exists; otherwise leave the HubSpot column empty and keep our value in a "Pipefinch industry" column. Tests.

## Report → docs/rounds/PF-2R-REPORT.md
Status line, one line per part, anything skipped, DRAFT items for the owner. Update docs/HANDOFF.md. Then stop.
