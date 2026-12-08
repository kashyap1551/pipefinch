# Pipefinch: a case study

Square brackets name the document in this repository that backs a number. The records cover 3 to 7 December 2026 [docs/DECISIONS.md]. They hold no user interviews, no market figures and no sales results, and none are claimed here.

**Live demo: https://pipefinch.vercel.app** (invented people and companies only).

## The problem and the user

Why this problem, in my words:

> I'm preparing for SaaS sales and go-to-market roles, and finding who to sell to is the first job of any sales team. Lead tools are costly for small businesses and rarely say why a lead fits.

The user is a B2B seller who has to decide who to approach, and what to write first [CLAUDE.md].

## What it does

1. You describe your business in two sentences.
2. The AI proposes a customer profile. You correct and confirm it.
3. A rule written in code ranks the leads, and each reason names a field of the lead record.
4. You pick leads, look up a work email and draft a first email in English or German.
5. You export a CSV with HubSpot or Pipedrive column names, or send the leads to your own webhook. Pipefinch never sends emails [CLAUDE.md].

**Try it:** "Try the demo", then "Confirm profile and find leads", open Alex Sample and press "Draft first email" [docs/DECISIONS.md, PF-19]. The demo covers five markets with 8 invented leads each [docs/DECISIONS.md, PF-8].

![The Leads page on a computer: sidebar, the example profile, filters and the ranked table of invented leads](rounds/pf-9/results-1280x800-light.png)

*The Leads page, from the browser tests. Every person and company is invented.*

Live search is built for People Data Labs (100 records a month free, without contact data) and email lookup for Hunter (50 credits a month free). Apollo was refused because the people search on its free plan is paid-only (tested on Day 0, not re-checked) [docs/DECISIONS.md, "Data providers"]. With my access code, live features work on the public site too, with at most 5 real leads a search (see "Real leads for code holders" and "The first real search" below) [docs/DECISIONS.md, PF-41].

## How it was built

By me, a product management student who does not code, with Claude in two roles: a reviewer in chat that writes one instruction file per round, and a builder (Claude Code) that runs it and writes a report [docs/rounds/README.md]. Tests come first, no test may reach the network, and calls to real services need my explicit go [CLAUDE.md]. On 5 December 1,749 tests and 95 browser tests passed, with 5 browser tests skipped by design [docs/rounds/PF-18-REPORT.md]. On 7 December, at the end of PF-44, 2,241 tests and 139 browser tests passed, with 9 browser tests skipped [docs/rounds/PF-44-REPORT.md].

"Send to my CRM" was also tried for real on 5 December: from the live site, the reviewer sent one invented demo lead to a free test address at webhook.site, not to a CRM, and it arrived with no email address, key or access code. The first try had failed, because the browser first asks the receiving address whether it accepts requests from another page, and that was not yet switched on there: a real limit of sending from the browser, not a bug [docs/CRM-WEBHOOK.md].

## How the AI is used, and kept honest

The AI does two jobs: it proposes the customer profile and drafts the email. Searching, ranking, import and export are plain code [CLAUDE.md], so a ranking can be checked against its written rule [docs/RANKING.md].

- **Approved instructions.** I approved both instruction texts. A test pins each text's fingerprint (profile `e51de7b701`, email `7d1fa6be1b`), so a changed word fails the tests [docs/WORDING.md].
- **No quote, no field.** Every filled field of a profile must quote words from the description, or it is emptied [docs/DECISIONS.md, PF-3].
- **Code checks every draft,** as far as code can tell: at most 120 words, a greeting, no link, no name, job title, place or number that neither the lead record nor the seller's description holds, no listed product claim the seller did not make, no offer that names whom the seller sells to, and for German the formal "Sie" [docs/WORDING.md; docs/DECISIONS.md, PF-43]. A rejected draft is not shown; a template made by code takes its place [docs/DECISIONS.md, PF-4].
- **No AI and no lead database without the code.** The public host has its settings now, and only a request with a valid access code reaches a provider: every route checks the code on the server first [docs/DECISIONS.md, PF-40 and PF-41; docs/LAUNCH-CHECKLIST.md].
- **The demo's AI drafts were written in advance** and are labelled: "Prepared in advance by AI for this invented lead, checked by code, and read by an AI reviewer before publishing. No AI was used just now. The checks can miss things: read it before you use it." [docs/WORDING.md] The AI reviewer is Claude in chat [docs/quality/demo-drafts-review-2026-12-07.md]. In a check of the live site, showing such a draft sent no request to the server's API [docs/DECISIONS.md, PF-19].

## The profile builder, measured

