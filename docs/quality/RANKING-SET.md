# The ranking set (PF-35)

Written by the reviewer on 2026-12-06, **before any rule changed**. Data: `fixtures/ranking/ranking-set.json`. Scorer: `lib/eval/rankingSet.ts`. Test: `tests/rankingSet.test.ts`. All names, companies and addresses are invented; the companies of Part 2 sit on `example.com`. Nothing here calls an AI or a provider.

The set is scored with the clock at **6 December 2026**.

## Part 1: the 40 example leads

The eight invented leads of each of the five examples (`lib/demo/exampleLeads.ts`), each ranked against its own example's fixed profile. The expected band is the band the code gave before PF-35 (the reviewer checked them): 2 High, 3 Medium and 3 Low in each market. **They must not change.** The bands are in the fixture and in `tests/exampleLeads.test.ts`.

## Part 2: 16 leads against the UK example's profile

The UK example's profile: food production and food & beverages; 51–200 and 201–500 people; United Kingdom and Ireland; buyers in operations, director and manager.

Each lead states a job title only (no role, no level), as a CSV import would hold it. The expected band is the reviewer's.

| # | Name (invented) | Title | Industry | Employees | Country | Job start | Expected |
|---|---|---|---|---|---|---|---|
| 1 | Jamie Test | Operations Director | food & beverages | 250 | United Kingdom | | High |
| 2 | Sam Demo | Chief Operating Officer | food production | 300 | United Kingdom | | High |
| 3 | Alex Example | VP Operations | wine & spirits | 400 | United Kingdom | | High |
| 4 | Jo Sample | Ops Director | food production | 180 | United Kingdom | | High |
| 5 | Robin Sample | Head of Operations | dairy | 120 | Ireland | | High |
| 6 | Kim Test | Operations Manager | food production | (empty) | United Kingdom | | Medium |
| 7 | Chris Demo | Operations Director | logistics & supply chain | 300 | United Kingdom | | Medium |
| 8 | Pat Example | Operations Intern | food & beverages | 250 | United Kingdom | | Low |
| 9 | Dana Test | Directrice des opérations | dairy | 200 | France | | Medium |
| 10 | Lee Sample | Marketing Director | food & beverages | 250 | United Kingdom | | Low |
| 11 | Noa Sample | Head of Ops | food production | 250 | United Kingdom | | High |
| 12 | Ines Test | Directora de Operaciones | food & beverages | 300 | United Kingdom | | High |
| 13 | Luc Demo | Responsable des opérations | food production | 200 | Ireland | | High |
| 14 | Mia Example | Stagiaire opérations | food production | 250 | United Kingdom | | Low |
| 15 | Ren Sample | VP, Marketing | food & beverages | 250 | United Kingdom | | Low |
| 16 | Kai Test | Operations Director | food production | 220 | United Kingdom | 2026-11 | High, and first among the Highs (new in role) |

Head counts are read as PDL's size bands (200 is in 51–200; 201 is in 201–500). Row 6 states no head count.

## The four bars (for after the changes)

1. No row the set calls High is Low.
2. No intern, trainee or junior row is above Low. (Part 2 rows 8 and 14, and the leads of Part 1 whose record states the level training, unpaid or entry.)
3. At least 15 of the 16 Part 2 rows are in their expected band. Row 16 also has to come first among the Highs.
4. All 40 example leads keep their band. If one moves, stop and report it.

Scores: `RANKING-SET-BEFORE.md` (the code as it was) and `RANKING-SET-AFTER.md` (after PF-35).
