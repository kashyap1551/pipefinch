# Pipefinch: a case study (DRAFT for the owner)

Written from the repository's own records: docs/DECISIONS.md, the round files and reports in docs/rounds/, and docs/quality/TEST-BUSINESSES.md. The records cover 3 to 5 December 2026. They hold no user interviews, no market figures and no sales results, and none are claimed here.

A public demo runs at https://pipefinch.vercel.app, with invented people and companies only.

## The problem

*For the owner: the records say what Pipefinch does, not why this problem was chosen or who was asked. Add that in your own words.*

A B2B seller has to decide who to sell to. Pipefinch's way (CLAUDE.md): describe your business in two sentences, check the customer profile it proposes, get a ranked list where every reason points at a field of the lead record, pick people, and draft a first email. Emails are never sent automatically.

## The product today

![The Leads page on a computer: sidebar, the example profile, filters and the ranked table of invented leads](rounds/pf-9/results-1280x800-light.png)

*The Leads page, from the browser tests. Every person and company is invented.*

- **A sidebar** (a menu button on a phone): Find leads, Leads, Saved lists, Import CSV, Settings, and Privacy.
- **Find leads:** describe your business, choose an example or fill the form in yourself, change what is wrong, confirm. Nothing is searched before that.
- **Leads:** a table you can sort and filter, ordered by fit (high, medium, low). A press on a row opens a **details panel**: why this lead fits, in plain words, with the record field under each reason; a work email lookup (invented for demo leads); a first email in English or German (with AI off, a template made by code, or for an invented demo lead a draft the AI wrote in advance, labelled as such). Ticked rows can be downloaded as CSV with HubSpot or Pipedrive column names, or sent to your own webhook after you confirm.
- **Saved lists:** lists and drafts kept in your browser; open, rename, delete.
- **Settings:** the webhook address, the theme, and "Delete everything".
- **The demo covers five markets:** United States, United Kingdom, India, Sweden and Germany, with 8 invented leads each.

<img src="rounds/pf-9/results-390x844-light.png" width="300" alt="The Leads page on a phone: the profile folded to one line and each lead as a compact row">

*The same page on a phone.*

## How it was built

By a product manager who does not code, with Claude in two roles: a reviewer in chat that writes one instruction file per round, and a builder (Claude Code) that runs it and writes a report (docs/rounds/README.md). Tests come first, no test may reach the network, and calls to real services are made only with the owner's explicit go (CLAUDE.md).

## Day 0: where the leads come from

From a first test and the providers' own pages (docs/DECISIONS.md, "Data providers"):

- **Apollo was refused:** on the free plan its people search is paid-only, even with a work email (tested on Day 0, not re-checked).
- **People Data Labs (PDL) for search:** 100 records a month free, without contact data.
- **Hunter for work emails:** 50 credits a month free.
- **A lesson:** a person's country and their company's headquarters can differ. "Companies in Germany" filters on the company's headquarters.

## Why AI does only two jobs

The AI suggests the customer profile and drafts the email. Searching, ranking, import and export are plain code. The records state this rule; the two reasons below are read from the design, for the owner to confirm.

- **A ranking has to be checkable.** The rule is written down (docs/RANKING.md), gives the same list for the same input, and each reason names a field. "No evidence" never counts as met (one marked exception: a profile that accepts any industry).
- **What the AI says is checked by code.** Every filled field of a profile must quote words from the description, or it is emptied. A draft that states something the record does not hold is refused, as far as the checks can tell.

## The profile builder, measured

**The test** (docs/quality/TEST-BUSINESSES.md): five invented businesses, T1 to T5, each with an answer key fixed before the first measured run. A business matches only if all six rules hold: industries, company sizes, countries, buyer roles, levels, and quotes. **The target was 4 of 5.** Every run below was started by the owner.

