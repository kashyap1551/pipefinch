# How Pipefinch ranks leads

This is the rule in plain words. The code is `lib/ranking/rank.ts` and `lib/ranking/titleRules.ts`; their tests are `tests/ranking.test.ts` and `tests/titleRules.test.ts`. No AI is involved. **DRAFT** until the owner approves it.

## What is checked

Each lead is checked against the confirmed profile, one point at a time.

| Point | Field of the lead record | Met when |
| - | - | - |
| Company industry | `company.industry` | it is one of the profile's industries, or the profile accepts any industry |
| Company size | `company.sizeRange` | it is one of the profile's size bands |
| Company headquarters country | `company.hqCountry` | it is one of the profile's countries (where the company sits, not where the person lives) |
| Buyer role | `person.role` | it is the role of one of the profile's buyers |
| Buyer level | `person.levels` | at least one of the person's levels is asked for that role |

Each point gets one of three answers:

- **met**
- **not met**: the record says something else
- **no evidence**: the record does not say, or says something that is not on our lists. This never counts as met.

Every answer shows the field it came from and the value in that field.

**Any industry:** when the confirmed profile names no industry and says "any industry", the industry point is **met** for every lead that is not excluded, even one whose record states no industry. The reason shows the field and says "any industry accepted". Nothing is asked of the field, so there is nothing a record could fail to prove. Excluded industries are left out as always.

**A gap filled from the job title:** when the record states no role, or no level, it may be read from the job title with the written rule below. The reason then names `person.jobTitle`, shows the title and says "from job title". What a record states itself is never overridden, not even by a clearer title, and not even when it is a value we do not know. A title the rule cannot read stays "no evidence".

**Level:** the levels asked are those of the buyer with the person's role, together with those of a buyer without a role. If the person's role matches no buyer, the levels of all buyers are used, unless a buyer without a role asks for the person's level (then that buyer's levels). If a buyer used here accepts any level, level is not checked at all.

**A buyer without a role** (allowed only with level owner or cxo among its levels) means "this level, whatever the department". A person whose role no buyer names still **meets** the role point when their level is one of that buyer's levels; the reason shows the field the level came from and says "any role accepted at this level". Where such a buyer exists and the person's level is unknown, the role point is **no evidence**. Where the level is known and not asked for, it is **not met**.

## Reading role and level from a job title

**DRAFT** until the owner approves it. The table lives in `lib/ranking/titleRules.ts`; the copy here is checked by a test. Words are matched whole, whatever the capitals or punctuation. Role and level are read separately; in each list the first matching rule wins. A rule that gives "nothing" stops the search. Used only for what the record does not state.

| # | Role | Words in the job title |
| - | - | - |
| 1 | sales_engineering | sales engineer, sales engineering, presales, pre sales, vertriebsingenieur, vertriebsingenieurin |
| 2 | sales | sales, sdr, bdr, business development representative, revenue operations, vertrieb, vertriebsleiter, vertriebsleiterin, vertriebsmitarbeiter, vertriebsmitarbeiterin, verkauf, verkaufsleiter, verkaufsleiterin |
| 3 | marketing | marketing, marketingleiter, marketingleiterin, cmo, demand generation |
| 4 | human_resources | human resources, hr, talent acquisition, recruiter, recruiterin, personalleiter, personalleiterin, personalreferent, personalreferentin, personalwesen |
| 5 | engineering | engineering, software engineer, software developer, softwareentwickler, softwareentwicklerin, cto, chief technology officer, head of it, it leiter, it leiterin, leiter it, leiterin it |
| 6 | finance | finance, cfo, chief financial officer, controller, controlling, finanzen, buchhaltung |
| 7 | product | product manager, product managerin, product owner, head of product, produktmanager, produktmanagerin |
| 8 | operations | operations, coo, chief operating officer |
| 9 | legal | legal, general counsel, rechtsabteilung, justiziar, justiziarin |
| 10 | support | customer support, technical support, customer service, kundendienst |

| # | Level | Words in the job title |
| - | - | - |
| 1 | training | werkstudent, werkstudentin, working student, praktikant, praktikantin, internship, sales intern, marketing intern, trainee, auszubildende, auszubildender, azubi |
| 2 | nothing | assistant, assistent, assistentin, assistenz |
| 3 | nothing | product owner, process owner, system owner, art director |
| 4 | owner, cxo | founder ceo, founder and ceo, ceo founder, ceo and founder, inhaber geschäftsführer, inhaberin geschäftsführerin, geschäftsführender gesellschafter, geschäftsführende gesellschafterin |
| 5 | owner | owner, founder, cofounder, inhaber, inhaberin, gründer, gründerin, mitgründer, mitgründerin |
| 6 | vp | vp, svp, evp, vice president, vizepräsident, vizepräsidentin |
| 7 | cxo | ceo, cfo, cto, coo, cmo, cro, cso, cio, chief executive officer, chief financial officer, chief technology officer, chief operating officer, chief marketing officer, chief revenue officer, chief sales officer, chief information officer, chief commercial officer, managing director, geschäftsführer, geschäftsführerin, vorstand, vorständin |
| 8 | director | director, direktor, direktorin, head of, leiter, leiterin, vertriebsleiter, vertriebsleiterin, verkaufsleiter, verkaufsleiterin, marketingleiter, marketingleiterin, personalleiter, personalleiterin, abteilungsleiter, abteilungsleiterin, bereichsleiter, bereichsleiterin |
| 9 | entry | junior |
| 10 | manager | manager, managerin, team lead, teamlead, teamleiter, teamleiterin, gruppenleiter, gruppenleiterin |
| 11 | senior | senior |
| 12 | entry | sdr, bdr, sales development representative, business development representative |

## Fit

- **High:** every point checked is met.
- **Medium:** the buyer role is met, exactly one other point is not met or has no evidence, and the level is not a known one outside the profile.
- **Low:** everything else.

A level that is **known** and not asked for (stated by the record, or read from the title) is always **low**, even with the right department at a matching company. An **unknown** level with the right department stays **medium**.

## Order of the list

1. Fit: high, then medium, then low.
2. Within the same fit: more points met comes first.
3. Then the record checked most recently (`lastVerified`); records without a date come last.
4. Then name, A to Z.

The same leads and the same profile always give the same list.

## Exclusions

A lead that matches an exclusion of the profile (company domain, industry, or a word in the job title) is not ranked. It is listed separately with the field that matched.
