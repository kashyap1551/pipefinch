# PF-2N — Night round: the core engine (one lane, UNATTENDED)

The owner is asleep. Nobody can answer a permission question. Work through parts A–F in order.

## Unattended rules (on top of CLAUDE.md)

- If any step needs a command that is not on the allow-list (so it would ask), **skip that step, write it under "Needs the owner" in the report, and continue** with the next step or part. Never wait.
- **No new dependencies** (no npm install). If a part truly needs a package, stop that part, write why in the report, go on.
- **No network** except reading documentation pages already allowed. No provider calls. No push.
- Branch: first commit the reviewer's working-tree changes on `pf-1-foundation` as `PF-2N: reviewer files (permissions, PF-1c round)`. Then `git switch -c pf-2n-core` and do all parts there.
- Commit after each part, only when `npm run verify` is green; message `PF-2N <part letter>: …`. If a part can't get green within reasonable effort, revert nothing — leave it uncommitted on disk, note it, move on.
- The git email is already set to the owner's GitHub noreply address; don't change git config. (PF-1c, run later with the owner, re-signs the 5 older commits.)
- User-facing sentences are DRAFT (docs/WORDING.md). Stop after part F, or after about 4 hours of work, whichever comes first.

## A. Ranking with checkable reasons — lib/ranking/
- Fit = high / medium / low from a written rule (put the rule in docs/RANKING.md in plain words, and show it on the page later). Criteria from the confirmed ICP: company industry, size band, HQ country, buyer role, buyer level, exclusions (title keywords filtered here).
- Each criterion yields a reason object: { criterion, outcome: "met" | "not met" | "no evidence", fieldPath (from the Lead field-path helper), value shown }. A missing or unknown field is "no evidence", never "met". Reasons can only be built from the Lead record (no free text).
- Deterministic order: fit band, then number of met criteria, then lastVerified newest, then name. Same input → same output.
- Tests: demo leads + fixtures, the weak-fit demo lead ranks low, the Switzerland-HQ fixture is "not met" for an ICP of Germany, unknown size → "no evidence".

## B. Search service + API route
- lib/search/service.ts: one entry `findLeads({icp, size, ownKey?})`: DATA_ENABLED off → demo leads; else our key path reserves from the caps first (in-memory UsageStore for now, documented as resetting on server restart), builds the PDL request, calls an INJECTED fetcher, parses, ranks. Own-key path skips our caps and never stores or logs the key.
- app/api/search/route.ts (POST): zod-validated body; owner access check (PIPEFINCH_ACCESS_CODE, constant-time compare; no code configured → only demo); user's own key accepted from a request header and never logged; plain-language errors from lib/providers/messages.ts.
- Tests with a mocked fetcher only (network guard stays on): caps stop a second search, 402/429 map to the plain messages, own key bypasses caps, key never appears in logs or responses.

## C. Email unlock service + route
- lib/email/unlock.ts + app/api/email/route.ts: Hunter Email Finder for ONE picked lead (first name, last name, company domain); our-key path reserves from the Hunter cap; own-key path skips it. No lookup without an explicit pick. Same test style as B.

## D. CSV import — lib/csv/import.ts
- RFC 4180 parser written here (quotes, escaped quotes, commas and newlines inside quotes, UTF-8 BOM, `;` delimiter auto-detect for German Excel). Map common export headers (HubSpot, Apollo, LinkedIn Sales Navigator, generic) to Lead fields; report rows skipped and why. Imported leads have source "csv" and are ranked like any other.
- Tests with invented CSV strings only.

## E. CSV export — lib/csv/export.ts
- HubSpot contacts import columns and a Pipedrive people/organizations variant; UTF-8 with BOM; quote correctly; **neutralize spreadsheet formula injection** (cells starting with = + - @ tab or carriage return get a leading apostrophe). Include fit, reasons summary and email status columns.
- Tests: round-trip export → import keeps the fields; a malicious cell is neutralized.

## F. Demo page wiring
- Home page: ranked demo leads with fit badge and their reasons (field + value), using a fixed example ICP. Plain, accessible (axe clean), DRAFT wording. Update the e2e smoke test to check that a reason with a field name is visible.

## Report → docs/rounds/PF-2N-REPORT.md
Status line (branch, HEAD, verify, e2e), one line per part (done / partial / skipped + why), "Needs the owner" list, decisions added to docs/DECISIONS.md, anything surprising. Update docs/HANDOFF.md. Then stop.
