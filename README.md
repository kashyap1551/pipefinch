# Pipefinch

Say what you sell, and Pipefinch shows which companies to approach first and why, with proof you can check.

![Pipefinch: the new version on a laptop and a phone (real screens, invented data)](docs/pictures/showcase/mockup.jpg)

[Live site](https://pipefinch.vercel.app) · [Demo, no sign-up](https://pipefinch.vercel.app/start?example=US) · [Case study](docs/CASE-STUDY.md)

![The Leads page: eight invented leads ranked Strong, Medium or Low against a confirmed customer profile.](docs/pictures/showcase/desktop-hero.png)

## What is new in this version

- **Company research.** Open a lead and press "Research this company". Pipefinch reads up to five public pages of that company's own website and lists reasons to call now, each with the company's exact words. It skips a site that asks programs not to read it.
- **A fit score from 1 to 10 that you can add up yourself.** Code counts it, not AI, and shows every point.
- **A call prep brief:** what they do, what may be hurting them (marked as guesses), five questions and two ways to open.
- **Stricter proof.** A number or a name in a statement of the brief must stand in the quoted words. A short menu label does not count as a quote, and a quote that is not in English says which language it is in.

![One lead's research: the fit score point by point, three reasons to call with the company's words, and the start of the call brief. The company and its pages are invented.](docs/pictures/showcase/desktop-new.png)

In the demo this is a saved example for invented companies, written by hand, and nothing is sent. Researching a real company needs an access code.

## How it works

- You describe your business in two sentences. An AI proposes a customer profile, you correct it and confirm it. Nothing is searched before that.
- A rule written in code ranks the leads. Each reason names the field of the lead record it rests on, so you can check it.
- You pick leads, research their companies, look up a work email, and get a first email drafted in English or German.
- You export a CSV (a spreadsheet file) with the column names of HubSpot or Pipedrive, two tools sales teams keep contacts in, or send the leads to your own webhook (an address where another tool waits for them). Pipefinch never sends an email itself.

The demo needs no sign-up and ranks invented people and companies. Real search, email lookup, company research and AI drafts need an access code, which I give to people I choose.

## What I'm proud of

- **The AI has to show its proof.** A field of the customer profile that does not quote my own words is left empty, a reason to call is shown only with words that are on the company's page, and code checks every email draft and replaces one that fails with a template.
- **A real or paid call only on an explicit go.** No test can reach the network (a guard fails any that tries), and a real search returns at most 5 records. The lead search, the email lookup and Groq run on free plans with no card; Claude costs money per use.
- **AI reads and writes; code decides.** The AI proposes the profile, reads company websites and writes drafts. Ranking, the fit score, the checks, import and export are plain code.

## Built with

Next.js 16, TypeScript and Tailwind 4. People Data Labs for leads and Hunter for work emails. Groq for the AI that proposes the profile; Claude Sonnet for company research; Claude Haiku as an option for email drafts, the two Claude models reached through OpenRouter or Anthropic. Hosted on Vercel. Tested with Vitest, and with Playwright, which clicks through the app in a real browser.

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
- **A quote is not full proof.** The code checks that the words are on the page and that names and numbers match. It cannot check that they mean what the sentence says, and some sentences in my test runs said more than their quote.
- **Research has had little real use.** It was tried on five companies, from my own computer and not yet on the live site: two refused automated readers, so three gave briefs. The newest checks have not had a paid run yet.
- **The AI is good, not perfect.** On 13 December 2026 the profile builder matched my answer key on 4 of 5 test businesses (the target) and 2 of 3 it had not seen, and the checks accepted 4 of 5 email drafts. Read a draft before you use it.
- **Not tried yet:** importing the CSV files into HubSpot, Pipedrive or Apollo, a real iPhone, and a screen reader. "Send to my CRM" (the sales team's contact tool) was tried once, with n8n and Google Sheets ([how](docs/CRM-WEBHOOK.md)). On 14 December 2026, 2,723 small code tests and 363 browser tests passed.

More: [the details](docs/DETAILS.md) · [every decision, with its source](docs/DECISIONS.md) · [the rounds it was built in](docs/rounds/) · [privacy](https://pipefinch.vercel.app/privacy)

Built by Chinmay Kashyap as a product portfolio project, with Claude Code as the builder.
