# PF-33 report: real companies from OpenStreetMap, not built

2026-12-06. Branch `pf-32-osm-day0`, on top of f96afee. Not merged. Docs only. No AI call, no provider call, no OpenStreetMap query.

## What was done

- **docs/PLAN-REAL-COMPANIES.md:** the round's "Not built" line is at the top. The rest is unchanged.
- **docs/CASE-STUDY.md:** a new short section, "Real companies for visitors, tested and dropped", after the measured sections, marked DRAFT. In the first paragraph, "3 to 5 December" became "3 to 6 December", because the new section is from the 6th.
- **docs/WORDING.md:** the new sentences are listed as DRAFT; the plan's proposed visitor's words are marked as never to be used.
- **docs/DECISIONS.md:** one dated line.
- **docs/HANDOFF.md:** the decision; the only open owner step before 10 December is the new access code. The question to the owner about the plan is gone.
- scripts/osmDay0.ts, lib/osm/ and docs/day0/OSM-DAY0.md are unchanged.

## One difference from the round file

The round asked to say that the query did not change. The report of the test says more exactly: what the query asks for, the tag table and the bar did not change, but after the third refusal the query claimed less of the server (120 seconds and 128 MiB instead of 180 seconds and 256 MiB). The case study says it that way.

## New sentences, all DRAFT

docs/PLAN-REAL-COMPANIES.md, at the top:

> Not built. The first-day test did not meet its bar (docs/day0/OSM-DAY0.md, 2026-12-06). Kept as a record.

docs/CASE-STUDY.md:

> ## Real companies for visitors, tested and dropped
>
> *DRAFT for the reviewer.*
>
> The question: can a visitor get 5 to 10 real companies for free? The source tried was OpenStreetMap. The bar was fixed before the first query: in at least 3 of 4 German cities, each of transport and logistics, software and IT, and manufacturing needs at least 10 named companies, at least 40% of them with a website. **Result: 1 of 4 cities passed,** so the feature was dropped and nothing of it is on the site. 4 of the 8 requests, among them the first three, were refused because the public OpenStreetMap server was at capacity. What the query asks for did not change; after the third refusal it claimed less of the server's time and memory. What would change the answer is a company database that records industry and size, which costs money and is out of scope [docs/day0/OSM-DAY0.md; docs/DECISIONS.md, PF-32 and PF-33].

## Left for the reviewer and owner

- Read the new sentences. Once approved, the DRAFT mark in the case study comes out; it is visible on GitHub if merged as it is.
- One pull request for PF-32 and PF-33, and the merge.
- Before 10 December, the owner: a new access code.
