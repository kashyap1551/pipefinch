# The ranking set, scored after PF-35

The code of branch `pf-35-ranking`. Clock: 6 December 2026. The set: `RANKING-SET.md`; the score before: `RANKING-SET-BEFORE.md`. `tests/rankingSet.test.ts` checks that the scores and the bars below are what the code gives today.

## Before and after

| Measure | Before | After |
| - | - | - |
| Part 1: example leads in their band | 40 of 40 | 40 of 40 |
| Part 2: leads in their band | 6 of 16 | 16 of 16 |
| Part 2, rows 1 to 10 | 4 of 10 | 10 of 10 |
| Row 16 first among the Highs | no | yes |
| Rows the set calls High that came out Low | 6 | 0 |
| Intern, trainee or junior rows above Low | 1 | 0 |

| # | Title | Expected | Before | After |
| - | - | - | - | - |
| 1 | Operations Director | High | High | High |
| 2 | Chief Operating Officer | High | Low | High |
| 3 | VP Operations | High | Low | High |
| 4 | Ops Director | High | Low | High |
| 5 | Head of Operations (dairy) | High | Medium | High |
| 6 | Operations Manager (no head count) | Medium | Medium | Medium |
| 7 | Operations Director (logistics) | Medium | Medium | Medium |
| 8 | Operations Intern | Low | Medium | Low |
| 9 | Directrice des opérations (dairy, France) | Medium | Low | Medium |
| 10 | Marketing Director | Low | Low | Low |
| 11 | Head of Ops | High | Low | High |
| 12 | Directora de Operaciones | High | Low | High |
| 13 | Responsable des opérations (Ireland) | High | Low | High |
| 14 | Stagiaire opérations | Low | Low | Low |
| 15 | VP, Marketing | Low | Low | Low |
| 16 | Operations Director, started 2026-11 | High, first among the Highs | High (not first) | High, first |

What decided each change: rows 2, 3 and 4 by the level order (a level above the one asked counts) and the new words; row 3 also by "wine & spirits" being "wine and spirits"; row 5 by dairy being in the same family as food production; row 8 by "intern"; rows 9 to 14 by the new words in French and Spanish; row 11 by "ops"; row 16 by "new in role".

## The scores, as the code gives them now

**Part 1: the 40 example leads, in their band: 40 of 40**

All 40 are in the band they had before the round.

**Part 2: the 16 leads against the UK example's profile, in their band: 16 of 16**

| # | Name | Title | Expected | Got | In band |
| - | - | - | - | - | - |
| UK 1 | Jamie Test | Operations Director | High | High | yes |
| UK 2 | Sam Demo | Chief Operating Officer | High | High | yes |
| UK 3 | Alex Example | VP Operations | High | High | yes |
| UK 4 | Jo Sample | Ops Director | High | High | yes |
| UK 5 | Robin Sample | Head of Operations | High | High | yes |
| UK 6 | Kim Test | Operations Manager | Medium | Medium | yes |
| UK 7 | Chris Demo | Operations Director | Medium | Medium | yes |
| UK 8 | Pat Example | Operations Intern | Low | Low | yes |
| UK 9 | Dana Test | Directrice des opérations | Medium | Medium | yes |
| UK 10 | Lee Sample | Marketing Director | Low | Low | yes |
| UK 11 | Noa Sample | Head of Ops | High | High | yes |
| UK 12 | Ines Test | Directora de Operaciones | High | High | yes |
| UK 13 | Luc Demo | Responsable des opérations | High | High | yes |
| UK 14 | Mia Example | Stagiaire opérations | Low | Low | yes |
| UK 15 | Ren Sample | VP, Marketing | Low | Low | yes |
| UK 16 | Kai Test | Operations Director | High, first among the Highs | High | yes |
Rows 1 to 10: 10 of 10.

## The four bars

| Bar | Result | Detail |
| - | - | - |
| 1. No row the set calls High is Low | PASS | none |
| 2. No intern, trainee or junior row is above Low | PASS | none |
| 3. At least 15 of the 16 Part 2 rows are in their expected band | PASS | 16 of 16 |
| 4. All 40 example leads keep their band | PASS | none |

## What this set cannot say

It is 56 leads written by the reviewer and read by the builder; the rules were written with row 1 to 16 in front of them, so 16 of 16 shows that the rules do what the reviewer meant, not that they are right for other lists. Two things were not in the set and are not tested by it: a lead far above the levels asked (a Medium at best; tests/rankingRules.test.ts) and a start date in the current month (counted as new; same file).
