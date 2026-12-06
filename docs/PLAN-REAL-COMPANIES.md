# Plan: real companies for visitors

**Not built. The first-day test did not meet its bar (docs/day0/OSM-DAY0.md, 2026-12-06). Kept as a record.**

**Status: DRAFT for the reviewer. Nothing here is built. The first-day test did not meet its pass bar (docs/day0/OSM-DAY0.md), so by the rule of round PF-32 nothing is built unless the feature is first narrowed and a new bar is set.** Written on 2026-12-06. Nothing in it is legal advice.

## 0. Recommendation

Drop the feature as designed, and do not start any of it before the launch of 10 December.

The test failed on two of the three kinds of company a business seller is likely to ask for (transport and logistics, manufacturing), and for many industries OpenStreetMap, as asked here, has next to nothing. A visitor would often get an empty or odd list under the words "real companies".

If the reviewer wants a narrower version later: **software and IT companies in large German cities only.** That group passed in 3 of the 4 cities. Choosing it now, after seeing the numbers, proves nothing yet: it needs a new bar fixed in advance and cities that were not looked at (for example Hamburg, München, Köln), and a read by hand of whether `office=it` entries really are IT companies.

The rest of this plan describes how the feature would be built, for that case.

## 1. What a visitor would get

The visitor describes their business, confirms the profile, picks a city from the list, and sees 5 to 10 companies: name, category, city, website if there is one, a link to the company's OpenStreetMap entry, and a button "People at <company> on LinkedIn". No people's names, phone numbers or email addresses.

## 2. Where the data comes from

A snapshot: a script, run by hand, saves the companies of a fixed list of cities as dated files in the repository. The site reads only those files and never asks OpenStreetMap or Overpass.

**Before any snapshot, the source has to be settled:**

