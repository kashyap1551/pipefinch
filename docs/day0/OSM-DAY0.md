# First-day test: real companies from OpenStreetMap

Data: © OpenStreetMap contributors, available under the Open Database License (https://www.openstreetmap.org/copyright).

The tables and samples are written by `npx tsx scripts/osmDay0.ts --report` from the answers saved on the owner's computer (not in the repository). "In short" below was written by hand afterwards; running that command again removes it.

## In short

- **The pass bar is not met.** It needed 3 of the 4 cities; only Mannheim passes. As fixed in the round, the feature is dropped or narrowed, and nothing is built.
- **Where it fails:** Frankfurt am Main has 8 transport and logistics companies (10 needed), 37% with a website, and its manufacturing companies reach 33% (40% needed). In Berlin only 28% of the transport and logistics companies have a website. Worms has 1, 3 and 2 companies in the three groups.
- **The verdict does not hang on one rule:** if a `contact:website` tag also counted, Berlin would pass too, which makes 2 of 4. Frankfurt am Main would still lack the tenth transport company.
- **Software and IT holds up best:** it passes in Mannheim, Frankfurt am Main and Berlin. It rests on the one tag `office=it`, and whether those companies really do IT work was not checked.
- **Manufacturing is thinner than its count looks.** In Mannheim, Frankfurt am Main and Worms most of it is metal and window workshops (`craft=*`). Of Pipefinch's own industries, automotive, chemicals, electrical/electronic manufacturing, machinery and plastics have 0 to 2 companies in every city.
- **A large part has no industry at all:** `office=company` alone is on 850 of 2,689 entries in Mannheim, 310 of 1,220 in Frankfurt am Main, 1,402 of 7,036 in Berlin and 30 of 166 in Worms.
- **Coverage differs strongly by city.** Mannheim has more than twice as many entries as Frankfurt am Main, the larger city, and a higher share with a website. The reason was not checked.
- **Not asked for:** other keys, among them `man_made=works`, which the wiki's page on `industrial=*` names beside it. Asking for them would be a new test with a new bar, not a new score for this one.

## How the run went

On 2026-12-06 between 00:01 and 00:33 UTC the script sent 8 requests: 4 were answered and 4 were refused with HTTP 502, "This Overpass API server is currently at capacity". The first three tries for Mannheim were refused; the waits before the next tries were 3, 6 and 12 minutes, and 3 minutes after the refusal for Frankfurt am Main. After the third refusal the query was changed to claim less of the server (120 seconds and 128 MiB instead of 180 seconds and 256 MiB). What it asks for, the table of tags and the pass bar did not change: they were committed before the first answer (commit 9936052). No phone number, email address or `contact:*` value was saved.

## The queries

One query per city to https://overpass-api.de/api/interpreter: named features with office=*, industrial=* or craft=* inside the city's boundary.

| City | Asked (UTC) | Map data as of | Answer size |
| --- | --- | --- | --- |
| Mannheim | 2026-12-06T00:22:37.239Z | 2026-12-06T00:21:50Z | 758 KB |
| Frankfurt am Main | 2026-12-06T00:27:40.021Z | 2026-12-06T00:27:05Z | 442 KB |
| Berlin | 2026-12-06T00:29:19.788Z | 2026-12-06T00:29:02Z | 2930 KB |
| Worms | 2026-12-06T00:31:58.265Z | 2026-12-06T00:31:08Z | 58 KB |

## The pass bar (fixed before the first query)

In at least 3 of the 4 cities, each of transport and logistics, software and IT, and manufacturing has at least 10 named companies, and at least 40% of those have a website (the `website` tag).

**Result: NOT MET.** Cities that pass: 1 of 4 (Mannheim).

| City | Group | Named companies | With website tag | Share | Group passes | Share if contact:website counted (not part of the bar) |
| --- | --- | --- | --- | --- | --- | --- |
| Mannheim | transport and logistics | 54 | 37 | 68% | yes | 72% |
| Mannheim | software and IT | 109 | 96 | 88% | yes | 89% |
| Mannheim | manufacturing | 48 | 32 | 66% | yes | 66% |
| Frankfurt am Main | transport and logistics | 8 | 3 | 37% | no | 50% |
| Frankfurt am Main | software and IT | 42 | 32 | 76% | yes | 83% |
| Frankfurt am Main | manufacturing | 15 | 5 | 33% | no | 33% |
| Berlin | transport and logistics | 107 | 31 | 28% | no | 46% |
| Berlin | software and IT | 207 | 114 | 55% | yes | 84% |
| Berlin | manufacturing | 131 | 55 | 41% | yes | 61% |
| Worms | transport and logistics | 1 | 1 | 100% | no | 100% |
| Worms | software and IT | 3 | 2 | 66% | no | 66% |
| Worms | manufacturing | 2 | 1 | 50% | no | 50% |

The groups' tags:

- transport and logistics: office=airline, office=logistics, industrial=logistics, office=courier, office=transport, office=moving_company, industrial=trucking, industrial=depot, industrial=warehouse
- software and IT: office=it
- manufacturing: industrial=factory, industrial=manufacturing, industrial=machine_shop, industrial=metal_processing, industrial=steel_mill, industrial=steelmaking, industrial=chemical, industrial=electrical, industrial=plastic_processing, industrial=automotive_parts, industrial=furniture, industrial=food_industry, industrial=food_processing, industrial=bakery, industrial=brewery, industrial=sawmill, industrial=brickyard, industrial=brickworks, industrial=concrete_plant, industrial=asphalt_plant, industrial=shipyard, craft=metal_construction, craft=toolmaker, craft=window_construction, craft=boatbuilder

What each group is made of (named companies per tag; tags with none in all cities are left out):

| Group | Tag | Mannheim | Frankfurt am Main | Berlin | Worms |
| --- | --- | --- | --- | --- | --- |
| transport and logistics | office=logistics | 45 | 3 | 21 | 0 |
| transport and logistics | office=courier | 1 | 1 | 1 | 0 |
| transport and logistics | office=transport | 0 | 0 | 2 | 0 |
| transport and logistics | office=moving_company | 5 | 2 | 57 | 1 |
| transport and logistics | industrial=depot | 0 | 2 | 17 | 0 |
| transport and logistics | industrial=warehouse | 3 | 1 | 9 | 0 |
| software and IT | office=it | 109 | 42 | 207 | 3 |
| manufacturing | industrial=factory | 5 | 2 | 50 | 0 |
| manufacturing | industrial=manufacturing | 0 | 0 | 1 | 0 |
| manufacturing | industrial=metal_processing | 0 | 0 | 5 | 0 |
| manufacturing | industrial=food_industry | 0 | 0 | 1 | 0 |
| manufacturing | industrial=bakery | 1 | 0 | 1 | 0 |
| manufacturing | industrial=brewery | 1 | 0 | 2 | 0 |
| manufacturing | industrial=concrete_plant | 2 | 1 | 5 | 0 |
| manufacturing | industrial=asphalt_plant | 1 | 0 | 1 | 0 |
| manufacturing | craft=metal_construction | 34 | 9 | 46 | 1 |
| manufacturing | craft=toolmaker | 0 | 0 | 2 | 0 |
| manufacturing | craft=window_construction | 4 | 3 | 15 | 1 |
| manufacturing | craft=boatbuilder | 0 | 0 | 2 | 0 |

## All named entries

A company is counted once per name and city. These totals also hold public offices, associations, parties and other entries that are not companies.

| City | Named entries | With website tag | Share | Share with website or contact:website | Standing for no industry of the list |
| --- | --- | --- | --- | --- | --- |
| Mannheim | 2689 | 1830 | 68% | 69% | 1049 (39%) |
| Frankfurt am Main | 1220 | 623 | 51% | 55% | 402 (32%) |
| Berlin | 7036 | 2878 | 40% | 62% | 2099 (29%) |
| Worms | 166 | 39 | 23% | 42% | 34 (20%) |

## Count per mapped industry

Named companies, and in brackets the share with a website tag. An entry can count in more than one industry.

| Industry | Mannheim | Frankfurt am Main | Berlin | Worms |
| --- | --- | --- | --- | --- |
| accounting | 121 (61%) | 17 (41%) | 140 (32%) | 5 (0%) |
| airlines/aviation | 0 | 0 | 0 | 0 |
| apparel & fashion | 11 (54%) | 17 (17%) | 88 (7%) | 0 |
| architecture & planning | 43 (58%) | 16 (62%) | 148 (45%) | 1 (0%) |
| arts and crafts | 2 (100%) | 8 (50%) | 65 (44%) | 0 |
| automotive | 0 | 0 | 0 | 0 |
| broadcast media | 0 | 0 | 0 | 0 |
| building materials | 7 (100%) | 4 (25%) | 21 (23%) | 1 (100%) |
| chemicals | 0 | 0 | 0 | 0 |
| civic & social organization | 43 (72%) | 51 (72%) | 356 (44%) | 9 (55%) |
| civil engineering | 2 (50%) | 7 (57%) | 48 (35%) | 2 (50%) |
| computer software | 109 (88%) | 42 (76%) | 207 (55%) | 3 (66%) |
| construction | 262 (51%) | 102 (41%) | 573 (37%) | 18 (33%) |
| consumer services | 23 (43%) | 35 (28%) | 170 (31%) | 5 (20%) |
| dairy | 0 | 0 | 0 | 0 |
| design | 0 | 2 (0%) | 6 (83%) | 0 |
| education management | 18 (55%) | 19 (47%) | 157 (49%) | 2 (50%) |
| electrical/electronic manufacturing | 0 | 0 | 0 | 0 |
| environmental services | 1 (100%) | 0 | 3 (33%) | 0 |
| events services | 6 (83%) | 6 (83%) | 79 (31%) | 1 (0%) |
| facilities services | 10 (70%) | 14 (14%) | 77 (38%) | 1 (0%) |
| farming | 2 (50%) | 3 (33%) | 11 (9%) | 0 |
| financial services | 9 (44%) | 11 (81%) | 39 (43%) | 1 (0%) |
| fine art | 1 (100%) | 0 | 3 (0%) | 0 |
| food & beverages | 1 (100%) | 4 (100%) | 31 (38%) | 2 (100%) |
| food production | 1 (100%) | 1 (100%) | 4 (50%) | 0 |
| furniture | 10 (70%) | 4 (0%) | 35 (37%) | 1 (0%) |
| glass, ceramics & concrete | 2 (100%) | 1 (0%) | 7 (14%) | 0 |
| government administration | 48 (54%) | 79 (39%) | 310 (36%) | 9 (0%) |
| graphic design | 0 | 3 (33%) | 25 (40%) | 1 (0%) |
| higher education | 39 (89%) | 0 | 24 (20%) | 0 |
| hospital & health care | 1 (100%) | 1 (100%) | 11 (45%) | 0 |
| information technology and services | 109 (88%) | 42 (76%) | 207 (55%) | 3 (66%) |
| insurance | 116 (81%) | 48 (35%) | 214 (37%) | 19 (26%) |
| international affairs | 0 | 59 (67%) | 226 (59%) | 0 |
| law practice | 269 (70%) | 58 (60%) | 321 (33%) | 6 (0%) |
| legal services | 272 (70%) | 63 (58%) | 329 (32%) | 8 (0%) |
| legislative office | 0 | 0 | 4 (0%) | 0 |
| leisure, travel & tourism | 1 (100%) | 2 (100%) | 26 (11%) | 0 |
| logistics and supply chain | 45 (66%) | 3 (66%) | 21 (19%) | 0 |
| luxury goods & jewelry | 4 (75%) | 4 (25%) | 27 (33%) | 0 |
| machinery | 0 | 0 | 2 (0%) | 0 |
| management consulting | 60 (81%) | 16 (75%) | 108 (47%) | 0 |
| marketing and advertising | 94 (85%) | 9 (44%) | 117 (43%) | 1 (0%) |
| mechanical or industrial engineering | 6 (50%) | 4 (100%) | 71 (35%) | 1 (0%) |
| medical devices | 4 (50%) | 2 (0%) | 11 (45%) | 2 (0%) |
| medical practice | 5 (60%) | 3 (33%) | 55 (47%) | 1 (0%) |
| mining & metals | 1 (100%) | 1 (0%) | 10 (20%) | 0 |
| music | 1 (100%) | 2 (50%) | 12 (25%) | 0 |
| newspapers | 6 (50%) | 4 (50%) | 14 (42%) | 2 (0%) |
| non-profit organization management | 27 (48%) | 22 (59%) | 182 (47%) | 1 (0%) |
| oil & energy | 5 (0%) | 0 | 0 | 3 (0%) |
| package/freight delivery | 1 (100%) | 1 (0%) | 1 (0%) | 0 |
| paper & forest products | 0 | 7 (0%) | 21 (66%) | 0 |
| philanthropy | 2 (50%) | 4 (100%) | 25 (60%) | 1 (100%) |
| photography | 34 (70%) | 19 (42%) | 95 (37%) | 1 (0%) |
| plastics | 0 | 0 | 0 | 0 |
| political organization | 5 (40%) | 10 (40%) | 103 (39%) | 2 (0%) |
| primary/secondary education | 0 | 0 | 0 | 0 |
| printing | 3 (66%) | 3 (33%) | 39 (46%) | 2 (0%) |
| professional training & coaching | 0 | 2 (0%) | 1 (100%) | 0 |
| publishing | 13 (92%) | 0 | 21 (42%) | 0 |
| real estate | 84 (73%) | 35 (11%) | 240 (27%) | 14 (7%) |
| religious institutions | 18 (66%) | 15 (40%) | 46 (36%) | 1 (0%) |
| renewables & environment | 0 | 0 | 0 | 0 |
| research | 18 (83%) | 9 (44%) | 102 (48%) | 0 |
| security and investigations | 5 (60%) | 7 (28%) | 25 (12%) | 1 (0%) |
| shipbuilding | 0 | 0 | 2 (50%) | 0 |
| staffing and recruiting | 32 (78%) | 6 (33%) | 52 (63%) | 3 (33%) |
| telecommunications | 0 | 8 (25%) | 8 (50%) | 0 |
| textiles | 0 | 1 (0%) | 2 (50%) | 0 |
| translation and localization | 4 (75%) | 4 (25%) | 10 (60%) | 1 (0%) |
| transportation/trucking/railroad | 5 (60%) | 4 (25%) | 76 (28%) | 1 (100%) |
| utilities | 3 (66%) | 0 | 12 (66%) | 1 (0%) |
| warehousing | 3 (100%) | 1 (100%) | 9 (55%) | 0 |
| wholesale | 0 | 0 | 1 (0%) | 0 |
| wine and spirits | 0 | 2 (0%) | 8 (37%) | 4 (0%) |

## Industries OpenStreetMap covers poorly

**No fitting tag among office, industrial and craft** (70 of 147). Some of these may be mapped under other keys, which this test did not read or ask for.

alternative dispute resolution, alternative medicine, animation, aviation & aerospace, banking, biotechnology, business supplies and equipment, capital markets, commercial real estate, computer & network security, computer games, computer hardware, computer networking, consumer electronics, consumer goods, cosmetics, defense & space, e-learning, entertainment, executive office, fishery, fund-raising, gambling & casinos, government relations, health, wellness and fitness, hospitality, human resources, import and export, individual & family services, industrial automation, information services, international trade and development, internet, investment banking, investment management, judiciary, law enforcement, libraries, maritime, market research, media production, mental health care, military, motion pictures and film, museums and institutions, nanotechnology, online media, outsourcing/offshoring, packaging and containers, performing arts, pharmaceuticals, program development, public policy, public relations and communications, public safety, railroad manufacture, ranching, recreational facilities and services, restaurants, retail, semiconductors, sporting goods, sports, supermarkets, think tanks, tobacco, venture capital & private equity, veterinary, wireless, writing and editing

**A tag, but under 10 named companies in every one of the four cities** (25 of 77 mapped industries):

airlines/aviation, automotive, broadcast media, chemicals, dairy, design, electrical/electronic manufacturing, environmental services, fine art, food production, glass, ceramics & concrete, legislative office, machinery, oil & energy, package/freight delivery, plastics, primary/secondary education, professional training & coaching, renewables & environment, shipbuilding, telecommunications, textiles, warehousing, wholesale, wine and spirits

## The most frequent tags that stand for no industry

| City | Tags (entries) |
| --- | --- |
| Mannheim | office=company 850, office=yes 118, office=education 11, office=therapist 10, office=union 7, office=coworking 6, craft=yes 5, industrial=factory 5, office=finance 5, office=trade 5, industrial=scrap_yard 4, office=culture 4 |
| Frankfurt am Main | office=company 310, office=yes 32, office=coworking 12, office=union 9, office=chamber 7, office=therapist 6, office=cooperative 4, craft=sun_protection 3, industrial=data_centre 3, craft=atelier 2, craft=yes 2, industrial=factory 2 |
| Berlin | office=company 1402, office=yes 207, office=coworking 97, office=therapist 67, industrial=factory 50, craft=atelier 31, office=union 21, craft=signmaker 20, office=quango 18, craft=yes 16, craft=saddler 10, office=cooperative 9 |
| Worms | office=company 30, craft=atelier 1, craft=tinsmith 1, industrial=port 1, industrial=scrap_yard 1, office=healer 1, office=yes 1 |

## What a snapshot of these cities would weigh

Companies with at least one mapped or pass-bar tag, as compact JSON with name, tags, website and OpenStreetMap id.

| City | Companies | Size |
| --- | --- | --- |
| Mannheim | 1645 | 204 KB |
| Frankfurt am Main | 820 | 95 KB |
| Berlin | 4986 | 549 KB |
| Worms | 132 | 14 KB |

## Sample names

Only names that carry a company's legal form (GmbH, AG, SE, KGaA, eG, e.V., UG, mbH) are shown, because other names can be a person's name and this repository is public. 4 further names were held back after reading them. The order is fixed by a hash of the OpenStreetMap id, not chosen by hand. These samples therefore look tidier than the whole list.

### Mannheim: transport and logistics

1. BDK Bahndienste Keskin GmbH
2. MTB Transport Logistik GmbH
3. Boten Kurier Service GmbH
4. Detmers - Spedition Detmers-Transport GmbH
5. Alpensped GmbH
6. Braun Spedition GmbH
7. B.A.S.S. Paket & Express GmbH
8. MKL GmbH
9. TIM Transport Intermodal GmbH
10. Kämpf Schrott- und Metallgroßhandel GmbH

### Mannheim: software and IT

1. movilitas consulting AG
2. celsius37.com AG
3. vmapit GmbH
4. IT-BIZ Service GmbH
5. alugha GmbH
6. Bridging IT GmbH
7. NFON AG
8. Pöyry Deutschland GmbH
9. Stadler Mannheim GmbH
10. Dfc - Systems GmbH

### Mannheim: manufacturing

1. Velast GmbH (ehem. Cooper Standard & Metzeler)
2. Klumb & Boos GmbH
3. Schlosserei Wolf GmbH
4. MTS Metal Solutions GmbH
5. Wotec Metalltechnik GmbH
6. Bäckerei Grimminger GmbH
7. AKV Metallbau GmbH
8. Schuster & Co GmbH
9. IMZ GmbH Mannheim
10. Kurpfälzische Asphaltmischwerke GmbH & Co. KG

### Frankfurt am Main: transport and logistics

1. Krüger Internationale Spedition GmbH

### Frankfurt am Main: software and IT

1. SYNGENIO AG
2. Crytek GmbH - Frankfurt Studio
3. Netcentric Deutschland GmbH
4. BioSciTec GmbH
5. ECE GmbH
6. tecRacer Consulting GmbH - Frankfurt
7. DB Systel GmbH
8. iC Consult GmbH
9. FIEBIG GmbH
10. PC & Laptop SO GmbH

### Frankfurt am Main: manufacturing

1. Anton Sonnenschutzsysteme GmbH
2. Mozzi GmbH
3. Mersen Deutschland FFM AG

### Berlin: transport and logistics

1. WWL Spedition AG
2. Fahrwerk Kurier*innenkollektiv GmbH
3. Tavium Logistics GmbH
4. Wichtel Umzüge GmbH
5. Caseking GmbH, Logistikcenter
6. PCI Europe GmbH
7. Damar Spedition GmbH

### Berlin: software and IT

1. GRAEF Informationstechnologie GmbH
2. Endocode AG
3. iris-GmbH infrared & intelligent sensors
4. SectorCon GmbH
5. GoRoot GmbH
6. 030 Datenrettung Berlin GmbH
7. SCI GmbH
8. N+P Informationssysteme GmbH
9. Urban Sports GmbH
10. Doodle Deutschland GmbH

### Berlin: manufacturing

1. Weber Energie und Umwelt Service GmbH
2. Glück & Franke Fenster Rollladen Technik Vertriebs GmbH
3. Geisler & Schambach GmbH
4. rotec GmbH Berlin
5. Maxipack Logistik GmbH & Co. KG
6. Blechverarbeitung Straßner GmbH
7. Witte + Sagasser GmbH
8. beandstop GmbH
9. HD Verzahn- & Drehtechnik GmbH
10. Brose Fahrzeugteile GmbH & Co.

### Worms: transport and logistics

none with a company's legal form

### Worms: software and IT

1. Kalypso Media Group GmbH
2. internet-connect GmbH

### Worms: manufacturing

1. Stahlbau Worms GmbH
2. Fenster Klotz GmbH

### The five largest mapped industries, all four cities together

#### construction (955)

1. Heizung und Sanitär GmbH
2. GWH Sanitär GmbH
3. SH Scandinavianholz GmbH / Berliner Fenster Türen Discount
4. Gerüstbau Dostmann GmbH
5. Bock GmbH Versorgungstechnik
6. Graf Spezialbaustoffe GmbH & Co. KG
7. Willenweber GmbH
8. Schwarzer GmbH Sanitärtechnik
9. TESHGE GmbH
10. Girolami GmbH

#### legal services (672)

1. Gerlach Hünlein Rechtsanwaltsgesellschaft mbH
2. Schulte Rechtsanwälte. Rechtsanwaltsgesellschaft mbH
3. KARIMI.legal Rechtsanwaltsgesellschaft mbH
4. JURIMEDIATE GmbH
5. Wista Rechtsanwalts AG
6. Kücükdag GmbH
7. PLUTA Rechtsanwalts GmbH
8. Deutsches Anwaltsinstitut e.V.
9. JGS Rechtsanwaltsgesellschaft mbH

#### law practice (654)

1. Gerlach Hünlein Rechtsanwaltsgesellschaft mbH
2. Schulte Rechtsanwälte. Rechtsanwaltsgesellschaft mbH
3. KARIMI.legal Rechtsanwaltsgesellschaft mbH
4. JURIMEDIATE GmbH
5. Wista Rechtsanwalts AG
6. Kücükdag GmbH
7. PLUTA Rechtsanwalts GmbH
8. Deutsches Anwaltsinstitut e.V.
9. JGS Rechtsanwaltsgesellschaft mbH

#### civic & social organization (459)

1. Denkmalpflege-Verein Nahverkehr Berlin e.V.
2. youvo e.V.
3. Geschäftsstelle des Verbandes der Automatenkaufleute Berlin und Ostdeutschland e. V.
4. AWO Kreisverband Mannheim e.V.
5. Verband des Verkehrsgewerbes Baden e.V. - Geschäftsstelle Mannheim
6. Tennis Borussia Berlin e.V.
7. Haus der Schreberjugend e.V.
8. Lohnsteuerhilfeverein e.V.
9. FOSSGIS e.V.
10. Kolonie Abendruh e.V.

#### government administration (446)

1. uni-assist e.V.
2. Haus der Volksarbeit e. V.
3. gematik GmbH
4. Die Autobahn GmbH
5. Toll Collect GmbH
6. Kulturveranstaltungen des Bundes in Berlin (KBB) GmbH
7. Metropolregion Rhein-Neckar GmbH

## The table of industries and tags

| Industry | Tags |
| --- | --- |
| accounting | office=accountant, office=tax_advisor |
| airlines/aviation | office=airline |
| apparel & fashion | craft=tailor, craft=dressmaker |
| architecture & planning | office=architect |
| arts and crafts | craft=handicraft, craft=pottery, craft=basket_maker |
| automotive | industrial=automotive_parts |
| broadcast media | office=broadcaster |
| building materials | industrial=brickyard, industrial=brickworks, industrial=concrete_plant, industrial=asphalt_plant, craft=window_construction |
| chemicals | industrial=chemical |
| civic & social organization | office=association, office=club |
| civil engineering | office=surveyor, office=geodesist |
| computer software | office=it |
| construction | office=construction_company, industrial=construction_company, craft=builder, craft=roofer, craft=plasterer, craft=painter, craft=tiler, craft=floorer, craft=parquet_layer, craft=carpet_layer, craft=scaffolder, craft=insulation, craft=plumber, craft=electrician, craft=hvac, craft=glaziery, craft=paver, craft=excavation, craft=interior_work, craft=door_construction, craft=stonemason, craft=carpenter, craft=joiner, craft=metal_construction |
| consumer services | craft=key_cutter, craft=locksmith, craft=shoemaker, craft=electronics_repair, craft=watchmaker, craft=car_repair, craft=car_painter |
| dairy | craft=cheese |
| design | office=interior_design, craft=interior_decorator |
| education management | office=educational_institution |
| electrical/electronic manufacturing | industrial=electrical |
| environmental services | industrial=recycling |
| events services | office=event_management, office=wedding_planner, craft=stand_builder, craft=caterer |
| facilities services | craft=cleaning, craft=chimney_sweeper, craft=gardener, craft=pest_control, office=pest_control |
| farming | industrial=agriculture, craft=beekeeper |
| financial services | office=financial, office=financial_advisor |
| fine art | craft=sculptor |
| food & beverages | craft=confectionery, craft=coffee_roaster, craft=brewery, industrial=brewery |
| food production | industrial=food_industry, industrial=food_processing, industrial=bakery, industrial=grinding_mill, industrial=oil_mill, industrial=rice_mill, industrial=slaughterhouse, craft=bakery, craft=grinding_mill, craft=oil_mill |
| furniture | industrial=furniture, craft=cabinet_maker, craft=upholsterer |
| glass, ceramics & concrete | industrial=concrete_plant, craft=glassblower |
| government administration | office=government, office=administrative |
| graphic design | office=graphic_design |
| higher education | office=university |
| hospital & health care | office=healthcare, office=medical |
| information technology and services | office=it |
| insurance | office=insurance |
| international affairs | office=diplomatic, office=international_organization |
| law practice | office=lawyer |
| legal services | office=lawyer, office=notary |
| legislative office | office=politician |
| leisure, travel & tourism | office=travel_agent, office=guide |
| logistics and supply chain | office=logistics, industrial=logistics |
| luxury goods & jewelry | craft=jeweller, craft=goldsmith |
| machinery | industrial=machine_shop, craft=toolmaker |
| management consulting | office=consulting |
| marketing and advertising | office=advertising_agency |
| mechanical or industrial engineering | office=engineer |
| medical devices | craft=dental_technician |
| medical practice | office=physician |
| mining & metals | industrial=mine, industrial=quarry, industrial=metal_processing, industrial=steel_mill, industrial=steelmaking, craft=blacksmith |
| music | craft=musical_instrument, craft=luthier, craft=organ_builder |
| newspapers | office=newspaper |
| non-profit organization management | office=ngo, office=charity |
| oil & energy | industrial=oil, industrial=gas, industrial=refinery, industrial=petroleum_terminal, industrial=wellsite |
| package/freight delivery | office=courier |
| paper & forest products | industrial=sawmill, craft=sawmill, office=forestry |
| philanthropy | office=foundation |
| photography | craft=photographer, craft=photographic_laboratory |
| plastics | industrial=plastic_processing |
| political organization | office=political_party |
| primary/secondary education | office=school |
| printing | craft=printer, craft=print_shop, craft=printmaker, craft=bookbinder |
| professional training & coaching | office=tutoring |
| publishing | office=publisher |
| real estate | office=estate_agent, office=property_management |
| religious institutions | office=religion, office=parish |
| renewables & environment | craft=photovoltaic |
| research | office=research |
| security and investigations | office=security, office=private_investigator |
| shipbuilding | industrial=shipyard, craft=boatbuilder |
| staffing and recruiting | office=employment_agency |
| telecommunications | office=telecommunication |
| textiles | craft=weaver, craft=embroiderer |
| translation and localization | office=translator |
| transportation/trucking/railroad | office=transport, office=moving_company, industrial=trucking, industrial=depot |
| utilities | office=energy_supplier, office=water_utility, industrial=heating_station |
| warehousing | industrial=warehouse |
| wholesale | industrial=distributor |
| wine and spirits | craft=winery, craft=distillery, industrial=winery |
