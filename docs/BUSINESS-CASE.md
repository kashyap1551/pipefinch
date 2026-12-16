# Pipefinch: the business case (approved by the owner, 2026-12-05)

A portfolio project: nothing is sold. Pro, the paid plan below, does not exist yet: no accounts or payments, live features run only on the owner's computer, and no live search or email lookup through the app is on record [README.md]. No user interviews have been held, so what is said about buyers is assumed.

## 1. Who buys

Small companies of about 10 to 200 people (an estimate) that sell to other businesses, where a founder or the first salesperson finds leads without a sales-operations team.

## 2. What they do today, and why it hurts (assumed)

- **Spreadsheets:** lists go stale, and soon nobody knows why a name is on them.
- **LinkedIn by hand:** slow, one profile at a time.
- **A large database tool:** it costs more than they use, and rarely says why a lead fits.

Pipefinch's answer: a confirmed customer profile, a ranking by a written rule, and under each reason the record field it rests on [docs/RANKING.md].

## 3. Competitors and their list prices

In US dollars, as collected by the project's reviewer.

- **Apollo.io**, per user per month: Basic $49 billed yearly or $65 monthly; Professional $79 or $99; Organization $119 or $149, at least 3 users. Source: eesel.ai, "Apollo pricing 2026", last edited 6 October 2026 (https://www.eesel.ai/blog/apollo-pricing).
- **Hunter.io**, per month: Starter $49 monthly or $34 billed yearly (2,000 credits); Growth $149 or $104 (10,000); Scale $299 or $209 (25,000); a free plan with 50 credits. Source: https://hunter.io/pricing, seen 2026-12-05.
- **Clay**, per month: Launch from $185 (2,500 data credits); Growth from $495 (6,000); a free plan. Source: Clay's announcement of 11 March 2026 (https://www.clay.com/blog/introducing-clays-new-pricing); it may have changed since.

## 4. What one unit costs us

The AI, `openai/gpt-oss-120b` on Groq, costs since 1 December 2026 $0.33 per million input tokens and $0.71 per million output tokens (source: https://pricingsaas.com/news/article/groq-raised-gpt-oss-120b-and-20b-token-prices).

**One AI first email.** Measured: the owner's run of 5 December 2026, 48 drafts for invented leads, counted 92,253 tokens [docs/quality/demo-drafts-run-2026-12-05.txt]. That is 92,253 ÷ 48 = about 1,922 tokens a draft. The input and output split was not recorded, so here are both ends:

- all at the input price: 1,922 × $0.33 ÷ 1,000,000 = $0.0006
- all at the output price: 1,922 × $0.71 ÷ 1,000,000 = $0.0014

This page uses the higher figure. A draft our checks reject costs the same.

**One profile proposal:** not measured.

**One email lookup (Hunter).** On record: 50 credits a month free; a search costs 1 credit, and nothing when no address is found [docs/DECISIONS.md]. On the Starter plan above, billed monthly: $49 ÷ 2,000 = $0.0245, if every credit is used.

**One lead from the search (People Data Labs).** On record: 100 records a month free, without contact data; 1 credit per profile returned [docs/DECISIONS.md]. A paid price per record from People Data Labs: not measured.

## 5. The price, and why

**€29 per user per month (planned).** It is under the $49 a month at which Apollo's paid plans start (per user, billed yearly) and Hunter's start (billed monthly). It is meant for teams that need a few dozen well-matched leads a week, not a database. The gap is narrower than it looks: Hunter billed yearly is $34 and is not priced per user, and euros are not dollars.

**A rough margin for one user and one month. All of it is an estimate.** Assumptions:

- the search returns 150 leads (a few dozen a week)
- 100 email lookups, every one charged
- 100 AI first emails; profile proposals left out (not measured)
- €1 is counted as $1 (no exchange rate was looked up)
- all of Hunter's Starter credits are used, which takes 20 such users on one plan (2,000 ÷ 100)
- left out: hosting, payment fees, taxes, support and the founder's time

| Per user per month | Estimate |
| - | - |
| Price | €29.00 |
| 100 lookups × $0.0245 | €2.45 |
| 100 drafts × $0.0014 | €0.14 |
| Left, before the lead search and everything left out | €26.41 (about 91%) |

This is not yet a margin: the lead search is missing. A returned lead may cost at most €26.41 ÷ 150, about €0.176, before the price stops covering the three services. One paying user alone would not cover a $49 Hunter plan.

## 6. How it would reach buyers (a plan, untried)

- Founder-led sales to small B2B agencies and software companies.
- The free demo as the first step: nothing to sign up for.
- Content about "why this lead fits".
- Partners who set up CRMs for small companies.

## 7. The numbers that would show it works

None is measured today: the site uses no analytics, and says so on its privacy page. Measuring would change that page first.

| Number | Target (a guess) |
| - | - |
| Visitors who confirm a profile and get a first list | 30% |
| Listed leads that are exported or sent to a CRM | 15% |
| Replies users report, per first email they send | 5% |
| Free users who start paying | 3% |

## 8. Risks, and what would make me stop

- **Providers:** prices and terms can change. Not checked: whether People Data Labs and Hunter allow passing their data to paying users.
- **Cold-email rules differ by country.** In Germany, unsolicited advertising email to businesses is restricted by law. Pipefinch never sends email; the user does, and must follow the rules where they live. This is not legal advice.
- **Trust:** a buyer may not trust a small tool with their data.

**I would stop** if fewer than 1 in 20 people who try the demo would pay that price, as said in interviews.
