# Pipefinch

Pipefinch is a workspace for B2B sales. You say what you sell and to whom, and it shows which leads to approach first and why, with a reason for each one that you can check against the lead's record.

[Live site](https://pipefinch.vercel.app) · [Demo, no sign-up](https://pipefinch.vercel.app/start?example=US) · [Case study](docs/CASE-STUDY.md)

![A lead's panel on the Leads page, with the person, the company and "Why this fit": each reason names the record field it rests on. The people are invented.](docs/img/lead-panel.jpg)

## How it works

- You describe your business in two sentences. An AI proposes a customer profile, you correct it and confirm it. Nothing is searched before that.
- A rule written in code ranks the leads. Each reason names the field of the lead record it rests on, so you can check it.
- You pick leads, look up a work email, and get a first email drafted in English or German.
- You export a CSV with HubSpot or Pipedrive column names, or send the leads to your own webhook. Pipefinch never sends an email itself.

The demo needs no sign-up and ranks invented people and companies. Real search, email lookup and AI drafts need an access code, which I give to people I choose.

## What I'm proud of

- **The AI has to show its proof.** A field of the customer profile that does not quote my own words is left empty, every ranking reason names a field of the record, and code checks every email draft and replaces one that fails with a template.
- **A real or paid call only on an explicit go.** No test can reach the network (a guard fails any that tries), a real search returns at most 5 records, and every service runs on a free plan with no card.
- **Cut on purpose.** The AI does two jobs, the profile and the draft. Search, ranking, import and export are plain code, and Pipefinch never sends an email: you copy it and send it yourself.

## Built with

Next.js 16 (App Router), TypeScript and Tailwind 4. People Data Labs for leads, Hunter for work emails, Groq for the AI, with Claude Haiku through OpenRouter as an option for email drafts. Hosted on Vercel. Vitest and Playwright for the tests.

## Run it locally

```bash
git clone https://github.com/kashyap1551/pipefinch.git
cd pipefinch
npm install
npm run dev   # http://localhost:3000, a demo until you add keys
```

To switch on the live features, copy `.env.example` to `.env.local` and put your own keys there. That file is never committed, and no key is in this repository.

## Status and limits

- **A demo, not a product for sale.** See the [planned prices](https://pipefinch.vercel.app/plans) and [a one-page business case](docs/BUSINESS-CASE.md). The free plans allow about 18 real searches a month for everyone together.
- **The AI is good, not perfect.** The profile builder matched my answer key on 3 of 5 test businesses (the target was 4 of 5). In the last live check my checks accepted 4 of 5 email drafts. Read a draft before you use it.
- **Not tried yet:** importing the CSV files into HubSpot, Pipedrive or Apollo, a real iPhone, and a screen reader. "Send to my CRM" was tried once, with n8n and Google Sheets ([how](docs/CRM-WEBHOOK.md)). On 9 December 2026, 2,423 unit tests and 351 browser tests passed.

More: [the details](docs/DETAILS.md) · [every decision, with its source](docs/DECISIONS.md) · [the rounds it was built in](docs/rounds/) · [privacy](https://pipefinch.vercel.app/privacy)

Built by Chinmay Kashyap as a product portfolio project, with Claude Code as the builder.