- The OpenStreetMap wiki says of the public server at overpass-api.de: "This server is for use by the OSM community only", use by apps and websites is "strongly discouraged", and commercial use is against the usage policy "in pretty much all cases" (https://wiki.openstreetmap.org/wiki/Overpass_API). A snapshot keeps visitors away from that server, but the snapshot itself would still be taken from it for a product's website.
- The server operator's own terms (https://www.fossgis.de/arbeitsgruppen/osm-server/nutzungsbedingungen/) refused the automated reading and are **unread**. The owner should read them in a browser.
- On the test day 4 of 8 requests were refused because the server was full. About 23 cities in one sitting would likely meet that often.

**Proposal:** build the snapshot from Geofabrik's downloadable extracts instead (https://download.geofabrik.de/europe/germany/index.html: one file per federal state, for example Berlin 95.8 MB and Baden-Württemberg 625 MB, or all of Germany 4.6 GB, under the ODbL), and filter them on the owner's computer. This needs a tool that reads the `.osm.pbf` format; which one has not been looked into.

## 3. Cities

The 15 largest German cities by population on 2025-12-31, as Wikipedia lists them (https://de.wikipedia.org/wiki/Liste_der_Gro%C3%9F-_und_Mittelst%C3%A4dte_in_Deutschland; the Federal Statistical Office's page held no table that could be read): Berlin, Hamburg, München, Köln, Frankfurt am Main, Düsseldorf, Leipzig, Stuttgart, Dortmund, Bremen, Essen, Dresden, Nürnberg, Hannover, Duisburg.

Plus Rhein-Neckar, proposed as its eight independent cities (https://de.wikipedia.org/wiki/Rhein-Neckar): Mannheim, Heidelberg, Ludwigshafen am Rhein, Worms, Neustadt an der Weinstraße, Speyer, Frankenthal (Pfalz), Landau in der Pfalz. The region's seven rural districts are left out of a first version. That makes 23 places. Worms had 132 usable companies in the test, so the smaller ones may be too thin to offer.

Each city's boundary has to be checked before it is added; the test confirmed only Mannheim, Frankfurt am Main, Berlin and Worms.

## 4. The snapshot files

One file per city, `lib/companies/snapshot/<city>.json` (not under `data/`, which git ignores), plus a `README.md` with the licence notice and an index of cities and dates.

```json
{
  "format": 1,
  "city": "Sampletown",
  "dataAsOf": "2026-01-02T03:04:05Z",
  "source": "OpenStreetMap",
  "attribution": "© OpenStreetMap contributors",
  "licence": "https://opendatacommons.org/licenses/odbl/1-0/",
  "companies": [
    { "type": "node", "id": 900000101, "name": "Sample Freight GmbH", "tags": ["office=logistics"], "website": "https://freight.example.com" }
  ]
}
```

- Kept per company: OpenStreetMap type and id, name, the `office`, `industrial` and `craft` values, and the `website` tag if there is one. Never phone, email or `contact:*` values.
- The industry is not stored. The code reads it from the tags with the table (lib/osm/industryTags.ts), so a corrected table needs no new download.
- Only companies whose tags stand for an industry of the list are kept.

**Size**, measured on the test's data as compact JSON:

| City | Companies | Size |
| - | - | - |
| Mannheim | 1,645 | 204 KB |
| Frankfurt am Main | 820 | 95 KB |
| Berlin | 4,986 | 549 KB |
| Worms | 132 | 14 KB |

For all 23 places a rough guess is 2 to 7 MB in total; 19 of them were not measured.

## 5. How fit is shown

OpenStreetMap, as read here, gives no company size, no headquarters and no people. So:

- No "high / medium / low". The list says it matches **industry and city only**.
- Each reason names a field of the record, as everywhere in Pipefinch: "Industry: from the OpenStreetMap tag office=it". "City: the entry lies inside Mannheim's boundary."
- "Company size: no evidence". Also said: the entry may be a branch, so the headquarters may be elsewhere.
- The profile's size bands and buyer roles do not filter. The profile's excluded industries and excluded company domains (compared with the website's domain) do.
- The feature is offered only when the profile's countries include Germany.
- An industry without a tag, or with fewer than 5 companies in the city, is said so plainly. The list is not padded with other industries.
- Which 5 to 10: companies with a website first, then a fixed shuffled order, so that the alphabet does not decide.

## 6. The LinkedIn button

It would open `https://www.linkedin.com/search/results/people/?keywords=<company name>` in a new tab, only when clicked. **No official LinkedIn page documenting this address was found**; only third parties describe it. Before it is coded, the owner would click it by hand with an invented name and a real one. Pipefinch reads nothing back from LinkedIn.

The link to a company's entry would be `https://www.openstreetmap.org/<type>/<id>`. That address form still has to be checked against an official page before coding.

## 7. Attribution and licence

From https://www.openstreetmap.org/copyright, https://osmfoundation.org/wiki/Licence/Attribution_Guidelines and https://opendatacommons.org/licenses/odbl/1-0/:

- **On the page:** "© OpenStreetMap contributors", linked to https://www.openstreetmap.org/copyright, with the words that the data is under the Open Database License. Next to the list, readable without a click.
- **In the repository:** the snapshot is an extract, which the ODbL treats as a derivative database if it is a substantial part; plan as if it is. The folder's `README.md` and each file carry the credit and the licence address. The files are offered under the ODbL, and the public repository is the machine-readable copy; the page links to the folder.
- The repository has no licence file of its own. The reviewer should decide whether to add one that says the snapshot folder is ODbL and what applies to the code.
- Not proposed for a first version: a CSV download of these companies. It would pass the data on and would need its own notice.

## 8. What the privacy page must add (DRAFT)

- "The real companies on this page come from OpenStreetMap. Pipefinch keeps a dated copy and does not contact OpenStreetMap while you use it."
- "The companies are picked in your browser. Your profile is not sent anywhere for this list."
- "A company's website, its OpenStreetMap entry and the LinkedIn search open only when you press them. The LinkedIn button puts the company's name into LinkedIn's search."
- "Some companies are one person's business, so a company name can be a person's name. To have an entry left out here, write to the contact above. To change it for everyone, edit OpenStreetMap."

The present line "Every person and company the demo shows is invented." would become false and must change, and so must the matching claims in README.md, the case study and the first page. "Picked in your browser" is a design choice that the build would have to keep.

## 9. Refreshing the snapshot

1. About every three months the owner runs one script by hand (not written yet).
2. It writes the city files with the new date and prints, per city, the counts before and after.
3. A city that lost more than a fifth of its companies is looked at before it is committed.
4. `npm run verify`, commit, merge. The page shows each city's "data as of" date.

## 10. Risks

| Risk | What it means | Answer in the plan |
| - | - | - |
| A sole trader's business name is a person's name | Personal data in a public repository and on the page | Keep only names with a company's legal form, or leave out `craft=*` and single practices. Decide before any file is committed. This cuts many real companies. |
| Stale data | Closed or moved companies shown as real | Show the date; say that entries can be out of date; refresh by hand |
| Uneven coverage | Mannheim looked far better mapped than Frankfurt am Main | Offer only city and industry pairs that have enough companies |
| Wrong category | `office=it` or `office=company` says little | Show the tag, so that the visitor can check |
| Anyone can edit OpenStreetMap | Spam, insults or a harmful website address in a name or link | Only `http` and `https` links, opened without access to the page; the owner reads the changes of a refresh; a way to leave an entry out |
| Source terms | The public Overpass server is not meant for this | Section 2 |
| LinkedIn changes its address | The button leads nowhere | The owner clicks it at each refresh |
| Licence | Share-alike on the extract | Section 7 |
| Launch | A new claim, "real companies", a few days before 10 December | Section 0 |

## 11. Tests it would need

- Offline only, with invented fixtures; no test calls OpenStreetMap, LinkedIn or Geofabrik.
- The reader of the source drops phone, email and `contact:*` values (as tests/osm.test.ts does now).
- Every committed snapshot file matches the format, carries the credit, licence and date, and holds no `@`, phone number or `contact:` text; every website is `http` or `https`.
- The industry table covers every industry of the list.
- The picking: only the chosen city and industries; exclusions applied; at most 10; the same order every time; the honest message when there are fewer than 5.
- Browser tests: the credit is visible without a click; nothing is requested from another host until a button is pressed; the LinkedIn address holds the company's name, correctly encoded; accessibility checks in light and dark.
- A rule test that no page or route of the site imports the Overpass module.
- The privacy page and docs/WORDING.md list every new sentence.

## 12. The visitor's words (all DRAFT, none in the app)

| Where | Sentence |
| - | - |
| heading | Real companies in your city |
| intro | Companies from OpenStreetMap that match your profile's industries. Company size and people are not known. |
| city list | Pick a German city |
| button | Show companies |
| count | {count} companies in {city}, matched on industry and city only. |
| card, reason | Industry: from the OpenStreetMap tag {tag}. |
| card, reason | City: the entry lies inside {city}. |
| card, size | Company size: no evidence |
| card, branch | This may be a branch. The headquarters may be elsewhere. |
| card, no website | No website in OpenStreetMap |
| card, links | Website · OpenStreetMap entry |
| card, button | People at {company} on LinkedIn |
| fewer than 5 | OpenStreetMap lists only {count} such companies in {city}. |
| no tag | OpenStreetMap has no category Pipefinch can use for {industry}. |
| profile outside Germany | Real companies are shown for Germany only. |
| date | Data as of {date}. Entries can be out of date. |
| credit | Company data © OpenStreetMap contributors, Open Database License |
| licence link | Get this data |

## 13. Open questions for the reviewer and owner

1. Drop it, or narrow it to software and IT and test again with a new bar on new cities?
2. If it goes on: Overpass or Geofabrik extracts? And will the owner read the FOSSGIS terms?
3. Sole traders: only names with a company's legal form, or all names?
4. Is `website` alone enough, or may the `website` address be taken from `contact:website` too? The round's rule forbids storing any `contact:*` field; in Berlin it changes the transport share from 28% to 46%.
5. The day-0 report shows real company names, some of which contain a surname (a person's full name was held back). Is that acceptable in a public repository?
6. Rhein-Neckar: eight cities only, or the rural districts too?
7. Should the repository get a licence file?
8. Does the owner accept that the LinkedIn search address is undocumented?