| Run | Model | Result | What went wrong | What followed |
| - | - | - | - | - |
| First (3 Dec) | gpt-oss-20b | No answer for any of the five | Likeliest, not proven: no length limit was sent, and Groq's default of 1024 includes the model's reasoning (PF-5a) | A limit of 4096; a failed call now explains itself in one line |
| One call, T1 | gpt-oss-20b | Refused | The model answered `null` where our format allowed text or `null`; Groq's check read it as text only (PF-5b) | No `null` in any answer format; the word "none" instead |
| First full run (about 23:50) | gpt-oss-20b | **0 of 5** | Industries failed 5 of 5: the model never saw our 147 names. Sizes failed 5 of 5: "never guess" was read as "never infer". Buyers missing or incomplete (PF-5c) | New instructions, approved by the owner; the industry list goes into the request |
| 4 Dec | gpt-oss-20b | **1 of 5** | Two answers came back in the wrong shape (PF-5d) | Try the bigger model |
| Same text | gpt-oss-120b | **2 of 5** | All five in the right shape. No size where the description has no size words; no buyer where none is named; exclusions not written as names from our list (PF-5d) | Three rules changed, approved by the owner; the bigger model became the default |
| About 03:20, with three held-out businesses | gpt-oss-120b | **2 of 5**, held-out **2 of 3**; 43 of 48 field checks | Two of the misses came from our own code: it refused a quote made of two correct pieces, and it did not take "restaurants" from the quote although that is a name on our list (PF-6b) | Both fixed in code; the instructions and the request did not change |
| After the two fixes | gpt-oss-120b | **3 of 5**, held-out **3 of 3**; 46 of 48 field checks | Which checks failed is not recorded. **The 4-of-5 target was not reached** | The owner accepted the result and moved on |

**What backs the last row.** It is the owner's own run, as the owner pasted it to the reviewer (docs/rounds/PF-9.md): request hash for all eight businesses `4aee38700a` (T1 alone `6d156bc977`), model openai/gpt-oss-120b. Its console output was not saved in the repository, and no date for the run or its acceptance is recorded. The figures are the same as the estimate the PF-6b report made before the run; an earlier version of this document refused to count that estimate as a measurement.

The 43 of 48 is stated in the round file that added the field score (docs/rounds/PF-6b.md); the eval did not print it at the time of the run. The model's answers from the last two runs are not in the repository.

### The lesson about strict mode

Groq's documentation says its strict mode "Never errors or produces invalid JSON" (quoted in docs/DECISIONS.md with its address). In practice answers were refused for not matching the format: once over a `null`, and twice in one run of the smaller model over the shape of a whole field. So: keep the format plain, check everything again in our own code, and print enough about a failure to find its cause.

### Switching models

With the same instructions the smaller model scored 1 of 5 and the larger one 2 of 5, with all five answers in the right shape. The owner chose gpt-oss-120b.

### Guarding against tuning to the test

The instructions were rewritten after seeing how T1 to T5 failed, and use some of their words, so a good score there would flatter them (flagged in the PF-5c report). In response:

- Three **held-out businesses**, H1 to H3, with keys fixed before any run, never used to change the instructions, and reported separately.
- The T1 to T5 keys were not edited to fit results.
- No synonym list for the exclusions the model got wrong: that would have been tuning to one case.
- The two code fixes are general rules, not words from one description.

