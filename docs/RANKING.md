# How Pipefinch ranks leads

This is the rule in plain words. The code is `lib/ranking/rank.ts` and `lib/ranking/titleRules.ts`; their tests are `tests/ranking.test.ts` and `tests/titleRules.test.ts`. No AI is involved. Approved by the owner on 2026-12-05.

## What is checked

Each lead is checked against the confirmed profile, one point at a time.

| Point | Field of the lead record | Met when |
| - | - | - |
| Company industry | `company.industry` | it is one of the profile's industries, is in the same family as one (below), or the profile accepts any industry |
| Company size | `company.sizeRange` | it is one of the profile's size bands |
| Company headquarters country | `company.hqCountry` | it is one of the profile's countries (where the company sits, not where the person lives) |
| Buyer role | `person.role` | it is the role of one of the profile's buyers |
| Buyer level | `person.levels` | at least one of the person's levels is asked for that role, or is above the highest asked by no more than two steps (below) |

Each point gets one of three answers:

- **met**
- **not met**: the record says something else
- **no evidence**: the record does not say, or says something that is not on our lists. This never counts as met.

Every answer shows the field it came from and the value in that field.

**Any industry:** when the confirmed profile names no industry and says "any industry", the industry point is **met** for every lead that is not excluded, even one whose record states no industry. The reason shows the field and says "any industry accepted". Nothing is asked of the field, so there is nothing a record could fail to prove. Excluded industries are left out as always.

