# The night's list of problems (from 27 December 2026)

One list for the whole night: carried over from PF-86, found by measuring (PF-102), by the six walks (PF-103), by trying to break it (PF-104), by comparing (PF-105) and by the second walk (PF-108).

**How bad:** 0 to 4. 1 cosmetic, 2 small, 3 big, 4 stops the person.
**Who judged:** an AI in every row (the builder, or a fresh helper that saw only pictures and played a person). **No person tested this.**

## Carried over from docs/rounds/PF-86-issues.md (still open on 27 December)

| # | Where | Problem | Who | Bad | Why it matters | Status |
| - | - | - | - | - | - | - |
| 7 | Find leads, the profile | "Never sell to these industries: not enough information" in italics reads like a fault. It means the text names none. | builder | 2 | Looks broken on the first thing a visitor checks. | repaired (PF-106) |
| 8 | Leads, phone | With leads picked, the bar of actions covers about a third of the screen. | builder | 2 | The list behind it cannot be read. | not repaired: the bar still covers about a third of a phone's screen while leads are picked; it can be cleared |
| 9 | Leads | Two ways to export read differently: the top menu and the bar below. | builder | 2 | Two ways to do one thing look like two things. | repaired (PF-106) |
| 10 | Lead panel | "Company research" stands under the draft and "Add to outreach". | builder | 2 | A seller who wants to research first scrolls past them. | repaired (PF-106) |
| 11 | Lead panel | Two fit measures: "Strong fit" at the top, "Fit score: 10 out of 10" in the research, and nothing says they differ. | builder | 2 | The reader cannot tell which to trust. | repaired (PF-106) |
| 12 | Leads list | Only a fit label; the reason is one click away per lead. | builder | 2 | "Why this one?" is the product's promise. | repaired (PF-106) |
| 13 | Find leads, phone | "Choose an example, or fill it in yourself." stands below the whole form. | builder | 2 | Far from the choice it explains. | repaired (PF-106) |
| 14 | Everywhere | Lead names are 20 px high, row boxes 16 px; phone controls 40 to 42 px. | builder | 1 | Small to press. | partly (PF-106): lead names are 24 px to press; row boxes are pressed by a 36 px area; phone controls stay 40 to 42 px |
| 15 | Outreach, Import, Leads, first page | Outreach empty shows a blue "Export"; Import shows the browser's own file box; "On the outreach board" unexplained; the Fit arrow points up while Strong is on top; 11 px text in the first page's picture. | builder | 1 | Small things that read as unfinished. | partly (PF-106): no export on an empty board, the fit arrow points down, the import page has its own drop area; “On the outreach board” and the first page's small picture text stay |

## Found by the six walks (PF-103), before any repair

Pictures: `screenshots/pf-103/<person>-<width>/`. People: 1 agency founder, 2 packaging-machine seller, 3 head of sales, 4 careful German seller, 5 sceptic, 6 recruiter; "B" is the builder. "Bad" is the builder's rating after looking; where a helper rated higher, the line says so.