Five invented businesses, each with an answer key fixed before the first measured run; a business counts only if all six rules hold. **Target: 4 of 5.** Three more businesses were later held out and never used to tune the instructions [docs/quality/TEST-BUSINESSES.md]. I started every run.

| Run (December) | Model | Matched | What followed | Record |
| - | - | - | - | - |
| 3rd, first | gpt-oss-20b | no answer for any | A length limit on every request (the likeliest cause, not proven) | [docs/DECISIONS.md, PF-5a] |
| 3rd, about 23:50 | gpt-oss-20b | 0 of 5 | New instructions: the model had never seen our industry names | [docs/DECISIONS.md, PF-5c] |
| 4th | gpt-oss-20b | 1 of 5 | The bigger model, same text | [docs/DECISIONS.md, PF-5d] |
| 4th | gpt-oss-120b | 2 of 5 | Bigger model kept; three instruction rules changed | [docs/DECISIONS.md, PF-5d] |
| 4th, about 03:20 + 3 held out | gpt-oss-120b | 2 of 5, held out 2 of 3; 43 of 48 checks | Two fixes in our own code | [docs/rounds/PF-6b.md] |
| after the fixes | gpt-oss-120b | **3 of 5, held out 3 of 3; 46 of 48 checks** | **Target not reached.** I accepted it | [docs/rounds/PF-9.md] |

Read the scores with care. The instructions were rewritten after seeing the first five fail, so a score on those five likely flatters them [docs/rounds/PF-5c-REPORT.md]. One of the two code fixes was prompted by a held-out business, and three held-out businesses are a very small sample. The 43 of 48 was worked out afterwards [docs/rounds/PF-6b.md], and for the last run neither the date nor the console output is recorded [docs/DECISIONS.md, PF-9].

## The email drafts, measured

Each run asked gpt-oss-120b for four drafts about invented leads: a warehouse case and a bakery case, in English and German. "Accepted" means our checks found nothing unbacked. It does not mean the email is good.

| Run | Accepted | What reading them found, and what changed | Record |
| - | - | - | - |
| 4 Dec, about 04:10 | 1 of 4 | A job title the record did not state; two refusals for a "15" our code likely misread. Two new instruction rules | [docs/rounds/PF-6c.md] |
| 4 Dec, 19:4x | 4 of 4 | English words in German, subjects in lower case. A rule and a check for subjects | [docs/rounds/PF-9.md] |
| 4 Dec, about 20:55 | 4 of 4 | **Both bakery drafts claimed features nobody had stated.** A new check for product claims | [docs/rounds/PF-11.md] |
| 4 Dec, about 22:00 | 3 of 4 | The new check caught an invented "real time" claim in German. More claim words, a check for English in German, a new rule | [docs/rounds/PF-12.md] |
| 5 Dec, about 00:10, with rules 14 and 16 | 3 of 4 | The rejected German draft had copied "motion-sensing" from the seller's English description. An accepted English one still says "manage inventory more efficiently", which no check catches | [docs/rounds/PF-14.md] |

I started every run; the console output is not in the repository [docs/DECISIONS.md, PF-6c to PF-14]. The checks and instructions changed between runs, so the figures do not measure the same thing, and four drafts are too few to call anything a rate. The German still needs a human edit.

### The email story, live checks 1 to 4 (7 December)

After the 33 prepared drafts, the reviewer wrote a plan to fix what reading them had shown: a draft should say why it is written to this person now, never open with a sentence about the writer, never tell the person whom the seller targets, and end with a closing phrase. Five invented cases and four bars were fixed before any run: our checks accept at least 4 of 5; none opens with filler or tells the person whom the seller targets; the new case opens with the start in the role as a plain fact; and the reviewer would send at least 4 of 5 as written [docs/quality/EMAIL-2-PLAN.md]. I started every live check.

| Check | Writer | Accepted | What reading them found | Record |
| - | - | - | - | - |
| 1 (not scored) | the free model | **0 of 5** | All five failed "does not start with a greeting". The cause was **the reviewer's own wording of rule 17**: it said to begin with the reason to write, so the model began there, before the greeting. I approved a corrected wording | [docs/quality/EMAIL-2-PLAN.md, "Live check 1"] |
| 2 | the free model, `gpt-oss-120b` | 3 of 5 | All four bars missed: "I see you ..." openings, a sentence telling the person whom the seller targets, wrong German; the reviewer would have sent none | [docs/quality/EMAIL-2-PLAN.md, "Live check 2"] |
| 3 | Claude Haiku through OpenRouter | 3 of 5 | Bars 2 and 3 met, 1 and 4 missed (the reviewer would have sent 2). **Two drafts were refused only because the model wrote one block with no line breaks.** Our instructions had asked for an order of parts and never for a line for each, while our check wanted the closing on its own line. That was our missing rule, not the model's | [docs/quality/EMAIL-2-PLAN.md, "Live check 3"] |
| 4 | the same, after the fix | **4 of 5** | **All four bars met.** The reviewer would have sent 4 of 5 as written. The one refusal: its list of facts gave a value for the headquarters city that is not the record's, though the email text itself was right | [docs/quality/EMAIL-2-PLAN.md, "Live check 4"] |