The limit of this: one of the two code fixes was prompted by a held-out business (H1's refused quote). H1 is therefore no longer a clean test of the code, and the held-out 3 of 3 should be read with that in mind. Three held-out businesses is also a very small sample.

## The email drafts, measured

The code checks every draft against the record and the seller's description. Five runs are recorded, four on 4 December and one on 5 December, all with gpt-oss-120b, each of four drafts about invented leads (a warehouse case and a bakery case, in English and German).

**First run (about 04:10; docs/rounds/PF-6c.md): 1 of 4 accepted.**

| Finding | What it was | What changed |
| - | - | - |
| Two drafts refused for the number "15" | A call length written with a special hyphen was not recognised. A test reproduces it; that it happened in the run is likely, not proven, because refused drafts were not printed | Every kind of dash and space counts there. The number rule itself was not loosened. The test run now prints every draft |
| One draft refused for the job title "Inhaber" | The record does not state it: the check was right | A new instruction (rule 13): use the job title exactly as given |
| The accepted German draft said "retrofitet" | An English word dressed as German | A new instruction (rule 14): natural business German |
| Found while looking | With unusual spaces or hyphens, an invented job title or company could get past the German checks | Fixed; this can only add refusals |

**Second run (19:4x Berlin time, after rules 13 and 14): 4 of 4 accepted.** Request hash `262b5e03ef`. It is the owner's run, as pasted to the reviewer (docs/rounds/PF-9.md); the console output was not saved in the repository.

"Accepted" means that our checks found nothing the record or the description does not back. The checks do not judge quality. The reviewer read the four drafts and found:

- Both English drafts read naturally, and the job titles are used exactly as given (rule 13).
- The German warehouse draft still says **"retrofitet"**, although rule 14 asks for a German word where a common one exists ("rüstet ... nach"). The new instruction did not cure this.
- Both bakery subjects are all lower case ("tablet-kassensystem für ihre bäckerei", "tablet till app for your bakery"). In German, a lower-case "ihre" reads as "her" or "their", not the formal "Ihre".
- The German bakery draft reads stiff ("im Lebensmittel- und Getränkesektor tätig", "als Geschäftsführer mit operativem Fokus").

**Third run (about 20:55 Berlin time, after rule 15): 4 of 4 accepted.** Request hash `d653919fb8`. It is the owner's run, as pasted to the reviewer (docs/rounds/PF-11.md); the console output was not saved in the repository.

The reviewer's reading:

- Rule 15 worked: all four subjects start with a capital letter. The German bakery subject reads "Tablet‑Kasse mit Bestands‑Tracking für Ihre Bäckerei".
- **Both bakery drafts claim things about the product that nobody said.** The seller's description says only "We sell a tablet till app with stock tracking to independent cafés, bakeries and small restaurants in Germany and Austria." The English draft added "real‑time stock visibility", "integrates sales and stock data in real time" and "without extra tools"; the German one "automatisches Bestands‑Tracking", "Echtzeit‑Übersicht" and "ohne zusätzliche Software". That breaks the instructions' rule 5, **and our checks accepted both drafts.**
- Still open, and not changed in code: the German warehouse draft uses the English "motion‑sensing" (rule 14), has no blank line after the greeting and writes "Ich" with a capital after the comma; the German bakery draft says "stehen Sie täglich vor der Herausforderung", a guess about the person.

**What followed (PF-11):** a check that refuses a draft using one of a list of common product claims, in English or German, unless the seller's own description uses that word (the list is in docs/WORDING.md, approved by the owner). It was written without the third run's full texts, and tested on invented drafts built around the quoted phrases.

**Fourth run (about 22:00 Berlin time, after the claims check): 3 of 4 accepted.** Request hash `d653919fb8`, as in the third run. It is the owner's run, as pasted to the reviewer (docs/rounds/PF-12.md); the console output was not saved in the repository. The four drafts as printed are in that file and in the tests, where our check judges each as the run did.

The reviewer's reading:

- **The check caught a real invented claim:** the German bakery draft says the till "überwacht den Warenbestand in Echtzeit". The seller's description says only "a tablet till app with stock tracking". That draft is not shown; the person gets the template.
- The English bakery draft no longer invents features: "built‑in stock tracking" stays close to "with stock tracking".
- **Still open, not fixed:** the German warehouse drafts of both the third and the fourth run have English words in German ("motion‑sensing"; in the fourth also "retrofitet"), against rule 14, and a capital after the comma of the greeting ("Ich", then "Als").

**What followed (PF-13):** more words on the list of claims (among them "specifically", "designed for", "faster", "speziell", "deutlich", "schnell"); a new check that refuses a German draft using one of a short list of English words; rule 14 of the instructions given two examples ("nachrüsten", not "retrofit"; "Bestandsverwaltung", not "Tracking"); and a new rule 16: describe what the offer does only as the seller's description does.

**Fifth run (5 December, about 00:10 Berlin time, with rules 14 and 16): 3 of 4 accepted.** Request hash `7b874ff92b`. It is the owner's run, as pasted to the reviewer (docs/rounds/PF-14.md); the console output was not saved in the repository. The four drafts as printed are in that file and in the tests, where our checks judge each as the run did. The German warehouse draft was refused: "It uses an English word where German has a common one: “motion-sensing”." The person gets the template.

The reviewer's reading:

- The two new rules worked on this run, with the exception under the English bakery draft below: no draft uses a word on the list of claims, and the German drafts use the words of rule 14's examples ("rüstet … nach", "Bestandsverwaltung").
- The German warehouse draft was rightly refused: it copied "motion‑sensing" from the seller's English description. It also writes "Supply‑Chain‑Unternehmen" (English, not on our list) and has no blank line after the greeting. Its "ich" after the greeting's comma is correct German.
- The German bakery draft was accepted. Still in it: "am POS" (an English abbreviation, not on our list) and "Als" with a capital after the greeting's comma.
- The English bakery draft says the app can help "manage inventory more efficiently": **a claim of how much it helps, of the kind rule 16 forbids.** No word on our list catches it, and the draft was accepted.
- The English warehouse draft opens with "I see you are Head of Operations …". It uses only the given facts and breaks no rule, but reads a little like invented familiarity.

The owner decided that the instructions and the checks do not change again before the launch on 10 December. These points are known limits.

So: on the checks, 1 of 4, then 4 of 4 twice, then 3 of 4 with the claims check added, then 3 of 4 with rules 14 and 16 and the PF-13 checks. The checks and instructions changed between runs, so the figures do not measure the same thing. The third reading shows what "accepted" was worth: two of its four accepted drafts invented product claims. The fifth shows it again on a smaller scale. The German still needs a human edit, and four drafts in one run is too few to call anything a rate.

**What can still get through the checks:** a claim in words that are not on the list ("more efficiently", in the fifth run), or in a German compound without a hyphen ("Echtzeitdaten"); in German an English word that is not on our list ("Supply‑Chain", "POS"), an invented company without a legal form, a city that is not on our list, a person named outside the greeting, or a number written as a word; in English a single invented word at the start of a sentence. Every draft has to be read before it is used.

### The demo's prepared drafts

**One run for all 40 demo leads (5 December, about 03:20 to 03:45 Berlin time):** 40 English and 8 German drafts (docs/quality/demo-drafts-run-2026-12-05.txt). Of 48 drafts our checks first accepted 28. 17 of the 20 rejections were only for "designed for" or "built for", a false alarm where the seller's description says whom the offer is sold to; the reviewer's read also found drafts with no greeting and invented features that the checks had let through. The checks were changed (so the decision above about the checks no longer holds; the instructions did not change), and the demo shows the 33 drafts that pass both the new checks and the read (docs/quality/demo-drafts-review-2026-12-05.md).

## Decisions that changed

| First | Then | Why (docs/DECISIONS.md) |
| - | - | - |
| Role and level are never read from job titles | Read by a written rule where the record states neither, and marked "from job title" | PF-2R |
| Up to 3 industries, chosen with the AI's help | Up to 5, picked by the user, with or without the AI | The owner, PF-6a |
| The smaller model, gpt-oss-20b | The bigger one, gpt-oss-120b | Measured, PF-5d |
| A demo of mostly German companies, on plain pages | Five markets, in a layout like a familiar CRM | The owner, PF-8 |

The PF-8 report then named what was still awkward: on a phone the leads table started about a screen down and its rows were tall, and a saved list's automatic name was very long. The next round (PF-9) folded the notes above the table, made phone rows compact, shortened the names, and replaced the demo leads' LinkedIn links, which pointed to an invented address that does not load, with a line that says so.

## What is not done yet

- The profile builder has not reached its 4-of-5 target in any measured run.
- No live search or email lookup through the app is recorded. Some provider behaviour that the documents leave open is waiting for the first approved one (docs/DECISIONS.md, "Unclear in the docs").
- CSV files have not been test-imported into HubSpot, Pipedrive or Apollo. HubSpot's own industry column is almost always empty, because its list of values could not be verified.
- "Send to my CRM" has been tried against a stand-in in the browser tests. No try against a real n8n or CRM is recorded.
- Subjects: since PF-10 an instruction (rule 15) asks for capitals and a check refuses a subject without any capital letter; in the run after it all four subjects had them. A check for the formal Ihre/Ihnen in the text was left out, because a lower-case "ihre" can be right.
- Invented claims: the check knows only the words on its list. In the fourth run it refused a draft for "Echtzeit"; in the fifth it let "manage inventory more efficiently" through.
- German drafts: the check for English words knows only a short list ("Supply‑Chain" and "POS" in the fifth run are not on it), and a capital after the greeting's comma is not fixed.
- The public demo (pipefinch.vercel.app) has no settings and invented data. The owner looked at it on a real phone on 5 December. Still open on its checklist (docs/LAUNCH-CHECKLIST.md): a new access code for owner mode, and the try of "Send to my CRM" with n8n. The Pipedrive download has not been tried on the live address.
- The browser tests run in Chromium only. No test on Safari, Firefox or a screen reader is recorded, and the look on a real phone did not cover every function.
- Not built: sending to HubSpot directly, Gmail drafts, a dashboard, a place to enter a user's own provider keys, Apollo, a lasting store for the daily caps.
