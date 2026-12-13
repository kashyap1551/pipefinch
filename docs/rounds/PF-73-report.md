# PF-73 report: the research agent

Branch `pf-73-research-agent`. Pushed, not merged. GitHub: left to the reviewer.

**Phase A and Phase B are done.** No batches are running. Nothing about the live site's models or `AI_PROVIDER` was changed.

## Results against the pass bars (written before any real run)

| Bar | Result |
| - | - |
| 1. No reason or fact without a verified source | **0** without one. But see the first fix below: a quote can prove only part of its sentence |
| 2. Same inputs, same score | **Yes** |
| 3. Five briefs rated useful or not | **3 of 3 rated useful, not 5.** Personio and Contentful refuse automated readers; no company was added. Rated by the reviewer at Chinmay's request |
| 4. Profile builder on Sonnet 5.5: at least 4 of 5 | **4 of 5**, met |

## Profile builder

| | Today (gpt-oss-120b on Groq) | Claude Sonnet 5.5 |
| - | - | - |
| T1 to T5 match | 4 of 5 | 4 of 5 |
| 3 held out | 2 of 3 | 2 of 3 |
| Checks passed, all 8 | **45 of 48** | 43 of 48 |
| List price per profile | about $0.0013 (free plan) | about $0.0094 |

Both miss T4. Each also misses one held-out business. One run each, so a gap of 2 checks is small.

## Drafts on Claude Haiku 5.5

**4 of 5 accepted** by the claim checks, at under $0.002 a draft, 5 to 9 seconds each. The one rejected named the countries the seller targets, which is the check doing its job. One accepted German draft holds the English words "logistics and supply chain". No other model was run beside it, and there was no pass bar for drafts.

## Research on real companies

| Company | Score | Reasons to call |
| - | - | - |
| TeamViewer | 5 of 10 | 4 |
| Pipedrive | 4 of 10 | 3 |
| Typeform | 4 of 10 | 4 |
| Personio, Contentful | not read (they refuse automated readers, error 429) | |

Scores are low because only name, website and job title were given. About $0.10 a company, under 20 seconds of AI time. Briefs and ratings: `private/pf73-b/briefs/` (on Chinmay's computer only).

## Total cost

**$0.39 of $2** at list prices ($0.3854): research $0.30, profile on Sonnet $0.08, profile on Groq $0.01 (free plan), drafts under $0.01. 21 Anthropic calls, 8 Groq calls.

## A model for each step

| Step | Model | Why |
| - | - | - |
| Profile | **Stay on gpt-oss-120b (Groq)** | Sonnet 5.5 reaches the bar but does no better, and costs about 7 times as much |
| Drafts | **Claude Haiku 5.5** | 4 of 5 through the checks, very cheap |
| Research | **Claude Sonnet 5.5** | Briefs rated useful; no other model tried |
| Brief | **Claude Sonnet 5.5** | The same |

**What this means for the settings:** leave `AI_PROVIDER` unset for now. Setting it to `anthropic` would move the profile to Sonnet too, because one switch moves all four steps. Unset, research goes through OpenRouter, and **that route has had no real call yet** (all runs went to Anthropic directly).

A correction: by docs/LAUNCH-CHECKLIST.md, the live site already has the OpenRouter setting on for drafts (7 December). Only the profile is on Groq. I did not check Vercel.

## Next round: fixes

1. A fact's numbers and names must stand in its own quote (TeamViewer's "2005, Göppingen").
2. Do not show "Also on their website" reasons (noise such as "Founded in 2012").
3. A button label such as "See open positions" is not a hiring signal; a named job is.
4. The German draft check should catch English industry names.
5. Do not take a templates page as the product page (Typeform).
6. Before research goes live: one real research through OpenRouter, or a provider choice for each step so research can go to Anthropic while the profile stays on Groq.

## Before merging

- The 60 sentences and 2 AI instruction texts are **approved by the reviewer for Chinmay**, at Chinmay's request (13 December). Chinmay has not read them. The demo's invented pages and briefs were not part of it.
- `main` (with PF-72) is merged into this branch; the one conflict, in `docs/DECISIONS.md`, kept both sets of lines.

## What is built

In a lead's panel: "Research this company" reads up to 5 pages of the company's own website (obeying robots.txt, as `PipefinchResearchBot`), shows reasons to call with quotes checked by code, a fit score 1 to 10 added up by code, a call prep brief, and "Report wrong research" (saved in the browser). `AI_PROVIDER=anthropic` asks Anthropic directly; all models are in `lib/ai/models.ts`; every AI call has a token limit, a prompt limit, the daily cap and a log line with its cost. The demo shows a saved example for the five invented US companies. Plan: [docs/RESEARCH.md](../RESEARCH.md).

Checks: `npm run verify` green. The full browser suite passed in Phase A; the research panel's browser tests passed again after the Phase B changes. Three test expectations changed with the facts (DECISIONS).

Left out on purpose: prompt caching, Message Batches, a backup model on a refusal, a German brief, saving research after the page is closed.

Left uncommitted, not from this round: the changed pictures in `screenshots/pf-64/`, `docs/rounds/NEXT.md` and the GIF in `docs/n8n/`.
