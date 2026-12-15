# Job-title test set (PF-84)

50 messy, real-looking job titles, English and German, with the expected answer for each, **written on 15 December 2026 before any code that reads titles by AI, and before any run.** The expected answers are one AI model's reading (the builder's), not the owner's: read them, and say which to change. A change after a run rescored on the new set is said so in the report.

**Corrected on 15 December 2026, after the paid run, by the reviewer:** the role of #35 and #41 is `operations` (it was `cannot tell`); #36 stays `cannot tell`. The level of both stays `director`. The scores as the set was written are in docs/rounds/PF-84-report.md and docs/DECISIONS.md; the scores on the corrected set come from `npm run pf84 -- --rescore sonnet` (and `haiku`), which reads the saved answers and calls nothing.

How the answers are scored is fixed in docs/rounds/PF-84.md ("Pass bars"). The roles and levels are the values of the lists the ranking already uses (lib/leads/vocab.ts, People Data Labs' own lists). `cannot tell` is a correct answer where the title does not say.

Rules for the set: no title is a phrase of the code's word list (lib/ranking/titleRules.ts); for every title the word list reads nothing for the role or for the level (tests/titleSet.test.ts keeps both true). A few titles are traps: "Executive Assistant to the CEO" is not a CEO, and "Chief of Staff" is not a chief.

| # | Language | Job title | Role | Level |
| - | - | - | - | - |
| 1 | EN | Growth Hacker | marketing | cannot tell |
| 2 | EN | Head of Revenue Excellence | sales | director |
| 3 | EN | VP Customer Delight | support | vp |
| 4 | EN | Customer Success Ninja | support | cannot tell |
| 5 | EN | Chief Happiness Officer | human_resources | cxo |
| 6 | EN | Founder & Chief Dreamer | cannot tell | owner |
| 7 | EN | Brand Evangelist | marketing | cannot tell |
| 8 | EN | Revenue Growth Associate | sales | cannot tell |
| 9 | EN | Staff Accountant | finance | cannot tell |
| 10 | EN | Principal Software Architect | engineering | senior |
| 11 | EN | DevOps Wrangler | engineering | cannot tell |
| 12 | EN | Staff Site Reliability Engineer | engineering | senior |
| 13 | EN | Talent Partner | human_resources | cannot tell |
| 14 | EN | Head of People and Culture | human_resources | director |
| 15 | EN | Director of Strategic Alliances | partnerships | director |
| 16 | EN | Channel Partnerships Manager | partnerships | manager |
| 17 | EN | Chief of Staff | cannot tell | cannot tell |
| 18 | EN | Managing Partner | cannot tell | partner |
| 19 | EN | In-house Counsel | legal | cannot tell |
| 20 | EN | Research Scientist | research | cannot tell |
| 21 | EN | Instructional Designer | education | cannot tell |
| 22 | EN | Executive Assistant to the CEO | cannot tell | cannot tell |
| 23 | EN | Volunteer Marketing Support | marketing | unpaid |
| 24 | EN | Summer Student, Finance | finance | training |
| 25 | EN | Associate Director, Demand Planning | operations | director |
| 26 | EN | Innovation Catalyst | cannot tell | cannot tell |
| 27 | DE | Leiter Vertriebsinnendienst | sales | director |
| 28 | DE | Teamleitung Kundenbetreuung | support | manager |
| 29 | DE | Geschäftsbereichsleiter Digital | cannot tell | director |
| 30 | DE | Prokurist | cannot tell | cannot tell |
| 31 | DE | Sachbearbeiter Lohnbuchhaltung | finance | cannot tell |
| 32 | DE | Referent Unternehmenskommunikation | marketing | cannot tell |
| 33 | DE | Praktikum Personalmarketing | human_resources | training |
| 34 | DE | Mitinhaber | cannot tell | owner |
| 35 | DE | Leiterin Strategischer Einkauf | operations | director |
| 36 | DE | Technischer Redakteur | cannot tell | cannot tell |
| 37 | DE | Softwarearchitekt | engineering | cannot tell |
| 38 | DE | Fachinformatiker Anwendungsentwicklung | engineering | cannot tell |
| 39 | DE | Vertriebsinnendienstmitarbeiterin | sales | cannot tell |
| 40 | DE | Referentin der Geschäftsleitung | cannot tell | cannot tell |
| 41 | DE | Leiter Qualitätsmanagement | operations | director |
| 42 | DE | Personalentwicklerin | human_resources | cannot tell |
| 43 | DE | Key Account Manager Süd | sales | manager |
| 44 | DE | Auszubildender Bürokaufmann | cannot tell | training |
| 45 | DE | Duale Studentin Wirtschaftsinformatik | cannot tell | training |
| 46 | DE | Unternehmerin | cannot tell | owner |
| 47 | DE | Senior Produktmarketing Spezialistin | marketing | senior |
| 48 | DE | Rechtsanwältin | legal | cannot tell |
| 49 | DE | Kommissionierer | fulfillment | cannot tell |
| 50 | DE | Pflegefachkraft | health | cannot tell |