| # | Where | Problem | Who | Bad | Why it matters | Status |
| - | - | - | - | - | - | - |
| 16 | Import (p2-1280/06) | A German Excel export with a title and an empty line above the column names is refused: "no column with a person's name", though Vorname and Nachname are there. | 2 | 4 | The most ordinary German file does not go in at all. | repaired (PF-106) |
| 17 | Import (p3-1280/02) | An unchanged HubSpot export is refused: "Associated Company" is not read as the company. | 3 | 4 | The other most ordinary file does not go in. | repaired (PF-106) |
| 18 | Import (p4-1280/09) | A "Land" column is listed as not used, every country reads "Not stated", and there is no way to say what the column is. | 4, 2 | 4 | A profile that asks for a country can match nobody. | repaired (PF-106) |
| 19 | Imported list (p4-1280/10) | German industry words (Gesundheitswesen, Logistik, Spedition) never match the profile's industries: all 59 leads are "Low". | 4 | 4 | The ranking says nothing. | repaired (PF-106) |
| 20 | Imported list | German job titles such as Produktionsleiterin, Werksleiterin, Betriebsleiter, Technischer Leiter are mostly not read as a department or a level. | B | 3 | The seller's best people rank with the worst. | repaired (PF-106) |
| 21 | Import (p2, p3, after choosing) | No list of the columns that were found, no way to say which column is which; the message names one missing thing only. | 2, 3 | 3 | The person has to edit the file blind, one error at a time. | repaired (PF-106) |
| 22 | Ranked lists (p4-1280/10, p1-1280/11) | No reason in the row, and nothing says what orders leads of the same fit; a lead with no industry stands above the clinics. Raises 12. | 1, 2, 4, 5 | 3 | "Why this one, why this order?" is the product's promise. | repaired (PF-106) |
| 23 | Import without a profile | The page sends the person to Find leads, which ends on the demo list; nothing leads back to the file. | 2, 3 | 3 | The task is lost half way, and 20 invented leads look like the result. | repaired (PF-106) |
| 24 | Import | The same file chosen again after fixing it does nothing: the file box keeps its old value. The page says "choose it again". | B | 3 | Following the page's own instruction fails silently. | repaired (PF-106) |
| 25 | Import (p3-1280/04) | After a refused file, "Leads 20" and "Saved lists 1" (demo) show in the sidebar and nothing on the page says whose they are. | 3 | 2 | They can be taken for the person's contacts. | partly (PF-106): the example's count is not shown on the import page, and the label says “Demo data” or “Your own list” |
| 26 | Import (p3-1280/02) | The refusal is plain text under a closed fold, with no sign that it is an error. | 3 | 2 | Easily read as more help text. | repaired (PF-106) |
| 27 | Import | No word that an Excel file has to be saved as CSV; an .xlsx file gets a message about a missing name column. | 2 | 2 | The list is an Excel file. | repaired (PF-106) |
| 28 | Import, after ranking (p4-390/09) | The ranked people start several screens down, under the file box and two cards. | B, 4 | 2 | The result of the whole task is out of sight. | repaired (PF-106) |
| 29 | Front page (p2-390/01) | Only "Try the demo" and "Find leads". Ranking your own list is not mentioned, on a phone nowhere. | 2 | 3 | The one thing that works with real data and no code is hidden. | open: the front page is part 6 |
| 30 | Find leads, phone (p2-390/04) | The text says "or rank your own list" with no link beside it; the button is far down the form. | 2 | 2 | Hunting for the way in. | repaired (PF-106) |
| 31 | Find leads, AI off (p1-1280/06) | A large "What does your business sell" box invites typing, then small print says it is not read. The founder's words appear nowhere. Helper: 4. | 1, 6 | 3 | The first thing asked for is thrown away. | repaired (PF-106) |
| 32 | Find leads (p1-1280/04, 05) | Five fields, four of them optional, stand before "Fill it in myself", which is below the first screen. On a computer "Try an example" comes before the text box in the page's order when AI is on. | 1, reviewer | 3 | Too much form, and no clear next step. | repaired (PF-106) |
| 33 | Front page, Find leads | "Try the demo" and "Find leads" cannot be told apart; "Needs an access code" reads as if nothing works without one. | 1, 2, 6 | 2 | Hesitation on the first press. | open: the front page is part 6 |
| 34 | Find leads, AI off | "They replace the AI's industries and are not sent to the AI" while AI is off. | 1, 6 | 2 | Makes no sense. | repaired (PF-106) |
| 35 | Leads, no match (p1-1280/10, 11) | No invented lead fits; "Show them anyway" gives 20 "Low" strangers with no word on which point is missed most or what to loosen. Helper: 4. | 1 | 3 | The person without a list learns nothing from it. | repaired (PF-106) |
| 36 | Leads, no match | "None of the 40" beside a list and a count of 20. | 1 | 2 | The numbers stop being believed. | repaired (PF-106) |
| 37 | Draft, demo lead not prepared (p1-1280/13) | The template says only that the person started a job, then two blanks; nothing the founder typed is in it. | 1 | 2 | The hard sentence is still to write. | not repaired: the template's wording is approved and was not changed tonight |
| 38 | Draft, import (p4-1280/14, p1-1280/13) | The only answer to "may I write?" is one grey line after drafting. Nothing at import, in the list or at export, and it does not say what to check. | 4, 1 | 3 | The biggest legal risk is the least visible. | repaired (PF-106) |
| 39 | Lead panel (p5-1280/08) | "Strong fit" beside "Fit score: 8 out of 10": all profile points are full and the missing 2 are reasons to call, which nothing says. Raises 11. | 5 | 3 | The reader cannot tell which to trust. | repaired (PF-106) |
| 40 | Leads, phone (p5-390) | Two "Director of Operations", one Strong, one Medium: the difference (company size) is not on the phone's list. | 5 | 3 | Looks like the same facts in two places. | repaired (PF-106) |
| 41 | Reasons (p5) | "Company size does not match: 1,001–5,000" never says which sizes were asked; "matches" lines only repeat the record. | 5, 6 | 3 | True but useless. | repaired (PF-106) |
| 42 | Lead panel | Nothing says that one missed point makes "Medium"; a fact that is missing is badged like a wrong one. | 5 | 2 | "Why only Medium?" has no answer. | repaired (PF-106) |
| 43 | Lead panel | "New in role" orders the list but is in neither the reasons' count nor the score; "They are hiring" earns no point while another kind of news earns one. | 5 | 2 | Looks arbitrary. | partly (PF-106): the order is written under the list; which news earns a point in the research score is as before |
| 44 | Lead panel (p5) | Scrolled, the panel loses the name, the fit and the close button. | 5 | 2 | On a phone there is no way out in sight. | repaired (PF-106) |
| 45 | Leads | The "Strong fits" card is filled blue like a chosen filter, the cards look pressable, and there is no "Low" card. | 5 | 2 | Pressing them does nothing. | repaired (PF-106) |
| 46 | Saved lists, phone (p6-390/10) | Words break apart: "Transp / ortatio / n", buttons "Op / en", "Re / na / me", "Del / ete". | 6 | 3 | The page reads as broken. | repaired (PF-106) |
| 47 | Profile confirm bar (p5, p6) | The pinned bar covers the form and cuts a line in the description box. | 5, 6, B | 2 | Fields hide behind the button. | repaired (PF-106) |
| 48 | Front page (p6) | Who built it and the case study are only in the footer; the first words in the demo are "AI is switched off". | 6 | 2 | A visitor with three minutes misses the point. | open: the front page is part 6 |
| 49 | Front page (p6) | The fit rule is said with terms ("every point", "buyer role") without naming the points. | 6 | 2 | The rule cannot be checked from it. | open: the front page is part 6 |
| 50 | Profile (p6) | "Your profile is below" while nothing below is in view. | 6 | 2 | The press seems to have done nothing. | repaired (PF-106) |
| 51 | Prepared draft (p6) | Weak wording ("Dear Taylor Example", no sender). Prepared drafts are not to be exchanged tonight. | 6 | 2 | It is the showcase. | not repaired: the prepared drafts were not to be exchanged tonight |
| 52 | Draft buttons (p1, p4) | A long grey paragraph about servers and codes under "Find email" and "Draft first email". | 1, 4, 6 | 2 | Nobody can tell what the press will do. | partly (PF-106): for one's own list the note is one short line; the long note elsewhere is a sentence you approved and a test holds it |
| 53 | Draft, imported lead (p4-1280/12) | Drafting sends a real person's details to Pipefinch's server even with no access code, where only a template made by code comes back. | 4 | 3 | Nothing needs to leave the computer. | repaired (PF-106) |
| 54 | Lead panel (p4-1280/12) | "No email lookup… Pick another lead" stands directly above the email address the record holds. | 4 | 2 | Reads like an error. | repaired (PF-106) |
| 55 | Privacy page | Says "press 'Search'", "'Suggest a profile'", "'Draft email'": the buttons are called otherwise. Two near-identical paragraphs on drafts. What happens to a CSV file is the last line of the demo section. | 4, B | 2 | The careful reader cannot match it to the screen. | partly (PF-106): the privacy page names the buttons as they are; the two paragraphs on drafts both stay |
| 56 | Privacy page | The host is named only in the line about logs; two different contact addresses (chinmay@ and contact@). | 4 | 2 | "Who gets my data, and whom do I ask?" | not repaired: the lines under “Who runs it” are approved and held by a test; which address is which is your choice |
| 57 | Import, after ranking | "Demo data" stays on screen over the person's own file; the page does not say that anyone using this browser can see the saved names. | 4 | 2 | Which rules hold for my people? | repaired (PF-106) |
| 58 | Lists, phone (p4-390/10) | A bare "Not stated" with no label; industry and size are gone. | 4 | 2 | Cannot tell what is missing. | repaired (PF-106) |
| 59 | Draft for a German contact | English is chosen by default; the draft has no line on how to say no and no sender. | 4 | 2 | Cannot be sent as it is. | partly (PF-106): a German draft is the first choice for one's own list in Germany and Austria; no opt-out line or sender was added (the draft's wording is approved) |
| 60 | Phone, any page | Outside the menu nothing shows the "Demo data" label or that leads exist. | 3 | 2 | Sample and real cannot be told apart. | repaired (PF-106) |
| 61 | Profile | Nothing says whether "Confirm profile and find leads" searches the person's file or something else. | 3, 2 | 2 | The person came for their own list. | repaired (PF-106) |
| 62 | Small print | "Company" column head with nothing under it on a phone; company names cut off; the rule fold opens as a thin tall column; code names like (company.sizeRange); "Level: entry" raw; initials circles in the headline read as letters; "Open the demo" lies over rows of the preview; large blank areas. | 1, 5, 6 | 1 | Reads as unfinished. | not repaired: cosmetic |

