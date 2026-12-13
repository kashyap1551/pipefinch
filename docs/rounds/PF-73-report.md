# PF-73 report: the research agent

Branch `pf-73-research-agent`. Pushed, not merged. GitHub: left to the reviewer.

## Where it stands (13 December)

- **Done:** Phase A (built and tested) and the research part of Phase B (real runs).
- **Not done:** the profile and draft comparisons, your rating of the briefs, approval of the new words, the merge.
- **Batches running:** none.

## Phase B so far: research on your five companies

Cost: **$0.30** of the $2 limit, 8 paid calls, all Claude Sonnet 5.5.

| Company | Result | Score | Reasons to call | Sentences left out by the checks |
| - | - | - | - | - |
| TeamViewer | researched | 5 | 4 (partnership, new release, 2 more) | 1 |
| Pipedrive | researched | 4 | 3 (new feature "Nova", 2 more) | 1, and 1 reason |
| Typeform | researched | 4 | 4 (two new products, 3 more) | 1 |
| Personio | **not read** | | | |
| Contentful | **not read** | | | |

- **Personio and Contentful turn automated readers away** (error 429 on the very first request). Pipefinch leaves them alone. No AI was asked, so they cost nothing. Name two other companies if you want five.
- **The scores are low on purpose:** you gave name, website and job title, so industry, size and country count 0 ("the record does not say").

The briefs, to read and rate: `private/pf73-b/briefs/` (one file per company, and `ratings.md`). They stay on your computer.

### Pass bars

| Bar | Result |
| - | - |
| 0 reasons or facts without a verified source | **0** (but read the first weakness below) |
| Same inputs, same score | yes |
| You rate 5 briefs | waiting; 3 briefs exist |
| Profile builder 4 of 5 on Sonnet 5.5 | not run yet |

### Weaknesses seen in the real briefs

1. **A quote can be real and still not prove its sentence.** "Started in 2005 and serves more than 620,000 customers" is shown with a quote that only says the 620,000. The quotes under the "may be hurting them" guesses are often only loosely related. Suggested fix: a fact's numbers and names must stand in its own quote.
2. **"Also on their website" is mostly noise,** for example "Founded in 2012". Suggested fix: do not show that kind.
3. Typeform's "product page" turned out to be a templates page.
4. Two sites answered in German, so their quotes are German and the brief is English.

### Fixed during the run

TeamViewer first gave only 2 pages: its home page was longer than the 500 KB read, which cut off the links to About and Careers. Now 1.5 MB is read (the AI still gets at most 12,000 characters a page), and sites are asked for English. Test added.

## Left for you: the two comparisons

Your settings let only you start an eval run (`ICP_EVAL_GO`, `EMAIL_EVAL_GO`), so I did not. My Phase A runner set one of those switches by itself; that was wrong and is fixed. In a Terminal, in the pipefinch folder (about 10 minutes, about $0.17, the $2 limit still holds):

```
PF73_B_GO=yes ICP_EVAL_GO=yes EMAIL_EVAL_GO=yes npm run pf73:b -- evals 2>&1 | tee private/pf73-b/evals.txt
```

Then say "done", and I report the profile scores (today's model against Sonnet 5.5), the drafts on Haiku 5.5, the total cost and a model for each step.

## Model per step

| Step | Recommendation |
| - | - |
| Research, brief | Keep Sonnet 5.5: about $0.10 a company and under 20 seconds of AI time. No other model was tried |
| Profile, drafts | Open until you run the command above |

Nothing about the live site's model or `AI_PROVIDER` was changed.

## What is built (Phase A)

In a lead's panel: "Research this company" reads up to 5 pages of the company's own website (obeying robots.txt), shows reasons to call with quotes checked by code, a fit score 1 to 10 added up by code, a call prep brief, and "Report wrong research" (saved in the browser). `AI_PROVIDER=anthropic` switches to Anthropic directly; all models are in `lib/ai/models.ts`; every AI call has a token limit, a prompt limit, the daily cap and a log line with its cost. The demo shows a saved example for the five invented US companies. Plan and pass bars: [docs/RESEARCH.md](../RESEARCH.md).

## For you to know or decide

1. **PF-72 is now merged.** Merging this branch will conflict in `docs/DECISIONS.md` only (both added lines at the end): keep both.
2. **"The default stays OpenRouter":** in the code the profile runs on Groq, and the drafts too unless the OpenRouter setting is on. Both are unchanged. Only the new research uses OpenRouter until you switch to Anthropic.
3. **60 new sentences and 2 AI instruction texts are DRAFT** (docs/WORDS-TO-APPROVE.md). Merging puts the research part on the live demo with those words.
4. The robot now calls itself `PipefinchResearchBot` with your site and contact address, as you said.

## Tests whose expectations changed in Phase A

The AI log line has three new fields; the privacy page must name Anthropic; the approval sheet is no longer empty. Reasons in DECISIONS.

## Left out on purpose

Prompt caching, Message Batches, a backup model when Anthropic refuses a request, a German brief, saving a research after the page is closed.

Left uncommitted, not from this round: the changed pictures in `screenshots/pf-64/`, `docs/rounds/NEXT.md` and the GIF in `docs/n8n/`.