**The fix between 3 and 4** was in code, not in the model: the model answers in five parts (greeting, reason, offer, ask, closing) and our code builds the email, one part on each line. It changes layout only, never a word, and a test compares the words before and after [docs/DECISIONS.md, PF-39].

**What was still weak at check 4:** three drafts mention the seller's team size (allowed, since it is in the seller's description, but it adds little); one says "you oversee operations in food & beverages", the industry label as given; one has a padding sentence ("this may be worth a look"). These are flags, not failures. Check 4 cost at most $0.0078 by OpenRouter's count.

**The decision:** the emails are closed as working. With `DRAFT_PROVIDER=openrouter` and `DRAFT_MODEL=anthropic/claude-haiku-5.5`, Haiku writes the drafts. The template stays the fallback, and it is the default when nothing is set [docs/DECISIONS.md, 2026-12-07]. The bars were never changed, and no instruction was tuned to a single result. The measurements are still small: five drafts, one run each, so "4 of 5" is a result of that run and not a rate.

### The demo's prepared drafts

On 5 December one run asked for 48 drafts: English for all 40 demo leads, German for the 8 German-market leads [docs/DECISIONS.md, PF-17]. The checks of the time accepted 28 [docs/rounds/PF-18.md]. Then the reviewer read all 48, and the checks turned out **wrong in both directions**:

- **Too strict:** 17 drafts were rejected only for "designed for" or "built for", a false alarm where the description says whom the product is sold to [docs/rounds/PF-18.md]. 13 of those 17 are shown now [docs/rounds/PF-18-REPORT.md].
- **Too loose:** the read found drafts with no greeting and invented features that the checks had let through. It left out 9 of the 28 accepted drafts [docs/rounds/PF-18-REPORT.md].

With changed checks, 40 of the 48 passed [docs/rounds/PF-18-REPORT.md]. The demo then showed 33, those that passed both the new checks and the read; 7 that passed the checks were left out by the read alone [docs/quality/demo-drafts-review-2026-12-05.md].

### The demo emails, read twice

Later checks were stricter, and 17 of those 33 no longer passed them, so a visitor got the template. The other 16 came from the free model, before the five-part layout. I had Claude Haiku write the 33 again [docs/DECISIONS.md, PF-42].

- **First reading.** 32 new drafts passed our checks, and one was refused. The reviewer read all 32, passed 23 and said no to 9, all for one reason: the offer told the person whom the seller sells to, as in "built for machinery and industrial automation companies". Our own instructions forbid that, and our checks had let all nine through [docs/quality/demo-drafts-review-2026-12-07.md].
- **A new check in code,** for the offer only. Measured on the saved run, it refused all 9 and none of the 23. It was built with those drafts in view, so this shows that it fits them, not that it will catch the next one. A wording that is on none of its lists still gets through [docs/DECISIONS.md, PF-43].
- **A second ask, only for the refused ones:** the 9 and the one refused the first time. 6 passed the checks and the reviewer's read, and 4 were refused again. The demo drafts were closed there [docs/DECISIONS.md, PF-44].

The demo now shows 29 of the 33, and the template for the other 4. The two runs cost a few cents of prepaid credit.

## Real companies for visitors, tested and dropped

The question: can a visitor get 5 to 10 real companies for free? The source tried was OpenStreetMap. The bar was fixed before the first query: in at least 3 of 4 German cities, each of transport and logistics, software and IT, and manufacturing needs at least 10 named companies, at least 40% of them with a website. **Result: 1 of 4 cities passed,** so the feature was dropped and nothing of it is on the site. 4 of the 8 requests, among them the first three, were refused because the public OpenStreetMap server was at capacity. What the query asks for did not change; after the third refusal it claimed less of the server's time and memory. What would change the answer is a company database that records industry and size, which costs money and is out of scope [docs/day0/OSM-DAY0.md; docs/DECISIONS.md, PF-32 and PF-33].

## Real leads for code holders, and why no extra service was needed

