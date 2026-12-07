# Pipefinch: a case study

Square brackets name the document in this repository that backs a number. The records cover 3 to 6 December 2026 [docs/DECISIONS.md]. They hold no user interviews, no market figures and no sales results, and none are claimed here.

**Live demo: https://pipefinch.vercel.app** (invented people and companies only).

This case study covers Pipefinch up to its demo version. Since then, people with an access code can run real searches. An updated version is being written.

## The problem and the user

Why this problem, in the owner's words:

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

Live search is built for People Data Labs (100 records a month free, without contact data) and email lookup for Hunter (50 credits a month free). Apollo was refused because the people search on its free plan is paid-only (tested on Day 0, not re-checked) [docs/DECISIONS.md, "Data providers"]. Live features run only on the owner's computer, and no live search or email lookup through the app is on record yet [README.md].

## How it was built

By a product management student who does not code, with Claude in two roles: a reviewer in chat that writes one instruction file per round, and a builder (Claude Code) that runs it and writes a report [docs/rounds/README.md]. Tests come first, no test may reach the network, and calls to real services need the owner's explicit go [CLAUDE.md]. On 5 December 1,749 tests and 95 browser tests passed, with 5 browser tests skipped by design [docs/rounds/PF-18-REPORT.md].

"Send to my CRM" was also tried for real on 5 December: from the live site, the reviewer sent one invented demo lead to a free test address at webhook.site, not to a CRM, and it arrived with no email address, key or access code. The first try had failed, because the browser first asks the receiving address whether it accepts requests from another page, and that was not yet switched on there: a real limit of sending from the browser, not a bug [docs/CRM-WEBHOOK.md].

## How the AI is used, and kept honest

The AI does two jobs: it proposes the customer profile and drafts the email. Searching, ranking, import and export are plain code [CLAUDE.md], so a ranking can be checked against its written rule [docs/RANKING.md].

- **Approved instructions.** The owner approved both instruction texts. A test pins each text's fingerprint (profile `e51de7b701`, email `bc1431f8bf`), so a changed word fails the tests [docs/WORDING.md].
- **No quote, no field.** Every filled field of a profile must quote words from the description, or it is emptied [docs/DECISIONS.md, PF-3].
- **Code checks every draft,** as far as code can tell: at most 120 words, a greeting, no link, no name, job title, place or number that neither the lead record nor the seller's description holds, no listed product claim the seller did not make, and for German the formal "Sie" [docs/WORDING.md]. A rejected draft is not shown; a template made by code takes its place [docs/DECISIONS.md, PF-4].
- **No AI on the public site.** The public host has no settings, so it calls no AI and no lead database [docs/LAUNCH-CHECKLIST.md].
- **The demo's AI drafts were written in advance** and are labelled: "Prepared in advance by AI for this invented lead, checked by code, and read by an AI reviewer before publishing. No AI was used just now. The checks can miss things: read it before you use it." [docs/WORDING.md] The AI reviewer is Claude in chat [docs/quality/demo-drafts-review-2026-12-05.md]. In a check of the live site, showing such a draft sent no request to the server's API [docs/DECISIONS.md, PF-19].

## The profile builder, measured

Five invented businesses, each with an answer key fixed before the first measured run; a business counts only if all six rules hold. **Target: 4 of 5.** Three more businesses were later held out and never used to tune the instructions [docs/quality/TEST-BUSINESSES.md]. The owner started every run.

| Run (December) | Model | Matched | What followed | Record |
| - | - | - | - | - |
| 3rd, first | gpt-oss-20b | no answer for any | A length limit on every request (the likeliest cause, not proven) | [docs/DECISIONS.md, PF-5a] |
| 3rd, about 23:50 | gpt-oss-20b | 0 of 5 | New instructions: the model had never seen our industry names | [docs/DECISIONS.md, PF-5c] |
| 4th | gpt-oss-20b | 1 of 5 | The bigger model, same text | [docs/DECISIONS.md, PF-5d] |
| 4th | gpt-oss-120b | 2 of 5 | Bigger model kept; three instruction rules changed | [docs/DECISIONS.md, PF-5d] |
| 4th, about 03:20 + 3 held out | gpt-oss-120b | 2 of 5, held out 2 of 3; 43 of 48 checks | Two fixes in our own code | [docs/rounds/PF-6b.md] |
| after the fixes | gpt-oss-120b | **3 of 5, held out 3 of 3; 46 of 48 checks** | **Target not reached.** The owner accepted it | [docs/rounds/PF-9.md] |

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

The owner started every run; the console output is not in the repository [docs/DECISIONS.md, PF-6c to PF-14]. The checks and instructions changed between runs, so the figures do not measure the same thing, and four drafts are too few to call anything a rate. The German still needs a human edit.

