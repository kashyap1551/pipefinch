# How Pipefinch ranks leads

This is the rule in plain words. The code is `lib/ranking/rank.ts`; its tests are `tests/ranking.test.ts`. No AI is involved. **DRAFT** until the owner approves it.

## What is checked

Each lead is checked against the confirmed profile, one point at a time.

| Point | Field of the lead record | Met when |
| - | - | - |
| Company industry | `company.industry` | it is one of the profile's industries |
| Company size | `company.sizeRange` | it is one of the profile's size bands |
| Company headquarters country | `company.hqCountry` | it is one of the profile's countries (where the company sits, not where the person lives) |
| Buyer role | `person.role` | it is the role of one of the profile's buyers |
| Buyer level | `person.levels` | at least one of the person's levels is asked for that role |

Each point gets one of three answers:

- **met**
- **not met**: the record says something else
- **no evidence**: the record does not say, or says something that is not on our lists. This never counts as met.

Every answer shows the field it came from and the value in that field.

**Level:** the levels asked are those of the buyer with the person's role. If the person's role matches no buyer, the levels of all buyers are used. If that buyer accepts any level, level is not checked at all.

## Fit

- **High:** every point checked is met.
- **Medium:** the buyer role is met, and exactly one other point is not met or has no evidence.
- **Low:** everything else.

So a person in the right department with the wrong seniority, at a company that matches in every other way, is **medium**.

## Order of the list

1. Fit: high, then medium, then low.
2. Within the same fit: more points met comes first.
3. Then the record checked most recently (`lastVerified`); records without a date come last.
4. Then name, A to Z.

The same leads and the same profile always give the same list.

## Exclusions

A lead that matches an exclusion of the profile (company domain, industry, or a word in the job title) is not ranked. It is listed separately with the field that matched.