## Found by measuring (PF-102)

| # | Where | Problem | Who | Bad | Why it matters | Status |
| - | - | - | - | - | - | - |
| 63 | Every response | No content policy, no framing, sniffing or referrer header. | B | 3 | A bar of the night; a site that takes files should have them. | repaired (PF-106) |
| 64 | /api | No limit on the size of a request or the number of requests (beyond wrong codes and the daily caps of live calls); 3 MB is read before it is refused. | B | 3 | A bar of the night. | repaired (PF-106) |
| 65 | Saved lists, slow phone | Largest content visible after 3.6 s (bar: 2.5 s). | B | 2 | Feels slow. | repaired (PF-106); the speed is measured again in part 7 |
| 66 | Every page | One description for every page, and it says "invented demo data only", also on the import page. | B | 2 | Wrong in search results and shared links. | repaired (PF-106) |

## Found by comparing with three other importers (PF-105, docs/COMPARED.md)

| # | Where | Problem | Who | Bad | Why it matters | Status |
| - | - | - | - | - | - | - |
| 67 | Import | The file cannot be dragged onto the page. | B | 2 | Normal elsewhere. | repaired (PF-106) |
| 68 | Import | Which file types and how large is not said before choosing. | B | 1 | A surprise only after trying. | repaired (PF-106) |
| 69 | Import | No look at the first rows, and no way to leave a column out (with 21). | B | 2 | No check before trusting the result. | repaired (PF-106) |
| 70 | Imported list | The same person twice is not pointed out. | B | 2 | The same person may be written to twice. | repaired (PF-106) |
| 71 | Import | No sentence about being allowed to contact the people (with 38). | B | 2 | Normal at import elsewhere. | repaired (PF-106) |
| 72 | Lists | No search by name. | B | 2 | 2,000 rows cannot be searched for one person. | repaired (PF-106) |
| 73 | Import | No file of the rows that could not be used. | B | 1 | Fixing many rows means copying numbers off the screen. | repaired (PF-106) |

