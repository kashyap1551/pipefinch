# Pipefinch

An AI lead workspace for B2B sales: describe your business, confirm a customer profile, get ranked leads with reasons you can check, and draft a first email.

**Live demo: https://pipefinch.vercel.app**
Invented people and companies only. The demo calls no AI and no lead database.

![The first page: the promise, a way into the demo, a small table of invented leads and three steps](docs/img/first-page.png)

![The Leads page: the customer profile, filters and a table of invented leads ranked by fit](docs/img/leads.png)

![A lead's panel: the person, the company and "Why this fit", each reason with the record field it rests on](docs/img/lead-panel.png)

## How it works

1. **Describe** what you sell, and to whom.
2. **AI suggests** a customer profile.
3. **You confirm** it, after changing what is wrong. Nothing is searched before that.
4. **Leads come ranked** by a rule written in code, and each reason names a field of the lead record.
5. **A first email** is drafted in English or German and checked by code. Pipefinch never sends emails.

## What is real and what is demo

- **The public site is a demo.** It has no settings at all: you pick an example profile or fill one in yourself, and the leads are invented. An email draft there is either one the AI wrote in advance for that invented lead, labelled as such, or a template made by code.
- **Live search (People Data Labs), email lookup (Hunter) and AI (Groq, `openai/gpt-oss-120b`)** run only on the owner's computer, with the owner's access code. No live search or email lookup through the app is on record yet.

## Measured

- **Profile builder** (the owner's run on invented businesses): 3 of 5 test businesses and 3 of 3 held out, 46 of 48 field checks. The target of 4 of 5 was not reached.
- **Email drafts** (the owner's run on invented leads), [with rules 14 and 16 (2026-12-05)](docs/CASE-STUDY.md#the-email-drafts-measured): 3 of 4 accepted; the rejected German draft had copied an English word from the seller's description. The checks do not judge quality.
- How this was measured, and what failed on the way: [the case study](docs/CASE-STUDY.md).

## The business side

How it could earn money: [planned prices](https://pipefinch.vercel.app/plans) (nothing is for sale) and [a one-page business case](docs/BUSINESS-CASE.md).

## Tech stack

Next.js 16, TypeScript, Tailwind 4, zod, the AI SDK with Groq, Vitest, Playwright with axe.

## Run it locally

```bash
git clone https://github.com/kashyap1551/pipefinch.git
cd pipefinch
npm install
npm run dev   # http://localhost:3000, a demo until you add settings
```

Variable names for the live features are in `.env.example`.

## More

[Privacy](https://pipefinch.vercel.app/privacy) · [Decisions, with sources](docs/DECISIONS.md) · [Send to your own webhook](docs/CRM-WEBHOOK.md) · A personal portfolio project.
