# The ranking set, scored before PF-35

The code as it stood on `main` at a7346c5, before any rule of PF-35 changed. Clock: 6 December 2026. The set: `RANKING-SET.md`.

**Part 1: the 40 example leads, in their band: 40 of 40.** All 40 are in the band they had.

**Part 2: the 16 leads against the UK example's profile, in their band: 6 of 16.** Rows 1 to 10: **4 of 10** (the round guessed about 6 of 10).

| # | Name | Title | Expected | Got | In band | Why (each point, as the code judged it) |
| - | - | - | - | - | - | - |
| 1 | Jamie Test | Operations Director | High | High | yes | every point met |
| 2 | Sam Demo | Chief Operating Officer | High | Low | NO | level: cxo (from title) not asked: known and above |
| 3 | Alex Example | VP Operations | High | Low | NO | industry "wine & spirits" no evidence; level: vp not asked |
| 4 | Jo Sample | Ops Director | High | Low | NO | role no evidence ("ops" is not a title word) |
| 5 | Robin Sample | Head of Operations | High | Medium | NO | industry: dairy is not food production or food & beverages |
| 6 | Kim Test | Operations Manager | Medium | Medium | yes | size no evidence |
| 7 | Chris Demo | Operations Director | Medium | Medium | yes | industry "logistics & supply chain" no evidence |
| 8 | Pat Example | Operations Intern | Low | Medium | NO | level no evidence ("intern" alone is not a title word) |
| 9 | Dana Test | Directrice des opérations | Medium | Low | NO | role and level no evidence; industry and country not met |
| 10 | Lee Sample | Marketing Director | Low | Low | yes | role not met |
| 11 | Noa Sample | Head of Ops | High | Low | NO | role no evidence ("ops") |
| 12 | Ines Test | Directora de Operaciones | High | Low | NO | role and level no evidence (Spanish) |
| 13 | Luc Demo | Responsable des opérations | High | Low | NO | role and level no evidence (French) |
| 14 | Mia Example | Stagiaire opérations | Low | Low | yes | role and level no evidence |
| 15 | Ren Sample | VP, Marketing | Low | Low | yes | role not met, level not met |
| 16 | Kai Test | Operations Director | High, first among the Highs | High (not first) | NO | no "new in role" yet |

## The four bars

| Bar | Result | Detail |
| - | - | - |
| 1. No row the set calls High is Low | FAIL | UK 2 Sam Demo; UK 3 Alex Example; UK 4 Jo Sample; UK 11 Noa Sample; UK 12 Ines Test; UK 13 Luc Demo |
| 2. No intern, trainee or junior row is above Low | FAIL | UK 8 Pat Example |
| 3. At least 15 of the 16 Part 2 rows are in their expected band | FAIL | 6 of 16 |
| 4. All 40 example leads keep their band | PASS | none |