## Found by trying to break it (PF-104)

Attempts: `scripts/night-break.ts`, at 1280 and 390 wide. Pictures and what the screen said: `screenshots/pf-104/`. The build under test was made before the import repairs of PF-106.

| # | Where | Problem | Who | Bad | Why it matters | Status |
| - | - | - | - | - | - | - |
| 74 | Find leads and lead panel, a server answer of the wrong shape | "Draft first email" shows "Drafting…" for ever and the page throws an error; "Confirm profile and find leads" goes back with nothing said. | B | 3 | The person presses and nothing happens, with no way out. | repaired (PF-106) |
| 75 | Find leads, the leave-out list | Only the first 100 lines are used (and none over 100 characters), and nothing says so. A customer listed further down stays in the list. | B | 3 | The page promises "their leads are left out of every list". | repaired (PF-106) |
| 76 | Search and draft, slow answer (20 s) | Only "Searching…" or "Drafting…": nothing says it is slow or what to do. | B | 2 | Looks hung. | repaired (PF-106) |
| 77 | Any page, connection lost, phone | A link opens the browser's own error page. | B | 2 | The person is out of the app with no sentence from it. | repaired (PF-106) |
| 78 | Find leads, reload | The typed description and the form are gone. | B | 2 | What the person typed is lost. | repaired (PF-106) |
| 79 | Import, reload after ranking | The import page is empty and Leads shows the example list again; nothing says the ranked file is in Saved lists. | B | 2 | Looks as if the list is lost. | repaired (PF-106) |
| 80 | Import, a picture or a PDF | "No column with a person's name": says the wrong thing about the file. | B | 2 | The person looks for a column in a picture. | repaired (PF-106) |
| 81 | Import | Excel's "Unicode text", tab-separated files and a title above the column names are refused. | B | 3 | Ordinary files do not go in (with 16). | repaired (PF-106) |
| 82 | Find leads, the description | Text over 2,000 characters is cut off without a word. | B | 2 | Part of what was pasted is gone unseen. | repaired (PF-106) |
| 83 | Leads, double click | "Export CSV" downloads two files; "Add to outreach" ends with "Added to the outreach board: 0." | B | 2 | Looks as if nothing was added. | repaired (PF-106) |
| 84 | Saved lists, storage full | Says "Nothing is saved yet", not that the browser refused to save. | B | 1 | The reason is only on the Leads page. | not repaired: cosmetic |
| 85 | Saved data from a newer version | It is written over without a word. No such version exists today. | B | 1 | Only matters after a version 2. | not repaired: cosmetic; no such version exists today |

Held up: nothing entered (names the four fields), 30 MB (says the limit), empty file, damaged quote (says the row), odd text in names and titles (shown as text, nothing runs, nothing sticks out), back and forward, two tabs, offline or refused server answers ("could not be reached. Try again"), storage switched off, unreadable saved data, a long word, a page that does not exist.

