# Pipefinch

Say what you sell, and Pipefinch shows which companies to approach first and why, with proof you can check.

![Pipefinch's first page: two ways in, Try the demo (invented leads, no code) and Find leads (a real search, which needs the access code).](docs/pictures/current/landing-desktop.jpg)

[Live site](https://pipefinch.vercel.app) · [Demo, no sign-up](https://pipefinch.vercel.app/start?example=US) · [Case study](docs/CASE-STUDY.md)

Still being built: this is an early version, and more features are on the way.

![The Leads page: eight invented leads ranked Strong, Medium or Low against a confirmed customer profile.](docs/pictures/current/leads-desktop.jpg)

## What is new in this version

- **Company research.** Open a lead and press "Research this company". Pipefinch reads up to five public pages of that company's own website and lists reasons to call now, each with the company's exact words. It skips a site that asks programs not to read it.
- **A fit score from 1 to 10 that you can add up yourself.** Code counts it, not AI, and shows every point.
- **A call prep brief:** what they do, what may be hurting them (marked as guesses), five questions and two ways to open.
- **A first email that starts from what was found (17 December 2026).** When research has found a reason to call, the email opens with the company's own words, greets an English reader by first name, and asks for one thing. The facts under a draft and in a lead's panel have plain names ("Job title", "Company"), not field codes. The AI's new instructions have not yet been tried on a real model (see the limits below).
- **Stricter proof.** A number or a name in a statement of the brief must stand in the quoted words. A short menu label does not count as a quote, and a quote that is not in English says which language it is in.

![A first email for an invented lead, made by code with no AI: it greets by first name and starts from the company's own words found on its website. The facts it used are listed under it in plain words.](docs/pictures/current/draft-desktop.jpg)

In the demo this is a saved example for invented companies, written by hand, and nothing is sent. Researching a real company needs an access code. The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com.

## Demo or real run

| | The demo (no code) | A real run (needs the access code) |
| - | - | - |
| Leads | 8 invented people for each of five example businesses | A real search, at most 5 people at a time |
| Customer profile | An example, or filled in by hand | Proposed by an AI from your two sentences |
| Work email | An invented result made in your browser | Looked up for one picked person |
| First email | One written in advance, or a template made by code | Drafted by an AI, checked by code, template if it fails |
| Company research | A saved example for an invented company | Reads up to 5 public pages of the real company's site |

The first page has two ways in: "Try the demo" and "Find leads". The demo sends nothing and needs no sign-up. The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com.

## How it works

A lead's way through the app. Yellow boxes are the only places an AI works, green boxes are code that checks it, and the other boxes are plain code or you.

```mermaid
flowchart TD
    A(["You describe your business in two sentences"]) --> B["AI: proposes a customer profile (Groq)"]
    B --> C["Code check: a field that does not quote your words stays empty"]
    C --> D(["You correct and confirm it. Nothing is searched before that"])
    D --> E["Code: ranks the leads. Each reason names a field of the lead record"]
    E --> F(["You pick a lead"])

    F --> G["Code: reads up to 5 public pages of the company's website"]
    G --> H["AI: finds reasons to call now (Claude Sonnet)"]
    H --> I["Code check: each quote stands word for word on the page it names"]
    I --> J["AI: writes a call brief (Claude Sonnet)"]
    J --> K["Code check: quotes, names and numbers match. What fails is not shown"]
    I --> L["Code: fit score 1 to 10 from the profile matches and the checked reasons"]

    F --> M["AI: drafts a first email (Groq, or Claude Haiku)"]
    M --> N["Code check: length, names and numbers against the record and your words"]
    N -->|passes| O(["You read, copy and send it yourself"])
    N -->|fails| P["Code: a template instead"]
    P --> O

    classDef ai fill:#fde68a,stroke:#92400e,color:#1f2937
    classDef check fill:#bbf7d0,stroke:#166534,color:#14532d
    class B,H,J,M ai
    class C,I,K,N check
```

You can also look up a work email, and export a CSV (a spreadsheet file) with the column names of HubSpot or Pipedrive, two tools sales teams keep contacts in, or send the leads to your own webhook (an address where another tool waits for them). Pipefinch never sends an email itself.

The demo needs no sign-up and ranks invented people and companies. Real search, email lookup, company research and AI drafts need an access code, which I give to people I choose. The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com.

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
- **Research has had little real use.** It was tried on eleven companies from my own computer, not yet on the live site: two refused automated readers and nine were read. In the latest paid run (15 December 2026), all six companies gave three or more reasons to call that passed the quote check; one doubtful line was ruled supported by my AI reviewer.
- **A meaning check was run once, and it is off on the live site.** On 16 December 2026 a second AI model (Claude Haiku 5.5) judged 20 sentence-and-quote pairs I wrote by hand, 10 that support and 10 that do not: 19 of 20 right, none of the 10 non-supporting pairs wrongly accepted, and one true pair rejected. That is one run on a small set, not proof that it works on real companies.
- **The AI is good, not perfect.** On 13 December 2026 the profile builder matched my answer key on 4 of 5 test businesses (the target) and 2 of 3 it had not seen, and the checks accepted 4 of 5 email drafts. Read a draft before you use it.
- **Not tried yet:** importing the CSV files into Apollo, a real iPhone, and a screen reader. HubSpot and Pipedrive were tried once, on 16 December 2026, with the demo's 8 leads and free accounts: HubSpot made 8 contacts and 5 companies with no errors; Pipedrive added 13 records, merged 3 organisations and skipped none, but put two columns into the wrong fields. Those two are renamed since, and not imported again yet. "Send to my CRM" (the sales team's contact tool) was tried once, with n8n and Google Sheets ([how](docs/CRM-WEBHOOK.md)).
- **The new email instructions are untried.** The 17 December wording (greet by first name, open with the found reason, under 90 words) is checked by code only where AI is off. A paid check on 8 invented leads, old email against new for blind rating, is prepared and not yet run, so it is not known whether the AI writes better emails now.
- **Tests.** On 17 December 2026, 3,211 small code tests passed, and 467 browser tests passed with 23 skipped; one more browser test timed out on a slow machine and passed when run alone straight after.

More: [the details](docs/DETAILS.md) · [every decision, with its source](docs/DECISIONS.md) · [the rounds it was built in](docs/rounds/) · [privacy](https://pipefinch.vercel.app/privacy)

Built by Chinmay Kashyap as a product portfolio project, with Claude Code as the builder.
