# PF-65 report — a README that reads like a person wrote it

Branch `pf-65-readme`, built on `pf-64-live-smoke`. Pushed, not merged. No AI call, no paid call, no package installed, no `.env*` file read. **No network use at all:** the picture is one the browser test took earlier today from the local build with invented data.

## Decide before merging

1. **This branch holds PF-61 to PF-64.** Merging it brings all of them.
2. **The README links the public case study, and the case study still has two false sentences.** It says "the browser tests run in Chromium only", in "What is left" and in point 5 of "What I would do next". That is not true since PF-56. I did not change it: the corrected story waits in `private/CASE-STUDY-DRAFT.md` for your approval. The words that should replace the two sentences are in the DRAFT list below. If you would rather not link a case study with a known false line until it is fixed, say so and I remove the link from the one line of links.
3. **The new sentences are DRAFT** (below, word for word, and in docs/WORDING.md). Read them once.
4. **The 3 MB GIF in `docs/n8n/` is not used** and still not committed.

## Length

| | Lines |
| - | - |
| The README before (end of PF-64) | 97 |
| The README now | 47 |
| `docs/DETAILS.md`, the long README | 89 |

A test holds the README to 120 lines or fewer.

## What moved to `docs/`, and where

Everything that was cut is in **docs/DETAILS.md**, as it was on 2026-12-09, with its links made relative to `docs/`:

- what works in the demo and what needs an access code
- how it works, in six steps
- the tech stack
- how quality is kept (tests, the email checks, privacy, cost caps)
- every honest limit, with nothing removed that is still true
- the eleven pictures (ten there; the eleventh is the README's)
- the ECC credit
- at its top: the time to first value, now with the live numbers from PF-64, and the "Built with Claude Code" paragraph

The README keeps the facts that matter to a visitor and links the rest: DETAILS, DECISIONS, the rounds, the privacy page.

## The style, point by point

1. Name and one plain sentence: yes.
2. One line of links: Live site · Demo, no sign-up · Case study. The demo link is https://pipefinch.vercel.app/start?example=US, which "Try the demo" opens (checked against the live home page and the live smoke run).
3. One picture: the lead's panel, a still, 141 KB, with alt text.
4. How it works: four bullets, from the user's side, and one paragraph on the access code.
5. What I'm proud of: three bullets, each with its reason.
6. Built with: one line.
7. Run it locally: four commands in one code block, and where to put your own key (copy `.env.example` to `.env.local`). No key anywhere.
8. Status and limits: three bullets.
9. The last line, as you gave it.
Tone: first person, plain; no badge, no emoji, no table of contents, no list of files.

**Every sentence was checked** against the code, the live site and docs/DECISIONS.md: 5 records a search and the free plans (lib/limits/monthly.ts; "about 18 searches" is the figure of PF-41 in the case study); the profile builder's 3 of 5 and the drafts' 4 of 5 (the old README and docs/DECISIONS.md); a profile field that does not quote my words is left empty; a failing draft is replaced by a template; the test guard against the network; OpenRouter as an option (docs/DECISIONS.md, 2026-12-07); Vercel (the live site's address); the n8n try (PF-63). The numbers carry their date: 9 December 2026.

## Checks

- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 99 test files, 2,423 passed; build OK.
- Tests changed because the README changed, not to let code pass (recorded in docs/DECISIONS.md): README shows exactly one picture, is 120 lines or fewer, links docs/DETAILS.md and ends with the line about who built it (tests/readmeLinks.test.ts); the ten other pictures and the cut sections are held in docs/DETAILS.md; the n8n sentence the n8n test looks for is the one in "Status and limits"; the picture list in tests/repoRules.test.ts.
- Still checked: every relative link and picture in the README exists, has alt text and is under 300 KB (a still); the planned-prices and business-case line (tests/businessCase.test.ts).
- **Break checks,** each seen red and restored: a link pointed at a missing file ("docs/BUSINESS-CASE-GONE.md: expected false to be true"); 80 filler lines added (the length test and the last-line test both fail).
- GitHub: left to the reviewer.

## New DRAFT words, word for word

In README.md (each is a DRAFT row in docs/WORDING.md):

- The first sentence: Pipefinch is a workspace for B2B sales. You say what you sell and to whom, and it shows which leads to approach first and why, with a reason for each one that you can check against the lead's record.
- The links: Live site · Demo, no sign-up · Case study
- The words for the picture: A lead's panel on the Leads page, with the person, the company and "Why this fit": each reason names the record field it rests on. The people are invented.
- How it works:
  - You describe your business in two sentences. An AI proposes a customer profile, you correct it and confirm it. Nothing is searched before that.
  - A rule written in code ranks the leads. Each reason names the field of the lead record it rests on, so you can check it.
  - You pick leads, look up a work email, and get a first email drafted in English or German.
  - You export a CSV with HubSpot or Pipedrive column names, or send the leads to your own webhook. Pipefinch never sends an email itself.
  - The demo needs no sign-up and ranks invented people and companies. Real search, email lookup and AI drafts need an access code, which I give to people I choose.
- What I'm proud of:
  - The AI has to show its proof. A field of the customer profile that does not quote my own words is left empty, every ranking reason names a field of the record, and code checks every email draft and replaces one that fails with a template.
  - A real or paid call only on an explicit go. No test can reach the network (a guard fails any that tries), a real search returns at most 5 records, and every service runs on a free plan with no card.
  - Cut on purpose. The AI does two jobs, the profile and the draft. Search, ranking, import and export are plain code, and Pipefinch never sends an email: you copy it and send it yourself.
- Built with: Next.js 16 (App Router), TypeScript and Tailwind 4. People Data Labs for leads, Hunter for work emails, Groq for the AI, with Claude Haiku through OpenRouter as an option for email drafts. Hosted on Vercel. Vitest and Playwright for the tests.
- Keys: To switch on the live features, copy `.env.example` to `.env.local` and put your own keys there. That file is never committed, and no key is in this repository.
- Status and limits:
  - A demo, not a product for sale. See the planned prices and a one-page business case. The free plans allow about 18 real searches a month for everyone together.
  - The AI is good, not perfect. The profile builder matched my answer key on 3 of 5 test businesses (the target was 4 of 5). In the last live check my checks accepted 4 of 5 email drafts. Read a draft before you use it.
  - Not tried yet: importing the CSV files into HubSpot, Pipedrive or Apollo, a real iPhone, and a screen reader. "Send to my CRM" was tried once, with n8n and Google Sheets (how). On 9 December 2026, 2,423 unit tests and 351 browser tests passed.
- More: the details · every decision, with its source · the rounds it was built in · privacy
- The last line: Built by Chinmay Kashyap as a product portfolio project, with Claude Code as the builder.

In docs/DETAILS.md, new: "On the live site, `npm run smoke:live` measured 0.9 s on a computer and 1.0 s on a phone the same day (median of three runs, from one computer)."

**For the case study, if you approve** (the two sentences that are false today; the private draft already has them): "The full browser tests run in Chromium only. A shorter set runs on Safari's engine and on Firefox, and the app is tested by keyboard and for the structure a screen reader is given. Nothing has been tried on a real iPhone or listened to with a screen reader."

## The 4D lines

- **Measured:** README 97 lines to 47; pictures 11 to 1 (ten kept in docs/DETAILS.md); false or stale sentences left in the README: 0 (the two in the case study are named above).
- **Cut and why:** the time to first value, the "Built with Claude Code" paragraph, the pictures gallery, the access-code detail, the cost caps and the email checks are out of the README, because the owner asked for "not too in-depth". Nothing is lost: all of it is in docs/DETAILS.md.
- **Left for Deploy:** your reading of the new sentences; your decision on the case study (approve the private draft, or drop its link from the README).

## Closing

- **Out of scope:** product changes, the case study's text, a new picture from the live site (the local one is the same screen, and the live site is behind until the branches are merged).
- **A failure that would surprise a junior engineer:** shortening a README broke tests in three files that did not look related, because each had quietly learned something about it (a picture count, a sentence, a line with two links). A README that tests lean on is a small piece of the product.
- **Did we solve the right problem?** The README is now short and true, and a person can read it in a minute. It says less about how carefully the product was checked; that is a choice, and the details are one click away.