**A gap filled from the job title:** when the record states no role, or no level, it may be read from the job title with the written rule below. The reason then names `person.jobTitle`, shows the title and says "from job title". What a record states itself is not overridden by a clearer title, and not even when it is a value we do not know, with one exception (PF-100b, words approved by the reviewer, an AI, at the owner's request, 17 December 2026): when the record's role is one the profile asks for but the job title names other work and none of the roles asked, the role point is **not met**, and the reason shows the job title. "Other work" is a role of the table below that the profile does not ask for, or one of these words: corporate development, business development, strategy, administrative, administration, corporate affairs, investor relations, communications, public relations, treasury, tax, real estate (`OTHER_FUNCTION_PHRASES` in `lib/ranking/titleRules.ts`). Why: People Data Labs files the sub roles administrative, corporate development, strategy and investor relations under the role "operations" (https://docs.peopledatalabs.com/docs/title-subroles-to-roles, read 2026-12-17), so a "Senior Vice President of Corporate Development" carries the role "operations" and was Strong for an operations buyer. A title that names a role asked as well ("Strategy and Operations") stays met. A title the rule cannot read stays "no evidence".

**Industry names and families (PF-35):** "&" and "and" are the same (a record's "wine & spirits" is "wine and spirits"), and capitals and spaces do not matter. Our own plain grouping of the 147 industries into 33 families (`lib/leads/industryFamilies.ts`, written by hand, one family at most per industry) lets "dairy" meet a profile that asks for "food production": both are in "food and drink". The reason then says which industry of the profile it was met by, and the note is kept with the reason. An industry in no family stands alone and only its own name matches it. Exclusions do not use families: they match the industry's own name only, with "&" and "and" the same.

**Level:** the levels asked are those of the buyer with the person's role, together with those of a buyer without a role. If the person's role matches no buyer, the levels of all buyers are used, unless a buyer without a role asks for the person's level (then that buyer's levels). If a buyer used here accepts any level, level is not checked at all.

**Levels have an order (PF-35):** training and unpaid (0), entry (1), senior (2), manager (3), director (4), vp (5), cxo, owner and partner (6). A person whose known level is at or above the lowest level asked **meets** the level point when it is no more than **two steps above the highest level asked**; the reason then says "a level above" and names the level asked it is above. A person further above (for example a CEO where directors are asked) **does not meet** the point but is not counted as the wrong person either: the fit can still be Medium, and a note says "much more senior than the levels asked". A level below the lowest asked, or in training, stays not met, and is Low.

**A buyer without a role** (allowed only with level owner or cxo among its levels) means "this level, whatever the department". A person whose role no buyer names still **meets** the role point when their level is one of that buyer's levels; the reason shows the field the level came from and says "any role accepted at this level". Where such a buyer exists and the person's level is unknown, the role point is **no evidence**. Where the level is known and not asked for, it is **not met**.

## Reading role and level from a job title

The table lives in `lib/ranking/titleRules.ts`; the copy here is checked by a test. Words are matched whole, whatever the capitals or punctuation. Role and level are read separately; in each list the first matching rule wins. A rule that gives "nothing" stops the search. Used only for what the record does not state.

| # | Role | Words in the job title |
| - | - | - |
| 1 | sales_engineering | sales engineer, sales engineering, presales, pre sales, vertriebsingenieur, vertriebsingenieurin |
| 2 | sales | sales, sdr, bdr, business development representative, revenue operations, vertrieb, vertriebsleiter, vertriebsleiterin, vertriebsmitarbeiter, vertriebsmitarbeiterin, verkauf, verkaufsleiter, verkaufsleiterin |
| 3 | marketing | marketing, marketingleiter, marketingleiterin, cmo, demand generation |
| 4 | human_resources | human resources, hr, talent acquisition, recruiter, recruiterin, personalleiter, personalleiterin, personalreferent, personalreferentin, personalwesen, leiter personal, leiterin personal, leitung personal, personalleitung, people culture |
| 5 | engineering | engineering, software engineer, software developer, softwareentwickler, softwareentwicklerin, cto, chief technology officer, head of it, it leiter, it leiterin, leiter it, leiterin it |
| 6 | finance | finance, cfo, chief financial officer, controller, controlling, finanzen, buchhaltung |
| 7 | product | product manager, product managerin, product owner, head of product, produktmanager, produktmanagerin |
| 8 | operations | operations, ops, opérations, operaciones, operazioni, coo, chief operating officer, produktionsleiter, produktionsleiterin, produktionsleitung, leiter produktion, leiterin produktion, fertigungsleiter, fertigungsleiterin, leiter fertigung, werksleiter, werksleiterin, werkleiter, werkleiterin, werksleitung, betriebsleiter, betriebsleiterin, betriebsleitung, technischer leiter, technische leiterin, technische leitung, leiter technik, leiterin technik, field service |
| 9 | legal | legal, general counsel, rechtsabteilung, justiziar, justiziarin |
| 10 | support | customer support, technical support, customer service, kundendienst |

| # | Level | Words in the job title |
| - | - | - |
| 1 | training | werkstudent, werkstudentin, working student, praktikant, praktikantin, intern, internship, sales intern, marketing intern, stagiaire, becario, becaria, stagista, trainee, auszubildende, auszubildender, azubi |
| 2 | nothing | assistant, assistent, assistentin, assistenz |
| 3 | nothing | product owner, process owner, system owner, art director |
| 4 | owner, cxo | founder ceo, founder and ceo, ceo founder, ceo and founder, inhaber geschäftsführer, inhaberin geschäftsführerin, geschäftsführender gesellschafter, geschäftsführende gesellschafterin |
| 5 | owner | owner, founder, cofounder, inhaber, inhaberin, gründer, gründerin, mitgründer, mitgründerin |
| 6 | vp | vp, svp, evp, vice president, vizepräsident, vizepräsidentin |
| 7 | cxo | ceo, cfo, cto, coo, cmo, cro, cso, cio, chief executive officer, chief financial officer, chief technology officer, chief operating officer, chief marketing officer, chief revenue officer, chief sales officer, chief information officer, chief commercial officer, managing director, geschäftsführer, geschäftsführerin, vorstand, vorständin, pdg, vd |
| 8 | director | director, direktor, direktorin, directeur, directrice, directora, direttore, direttrice, direktör, head of, leiter, leiterin, vertriebsleiter, vertriebsleiterin, verkaufsleiter, verkaufsleiterin, marketingleiter, marketingleiterin, personalleiter, personalleiterin, abteilungsleiter, abteilungsleiterin, bereichsleiter, bereichsleiterin, produktionsleiter, produktionsleiterin, produktionsleitung, fertigungsleiter, fertigungsleiterin, werksleiter, werksleiterin, werkleiter, werkleiterin, werksleitung, betriebsleiter, betriebsleiterin, betriebsleitung, technische leitung, personalleitung |
| 9 | entry | junior |
| 10 | manager | manager, managerin, responsable, responsabile, team lead, teamlead, teamleiter, teamleiterin, gruppenleiter, gruppenleiterin |
| 11 | senior | senior |
| 12 | entry | sdr, bdr, sales development representative, business development representative |

### Job titles the list cannot read (PF-84)

The two tables above come first and are the only hand-written rules. When a **live** search returns a job title they read nothing for (and the record itself states no role, or no level), one AI call per search is asked about all such titles together. It may name one role and one level from the lists of the lead database, or say "cannot tell". Our code throws away any answer that is not on those lists, then the rule below judges the reading exactly as it judges one made by the table. A reading made by the AI is marked: the reason says "role read by AI from the job title" (or "level …"), and the CSV and the "wrong match" mail say so too. A value the record states itself always wins. A search never fails because this call failed: the title is then "no evidence", as before.

Every title the AI read is kept in the browser (Settings, "Job titles read by AI") so that it can be downloaded, reviewed, and added to the word list: mark the right ones `"approved": true`, then run `npm run titles:approve -- path/to/ai-read-job-titles.json`. Approved whole titles are kept in `lib/ranking/approvedTitles.json` and are looked up after the two tables, only for a part they read nothing for. The test set of 50 titles and its expected answers: docs/quality/TITLE-SET.md.

## Fit

The screens and the downloaded file call the three levels **Strong**, **Medium** and **Low** (the owner, 2026-12-08). In the code and in what a browser keeps, a Strong fit is still `high`.

- **Strong:** every point checked is met.
- **Medium:** the buyer role is met, exactly one other point is not met or has no evidence, and the level is not a known one outside the profile. (A level much more senior than those asked is not counted as outside the profile.)
- **Low:** everything else.

A level that is **known** and not asked for (stated by the record, or read from the title) is always **low**, even with the right department at a matching company. An **unknown** level with the right department stays **medium**.

## Order of the list

1. Fit: Strong, then Medium, then Low.
2. Within the same fit: **new in role** first (below).
3. Then more points met comes first.
4. Then the record checked most recently (`lastVerified`); records without a date come last.
5. Then name, A to Z.

**New in role (PF-35):** the record's `jobStartDate` is a year and a month (a full date is read as its month) in the current month or the three full months before it. A year alone, a date that cannot be read, no date, or a date still to come: not new. The reason is its own sentence ("New in role: started Nov 2026"), kept apart from the five points, so that it changes the order within a fit and never the fit. For the invented demo leads the clock is fixed at **6 December 2026** (`DEMO_DAY`), so that they do not age; the sentence then adds that it is measured from that day. Other lists use today's date.

The same leads and the same profile always give the same list.

## Exclusions

A lead that matches an exclusion of the profile (company domain, industry, or a word in the job title) is not ranked. It is listed separately with the field that matched.