On 7 December I decided that people who have my access code may try Pipefinch on their own business with real leads on the public site; without the code the site stays the demo. A code holder can suggest a profile, search (at most 5 people), find one work email and draft an email. The keys stay on the server, every live route checks the code on the server first, and ten wrong codes from one address within 15 minutes lock that address out for the rest of the 15 minutes [docs/DECISIONS.md, PF-40 part B].

**Why no shared store.** The first plan was a lasting, shared counter (a free Redis store) so that the daily caps held across servers and restarts. It stopped on a question: did that store's free plan need a card, and what did it do at its limit? The docs did not say. The answer turned out not to matter, because the money is guarded by the providers themselves, and the caps are a fairness limit only [docs/LIVE-FOR-CODE-PLAN.md, section 3].

**What reads what is left.** People Data Labs has no usage endpoint, but every answer carries a header with the credits left, so the code reads it from the search's own response and never makes an extra request for it. Hunter has a free account call, made at most once every ten minutes. A search is refused when fewer than 10 PDL credits are known to be left, a lookup when fewer than 2 of Hunter's are, and a fresh server that knows nothing allows the first call and lets the provider's own limit be the stop. PDL's docs show the header on an enrichment call and do not say that a search answer carries it too; the first real search showed that it does [docs/DECISIONS.md, PF-40 part B and PF-41].

### The money rule

**Free plans and prepaid credits only: nothing may be able to charge my card.** The reviewer checked each account's own billing page on 7 December:

- **Hunter:** Free plan, 50 credits a month, "No payment card". A used-up quota gives 429.
- **Groq:** the Free plan is the current plan. Limits give 429.
- **People Data Labs:** every API is on the Free plan; Person Search has 100 credits a month, none used when checked, before the first real search, and the billing page offers only "Add Payment Method". At zero, all requests return 402.
- **OpenRouter** (for the drafts): prepaid credits, automatic top-up off, and a key with its own $2 limit; a 402 or 403 stops it.

So the daily caps (20 PDL records, 5 Hunter lookups, 20 AI calls) are counted in each server's memory and start again from zero on a restart. They keep one visitor from using the month's allowance in a day, and they say so; they are not what protects the card [docs/DECISIONS.md, 2026-12-07].

## The first real search

It worked, on the third try. The reviewer ran it on the public site, in my browser, with my access code [docs/DECISIONS.md, PF-41].

1. **Refused.** The People Data Labs key I had typed into Vercel was wrong. I pasted it again.
2. **Answered, and then lost.** The page had been opened before the site was deployed again, and moving to the Leads page reloaded it. The access code and the list were only in the page's memory, so the demo appeared instead. Credits may have been spent for nothing. That was our fault: a result that costs credits has to survive a reload. The list is now saved in the browser the moment it arrives.
3. **Worked.** 10 real leads, all Strong fit; about 70 real leads left for the month; one work email, labelled as guessed and not verified; a Claude Haiku draft that the reviewer would send; and a wrong code was refused.

**What else the reviewer's check found:**

- The AI's profile suggestion failed the first time and worked the second.
- The profile came back with no buyers, although my description names them. Code now reads the job titles from the description when the AI gives none. This was tested on saved answers only, with no live check since on record.
- All 10 leads came from one country, although the profile had three. The database decides the mix. The search was not changed; the README names this as a limit.

**Five leads per search.** After this check I cut a real search from 10 leads to 5. The free plan has 100 search credits a month, shared by everyone who has the code, and 10 are held back, which leaves about 18 searches of 5 [docs/DECISIONS.md, PF-41].

## Decisions that changed

| Date | First | Then, and why | Record |
| - | - | - | - |
| 3 Dec | Role and level never read from job titles | Read by a written rule where the record states neither, and marked "from job title" | [docs/DECISIONS.md, PF-2R] |
| 4 Dec | The smaller model | The bigger one: 2 of 5 against 1 of 5 with the same text | [docs/DECISIONS.md, PF-5d] |
| 4 Dec | At most 3 industries per profile | Up to 5, picked by the user, with or without the AI | [docs/DECISIONS.md, PF-6a] |
| 4 Dec | A demo of mostly German companies on plain pages | Five markets, in a layout like a familiar CRM | [docs/DECISIONS.md, PF-8] |
| 5 Dec | Only a template email on the public demo | Real AI drafts too, written once in advance: the template made no sense to a visitor | [docs/DECISIONS.md, PF-17] |
| 5 Dec | No more changes to the email instructions or checks before launch | Hours later the checks changed, after the 48 drafts were read. The instructions did not | [docs/DECISIONS.md, PF-14 and PF-18] |
| 3 Dec, then 7 Dec | Live data only on my own computer | Real leads for people with my access code, on the public site: at most 10 a search at first, 5 after the first real search. The demo stays what everyone else sees | [docs/DECISIONS.md, 2026-12-03, PF-40 and PF-41] |
| 7 Dec | A shared store for the daily caps, planned and then stopped on a question | None: free plans with no card stop each service at its own limit, so the caps only keep things fair | [docs/DECISIONS.md, 2026-12-07] |
| 7 Dec | The free model for the email drafts, with the template as the only fallback | Claude Haiku through OpenRouter when I set it, after live check 4 met every bar | [docs/DECISIONS.md, 2026-12-07] |
| — | A Haiku draft for each of the 33 demo leads that had a prepared one | 29, and the template for 4. Their first drafts were turned down in the reviewer's read and their second by the checks, so the demo drafts were closed instead of asking again | [docs/DECISIONS.md, PF-44] |