### The demo's prepared drafts

On 5 December one run asked for 48 drafts: English for all 40 demo leads, German for the 8 German-market leads [docs/DECISIONS.md, PF-17]. The checks of the time accepted 28 [docs/rounds/PF-18.md]. Then the reviewer read all 48, and the checks turned out **wrong in both directions**:

- **Too strict:** 17 drafts were rejected only for "designed for" or "built for", a false alarm where the description says whom the product is sold to [docs/rounds/PF-18.md]. 13 of those 17 are shown now [docs/rounds/PF-18-REPORT.md].
- **Too loose:** the read found drafts with no greeting and invented features that the checks had let through. It left out 9 of the 28 accepted drafts [docs/rounds/PF-18-REPORT.md].

With changed checks, 40 of the 48 pass [docs/rounds/PF-18-REPORT.md]. The demo shows 33, those that pass both the new checks and the read; 7 that pass the checks are left out by the read alone [docs/quality/demo-drafts-review-2026-12-05.md].

## Real companies for visitors, tested and dropped

The question: can a visitor get 5 to 10 real companies for free? The source tried was OpenStreetMap. The bar was fixed before the first query: in at least 3 of 4 German cities, each of transport and logistics, software and IT, and manufacturing needs at least 10 named companies, at least 40% of them with a website. **Result: 1 of 4 cities passed,** so the feature was dropped and nothing of it is on the site. 4 of the 8 requests, among them the first three, were refused because the public OpenStreetMap server was at capacity. What the query asks for did not change; after the third refusal it claimed less of the server's time and memory. What would change the answer is a company database that records industry and size, which costs money and is out of scope [docs/day0/OSM-DAY0.md; docs/DECISIONS.md, PF-32 and PF-33].

## Decisions that changed

| Date | First | Then, and why | Record |
| - | - | - | - |
| 3 Dec | Role and level never read from job titles | Read by a written rule where the record states neither, and marked "from job title" | [docs/DECISIONS.md, PF-2R] |
| 4 Dec | The smaller model | The bigger one: 2 of 5 against 1 of 5 with the same text | [docs/DECISIONS.md, PF-5d] |
| 4 Dec | At most 3 industries per profile | Up to 5, picked by the user, with or without the AI | [docs/DECISIONS.md, PF-6a] |
| 4 Dec | A demo of mostly German companies on plain pages | Five markets, in a layout like a familiar CRM | [docs/DECISIONS.md, PF-8] |
| 5 Dec | Only a template email on the public demo | Real AI drafts too, written once in advance: the template made no sense to a visitor | [docs/DECISIONS.md, PF-17] |
| 5 Dec | No more changes to the email instructions or checks before launch | Hours later the checks changed, after the 48 drafts were read. The instructions did not | [docs/DECISIONS.md, PF-14 and PF-18] |

## Honest mistakes

- **We trusted a promise.** Groq's documentation says its strict mode "Never errors or produces invalid JSON". An answer was still refused over an empty value, so everything is checked again in our own code [docs/DECISIONS.md, PF-5b].
- **We asked for the impossible.** The first instructions told the model to use only allowed values, and never showed it our industry names [docs/DECISIONS.md, PF-5c].
- **Not every miss was the model's.** Two profile misses came from our own code [docs/DECISIONS.md, PF-6b].
- **A perfect score was not one.** Two of four "accepted" drafts invented product claims [docs/rounds/PF-11.md].
- **A fix that would have fixed nothing.** The first wording of the "designed for" exception matched none of the demo descriptions. The builder saw it during the round and asked [docs/rounds/PF-18-REPORT.md].

## What is left

**Before the launch on 10 December** [docs/HANDOFF.md], open on the launch checklist: a new access code for owner mode [docs/LAUNCH-CHECKLIST.md].

**After it:**

- The profile builder is still short of its target.
- Known gaps in the email checks: a claim in words that are not on the list, English words that are not on the list in German drafts, an invented company or city in German that the code cannot recognise. Every draft has to be read before it is used [docs/DECISIONS.md, PF-4, PF-11 and PF-14].
- No live search or email lookup through the app is recorded, and CSV files have not been test-imported into HubSpot, Pipedrive or Apollo [docs/DECISIONS.md, "CSV columns"].
- The browser tests run in Chromium only; no test on Safari, Firefox or a screen reader is recorded.
- Not built: sending to HubSpot directly, Gmail drafts, a dashboard, a place for a user's own provider keys, Apollo, a lasting store for the daily caps [docs/HANDOFF.md].

How it could earn money: [a one-page business case](BUSINESS-CASE.md).

<img src="rounds/pf-9/results-390x844-light.png" width="300" alt="The Leads page on a phone: the profile folded to one line and each lead as a compact row">

*The same Leads page on a phone.*
