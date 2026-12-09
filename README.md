# Pipefinch

Pipefinch helps a B2B seller decide whom to approach this week: it ranks leads by a rule written in code and gives a reason for each one that can be checked against the lead's record.

**Live site:** [pipefinch.vercel.app](https://pipefinch.vercel.app) (invented people and companies only)

**The demo, with no code and nothing to sign up for:** [Try the demo](https://pipefinch.vercel.app/start?example=US), then press "Confirm".

![A lead's panel on the Leads page: the person, the company and "Why this fit", each reason with the record field it rests on. Invented lead.](docs/img/lead-panel.jpg)

**Time to first value:** two clicks, "Try the demo" and "Confirm", take you from the home page to the first ranked lead, in about 1.4 seconds on a computer and on a phone-sized screen. A browser test measured it on 9 December 2026 on the local build, not on the live site, and it is the app's own time, not the time a person takes to read.

You describe your business in two sentences, an AI proposes a customer profile, and you confirm it. Pipefinch then finds leads, ranks them by a rule written in code, and shows a reason for each one that you can check against the lead's record. You pick the leads you like, find a work email, and get a first email drafted in English or German. You export a CSV for HubSpot or Pipedrive. Pipefinch never sends an email for you.

**Built with Claude Code.** Claude Code was the builder and the owner, a product management student, was the product manager. The instruction and the report of every round are in [docs/rounds/](docs/rounds/), and every decision, with its source, is in [docs/DECISIONS.md](docs/DECISIONS.md).

## What works in the demo, and what needs an access code

**In the demo, with nothing to sign up for:**

- Five example businesses in five markets, each with 8 invented leads, ranked with a reason for every lead.
- Your own profile, filled in by hand, ranked against the invented leads.
- A first email for an invented lead: one the AI wrote in advance and labelled as such, or a template made by code.
- Your own CSV file, read in your browser and ranked.
- Saved lists, an outreach board, a CSV export in HubSpot or Pipedrive columns, and "Send to my CRM" to a webhook address you give.
- Tried with n8n and Google Sheets: see [docs/CRM-WEBHOOK.md](docs/CRM-WEBHOOK.md).

**With an access code** (the owner gives it to people he chooses; see the privacy page for the contact):

- "Suggest my customer profile" from your own description (AI: Groq).
- A real search of at most 5 people (People Data Labs).
- "Find email" for one picked person (Hunter).
- A first email drafted by an AI model (Groq, or Claude Haiku through OpenRouter if the owner has set it), with the template as a fallback.

Without the code, or when a service is switched off, the site is the demo.

## How it works

1. **Profile.** You describe what you sell and to whom. The AI proposes a profile, and every field must quote words from your description or it is left empty. You change what is wrong and confirm. Nothing is searched before that.
2. **Search.** The confirmed profile becomes the filters of one search.
3. **Ranking with reasons.** A rule written in code ranks the leads. Each reason names the field of the lead record it rests on, so you can check it. The AI plays no part in ranking.
4. **Email draft.** The AI writes a first email in five parts (greeting, reason, offer, ask, closing). Code checks it and builds it, one part on each line. A draft that fails the checks is not shown; a template takes its place.
5. **Outreach board.** The leads of your saved lists, each with a status, a next-step date and a note, kept in your browser.
6. **CSV and CRM export.** A CSV with HubSpot or Pipedrive column names, or the leads posted from your browser to your own webhook.

## Tech stack

Next.js 16 (App Router), TypeScript in strict mode, Tailwind 4, zod, the AI SDK with Groq and OpenRouter, People Data Labs and Hunter for leads and emails, Vitest, and Playwright with axe for the browser tests.

## How quality is kept

- **Tests, from the runs of 9 December 2026.** 2,419 unit tests in 99 files and 351 browser tests passed; 22 browser tests are skipped by design (each belongs to one screen size, or takes pictures). The browser tests include an accessibility scan of the pages, the app used by keyboard alone, the structure a screen reader is given, and a sweep that presses every control on every page, on a computer and on a phone, and fails on a click that shows nothing or on a control smaller than 40 by 40 pixels. No test may reach the network: a guard fails any test that calls out without a mock. Logic is tested first.
- **The email checks.** Code refuses a draft that has no greeting, no closing phrase, more than 120 words, a link, a name, job title, place or number that neither the lead's record nor your description holds, a product claim you did not make, a filler opening ("I am reaching out"), a sentence that tells the person whom you sell to, or English words in a German draft. The checks cannot judge whether an email is good, so every draft says to read it before you use it.
- **Privacy.** No cookies, no analytics. Your descriptions, profiles, leads and drafts are not stored on the server; saved lists live in your browser. Keys stay in the server's settings and never reach the browser. The privacy page says what is sent where, and a test holds the page to its approved wording. There is no real personal data in this repository: every person and company in the tests and the demo is invented.
- **Cost caps.** Every service runs on a free plan with no payment card, and each stops at its own limit. On top of that: a search returns at most 5 records and one that asks for more is refused, a search is refused when People Data Labs is known to have fewer than 10 credits left, an email lookup when Hunter has fewer than 2, daily caps count the calls, and a run that asks an AI model for many drafts keeps a cap of 50 cents.
- **Every decision, with its source,** is written down in [docs/DECISIONS.md](docs/DECISIONS.md).

## The honest limits

- **The free allowances are small, and shared.** People Data Labs gives 100 records a month, so with searches of 5 records that is about 20 searches a month for everyone together. Hunter gives 50 credits a month. When an allowance is used up, the button says so and nothing is sent.
- **The countries of a search are one filter, and the database decides the mix.** A profile with three countries asks People Data Labs once, for companies headquartered in any of them, and with only 5 records the answer can come from one country: the first real check asked for three and all 10 leads were from the United States. Pipefinch does not spread them.
- **The daily caps are counted in each server's memory,** so a restart or a second server starts again from zero. They are a fairness limit; the money limit is the free plans themselves.
- **AI drafts are good, not perfect.** In the last live check our checks accepted 4 of 5 drafts, and the reviewer would have sent 4 of 5 as written. One draft was refused over a wrong fact in its list, and some carry a padding sentence. The template is the fallback, and it is what you get when nothing is set.
- **The profile builder** matches the answer key on 3 of 5 test businesses (the target was 4 of 5) and on 3 of 3 held-out ones.
- **The CSV files** have not been test-imported into HubSpot, Pipedrive or Apollo.
- **The full browser tests run in Chromium only.** A shorter set runs on Safari's engine and on Firefox. Nothing has been tried on a real iPhone, and nobody has listened to the pages with a screen reader such as VoiceOver; the tests check the keyboard and the structure a screen reader is given, which is not the same.

## Run it locally

```bash
git clone https://github.com/kashyap1551/pipefinch.git
cd pipefinch
npm install
npm run dev   # http://localhost:3000, a demo until you add settings
```

Variable names for the live features are in `.env.example`.

## Pictures

Taken by a browser test from the local build on 9 December 2026, with invented data. A press on "Draft first email" shows the draft in place, and the picture is taken then.

| The first page | Find leads | Leads | A draft, shown in place |
| - | - | - | - |
| ![The first page: the promise, a way into the demo and a picture of the Leads page with invented leads](docs/img/first-page.jpg) | ![Find leads: pick an example or describe your business, then confirm the profile](docs/img/start.png) | ![The Leads page: the example profile, filters and a table of invented leads ranked by fit](docs/img/leads.png) | ![A lead's panel after one press on Draft first email: a template made by code, the record fields it used, and Copy](docs/img/lead-draft.jpg) |

| Leads, dark | First page, phone | Leads, phone | Leads, phone, dark | A draft, phone | A draft, phone, dark |
| - | - | - | - | - | - |
| ![The Leads page in the dark theme](docs/img/leads-dark.png) | ![The first page on a phone](docs/img/first-page-phone.png) | ![The Leads page on a phone: each lead as a compact row](docs/img/leads-phone.png) | ![The Leads page on a phone, dark theme](docs/img/leads-phone-dark.png) | ![A draft on a phone, shown in place under its heading](docs/img/lead-draft-phone.png) | ![A draft on a phone, dark theme](docs/img/lead-draft-phone-dark.png) |

## Credits

The checks for dead clicks, silent failures and polish (docs/qa-kit/) are adapted from [ECC](https://github.com/affaan-m/ECC), MIT licence, © 2026 Affaan Mustafa. ECC itself is not installed.

## More

[The case study](docs/CASE-STUDY.md), what was built, what failed and what is left · [Privacy](https://pipefinch.vercel.app/privacy) · [Planned prices](https://pipefinch.vercel.app/plans) (nothing is for sale) and [a one-page business case](docs/BUSINESS-CASE.md) · [Decisions, with sources](docs/DECISIONS.md) · [Send to your own webhook](docs/CRM-WEBHOOK.md) · A personal portfolio project.
