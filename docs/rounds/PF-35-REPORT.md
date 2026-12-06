# PF-35 report

Branch `pf-35-ranking`. No AI call, no provider call, no network call outside the local test server. No instruction text or hash changed. `npm run verify` green (tsc, lint 0 errors 0 warnings, 1901 tests, build). `npm run e2e` green (119 passed, 5 skipped as before). Pushed, not merged.

## Parts done

All of A, B, C1 to C6 and D. Nothing was cut.

- **A.** The set (56 leads), its fixture, the scorer, and the BEFORE score were committed first (74e9f3a), before any rule changed. The AFTER document is `docs/quality/RANKING-SET-AFTER.md`; `tests/rankingSet.test.ts` checks that it says what the code gives.
- **B.** Levels have an order (a level up to two steps above the highest asked counts; further above is Medium at best, with a note). Industry names: "&" is "and", plus 33 hand-written families. New title words in French, Spanish, Italian and others, with accents ignored. "New in role" (start date in the current month or the 3 months before), a sentence of its own and a place in the order within a fit, never a change of fit. The demo's clock is fixed at 6 December 2026. New list order: fit, new in role, points met, last checked, name.
- **C1.** With the server's AI off, "Suggest my customer profile" and the "what is sent" line are gone; "Try an example" comes first, then the box, then "Fill it in myself" (the main button) and "Rank your own list (CSV)", with one explaining line.
- **C2.** When no invented demo lead is above Low for a searched profile, the page says so and offers "Rank your own list", "Try an example" and "Show them anyway".
- **C3.** The import page lists the columns it reads, offers a sample file (five invented people), and "Use a saved profile". An import is saved as its own list "Imported: {file name}"; it never replaces a search's list and is left out of "Use a saved profile".
- **C4.** The outreach board is filled only by "Add to outreach" (in a lead's panel and in the bar for ticked leads). Rows already on a board stay.
- **C5.** The `field = value` lines are behind "Show the record". The Person section shows role and level read from the title, marked "from job title".
- **C6.** Country names by rule (with four exceptions), display names in "Facts from the record", a 404 page in the app's look.
- **D.** Screenshots (light, dark, phone) are in `e2e/screenshots/pf-35/`, which git ignores. A new spec `e2e/pf35.e2e.ts` scans the changed pages with axe and takes them.

## The set's scores, before and after

| Measure | Before | After |
| - | - | - |
| Part 1: the 40 example leads in their band | 40 of 40 | 40 of 40 |
| Part 2: the 16 leads in their band | 6 of 16 | 16 of 16 |
| Rows 1 to 10 | 4 of 10 | 10 of 10 |
| Row 16 first among the Highs | no | yes |

All four bars: **PASS** (docs/quality/RANKING-SET-AFTER.md). Caution: the rules were written with the 16 rows in front of me, so 16 of 16 shows the rules do what you meant, not that they fit other lists.

## The industry families (for you to read)

33 families over the 147 industries; each industry is in at most one. Written by hand; no outside source. In `lib/leads/industryFamilies.ts`.

- food and drink: food production, food & beverages, dairy, wine and spirits
- farming and fishing: farming, ranching, fishery
- logistics and transport: logistics and supply chain, transportation/trucking/railroad, package/freight delivery, warehousing, maritime
- air travel: airlines/aviation, aviation & aerospace
- machinery and automation: machinery, industrial automation
- vehicles and transport equipment: automotive, railroad manufacture, shipbuilding
- money and investment: financial services, banking, capital markets, investment banking, investment management, venture capital & private equity
- energy: utilities, renewables & environment, oil & energy
- software and IT: computer software, information technology and services, internet, computer & network security, computer networking
- hardware and electronics: computer hardware, semiconductors, electrical/electronic manufacturing, consumer electronics
- telecoms: telecommunications, wireless
- health care: hospital & health care, medical practice, mental health care
- life sciences: pharmaceuticals, biotechnology
- wellness: health, wellness and fitness, alternative medicine
- education: education management, higher education, primary/secondary education, e-learning, professional training & coaching
- film, television and music: broadcast media, media production, motion pictures and film, animation, music
- news and publishing: newspapers, publishing, writing and editing, online media
- arts and culture: fine art, arts and crafts, museums and institutions, performing arts, libraries
- design: design, graphic design
- marketing and communications: marketing and advertising, public relations and communications, market research
- law: law practice, legal services, alternative dispute resolution
- government and policy: government administration, government relations, legislative office, public policy, political organization, judiciary, international affairs
- defence and public safety: military, defense & space, law enforcement, public safety
- non-profit: non-profit organization management, philanthropy, fund-raising, civic & social organization
- property: real estate, commercial real estate
- construction: construction, civil engineering, architecture & planning, building materials, glass, ceramics & concrete
- shops: retail, supermarkets
- trade: wholesale, import and export, international trade and development
- fashion and textiles: apparel & fashion, luxury goods & jewelry, textiles
- hospitality and travel: hospitality, restaurants, leisure, travel & tourism, events services, recreational facilities and services
- people and recruiting: human resources, staffing and recruiting
- chemicals and plastics: chemicals, plastics
- paper and packaging: paper & forest products, packaging and containers, printing

**Standing alone (32, only their own name matches):** accounting, business supplies and equipment, computer games, consumer goods, consumer services, cosmetics, entertainment, environmental services, executive office, facilities services, furniture, gambling & casinos, individual & family services, information services, insurance, management consulting, mechanical or industrial engineering, medical devices, mining & metals, nanotechnology, outsourcing/offshoring, photography, program development, religious institutions, research, security and investigations, sporting goods, sports, think tanks, tobacco, translation and localization, veterinary.

Two choices to look at: "mechanical or industrial engineering" is **not** in "machinery and automation" (a test, `Tilda Example`, pins that it is not); "banking" and "financial services" **are** together.

## Every new sentence (DRAFT; all in docs/WORDING.md, section PF-35)

Rules page:
- ruleMedium (replaces the approved one): "Medium: the buyer role is met, and exactly one other point is not met or has no evidence. A known buyer level below the levels asked is always Low."
- ruleLevelAbove: "A buyer level above the levels asked counts as a match, up to two steps above the highest one. Further above than that is Medium at best."

Reasons:
- reasonLevelAbove: "{title} is above {level}, which counts as a match"
- reasonMuchMoreSenior: "Much more senior than the levels you chose"
- reasonSameFamily: "{industry} is in the same family as {with}"
- reasonNewInRole: "New in role: started {month}"
- reasonAsOf: "(as of 6 Dec 2026)"
- showRecord: "Show the record"

Front door:
- noAiLine: "On this public demo AI is switched off, so nothing can suggest a profile. Try an example, fill the profile in yourself, or rank your own list."
- rankOwnList: "Rank your own list (CSV)"
- noDemoFit: "None of the 40 invented demo leads fit this profile. Rank your own list instead, or try an example."
- showAnyway: "Show them anyway"

Import page:
- importColumnsHeading: "Which columns are read"
- importColumnsNeeded: "Needed: a name (Full Name, or First Name and Last Name) and a Company."
- importColumnsRead: "Read when present: Job Title (also Title, Position), Company Domain (also Website), Company Size (a head count such as 250, also # Employees), Industry, Company Country (the country where the company has its headquarters), Company City, Role, Levels, LinkedIn URL, Email, Job Start Date and Last Verified."
- importColumnsCountry: "A plain Country or City column is not read: in most files it says where the person lives, not where the company is."
- importColumnsOther: "Any other column is left out."
- importSample: "Download a sample file"
- importUseSaved: "Use a saved profile"
- importUseSavedChoose: "Choose a saved profile"

Outreach:
- boardEmpty (replaces the approved one): "No leads yet. Open a lead on the Leads page and choose “Add to outreach”."
- addToOutreach: "Add to outreach"; onOutreach: "On the outreach board"; addedToOutreach: "Added to the outreach board: {count}."

404 page:
- notFoundTitle: "Pipefinch — page not found"; notFoundHeading: "Page not found"; notFoundText: "There is no page at this address. Go to Find leads, or back to the first page."; notFoundHome: "First page"

## Old assertions I changed (as you chose: "update them, and list each one")

Each pinned a rule this round replaces. None was loosened to make code pass; each is marked "PF-35" in a comment.

1. `tests/ranking.test.ts`: a marketing person at level director, against a profile whose marketing buyer asks for director: "not met" became "met" (a level above counts). I added a check that entry level stays "not met".
2. `tests/ranking.test.ts` (ranking the invented leads): the first five names and their (fit, points) now put the leads new in role first within a fit: Greta, Hannes, Paul, Tilda, Ines (was Greta, Hannes, Ines, Jonas, Luca).
3. `tests/demoRanking.test.ts`: the High rows of the example profile now start with Hannes Sample (new in role); the others keep their order.
4. `tests/results.test.ts`: a download row also carries the lead's notes.
5. `tests/titleRules.test.ts`: "from job title" shows 4 times in the lead card (was 2): role and level in the reasons, and now in the Person section (where "Not stated" used to be).
6. `tests/board.test.ts` (several): a saved list no longer puts its leads on the board, so the helper `withList` adds them first; "are those of the saved lists" became "are only those put on it" (and checks a saved list puts none); "keeps nothing for a lead that is back at the start" became "keeps the lead on the board" (the entry stays, because having one is what puts a lead on the board); in "clearing", the other list's second lead is no longer on the board (`[second]`, was `[second, third]`) and coming back later no longer restarts a lead at "to contact"; the boardEmpty sentence is checked as DRAFT, not approved.
7. `tests/rankingSet.test.ts`: the scorer takes the fixed clock; the AFTER document is checked like the BEFORE one.
8. The old e2e tests: `e2e/profile.e2e.ts` (two tests), `e2e/industries.e2e.ts` (three), `e2e/outreach.e2e.ts` (the board's setup now ticks all leads and adds them), `e2e/home.e2e.ts` (reasons count, record behind "Show the record"), `e2e/privacy.e2e.ts`. The AI path tests use a helper `serverAiOn` that makes the page as a server with AI on would; it causes one React hydration notice (#418), which those two tests filter, and nothing else.

## Things to know

- **A rule slip of mine.** Early in the round I used `sed -i` once (to mark two rows of the fixture), which CLAUDE.md rule 7 forbids. The result was checked and is right, but it left `fixtures/ranking/ranking-set.json.bak`. The file is untracked and **was not committed**; you can delete it.
- **Two small things I saw and did not change:** (1) on the front door with AI off, the empty profile card still says "Suggest it from your description, choose an example, or fill it in yourself." (an approved sentence; it now points at something that is not there). (2) In "Show the record", `person.jobTitle` appears twice when both role and level were read from the title.
- "Show them anyway" shows the Low leads in the usual order; I did not rank them differently.
- The demo's clock is fixed, so "New in role" on the 40 example leads never ages; other lists use today's date.

## Questions

1. Should the sentence on the empty profile card be changed when AI is off (see above)?
2. Are the 33 families right? The two I would look at first: "banking" with "financial services", and "mechanical or industrial engineering" standing alone.
3. Should "Add to outreach" also exist on the Saved lists page, or is the Leads page enough?