## Honest mistakes

- **We trusted a promise.** Groq's documentation says its strict mode "Never errors or produces invalid JSON". An answer was still refused over an empty value, so everything is checked again in our own code [docs/DECISIONS.md, PF-5b].
- **We asked for the impossible.** The first instructions told the model to use only allowed values, and never showed it our industry names [docs/DECISIONS.md, PF-5c].
- **Not every miss was the model's.** Two profile misses came from our own code [docs/DECISIONS.md, PF-6b].
- **A perfect score was not one.** Two of four "accepted" drafts invented product claims [docs/rounds/PF-11.md].
- **A fix that would have fixed nothing.** The first wording of the "designed for" exception matched none of the demo descriptions. The builder saw it during the round and asked [docs/rounds/PF-18-REPORT.md].
- **The reviewer's own wording broke live check 1.** Rule 17 told the model to begin with the reason to write, so all five drafts skipped the greeting. 0 of 5 was our fault, not the model's [docs/quality/EMAIL-2-PLAN.md].
- **We never asked for line breaks.** Live check 3 refused two good drafts because the model wrote one block, and our instructions had never asked for one line a part. The fix went into code [docs/DECISIONS.md, PF-39].
- **A header we had not seen on a search.** The credits-left header was documented with an enrichment example only. The first real search showed that a search answer carries it too [docs/DECISIONS.md, PF-40 and PF-41].
- **We lost a search that may have cost credits.** A reload wiped the list before it was saved [docs/DECISIONS.md, PF-41].
- **Nine drafts broke our own rule, and our checks let them through.** Only reading them found it [docs/DECISIONS.md, PF-43].

## What is left

**Before the launch on 10 December** [docs/HANDOFF.md], open on the launch checklist: a new access code, needed before the code is given to anyone [docs/LAUNCH-CHECKLIST.md].

**After it:**

- The profile builder is still short of its target.
- Known gaps in the email checks: a claim in words that are not on the list, English words that are not on the list in German drafts, an invented company or city in German that the code cannot recognise, an offer that names the seller's customers in words that are on no list. Every draft has to be read before it is used [docs/DECISIONS.md, PF-4, PF-11 and PF-14].
- Live search and email lookup have had one real check, no more, and CSV files have not been test-imported into HubSpot, Pipedrive or Apollo [docs/DECISIONS.md, "CSV columns"].
- The browser tests run in Chromium only; no test on Safari, Firefox or a screen reader is recorded.
- Not built: sending to HubSpot directly, Gmail drafts, a dashboard, a place for a user's own provider keys and Apollo [docs/HANDOFF.md]. A lasting store for the daily caps was decided against, not forgotten [docs/DECISIONS.md, 2026-12-07].

### What I would do next, with a budget

All of this needs money or time that this project has not spent. In the order I would do it:

1. **More real leads.** A paid People Data Labs plan, so that real leads are not limited to about 18 searches of 5 a month for everyone together. With paid plans the caps become a money guard, and then they need a lasting shared store, which is the part that was decided against for now.
2. **Real companies for visitors.** The free map data failed the first-day test; a company database that records industry and size is the way to a visitor getting real companies without a code [docs/day0/OSM-DAY0.md].
3. **Read the drafts for longer.** More than five drafts a check, with a second person reading them, before calling the emails good.
4. **Send to HubSpot directly,** and test-import the CSV files into HubSpot, Pipedrive and Apollo, which has not been done.
5. **Test on Safari, Firefox and a screen reader,** since the browser tests run in Chromium only.

How it could earn money: [a one-page business case](BUSINESS-CASE.md).

<img src="rounds/pf-9/results-390x844-light.png" width="300" alt="The Leads page on a phone: the profile folded to one line and each lead as a compact row">

*The same Leads page on a phone.*
