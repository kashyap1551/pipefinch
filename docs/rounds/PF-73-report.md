# PF-73 report: the research agent, Phase A

Branch `pf-73-research-agent`, from `main` at 0ddb893. Pushed, not merged. **No paid AI call was made and no real company website was read.** GitHub: left to the reviewer.

## Where it stands (wrap-up, 11 December)

- **Done:** Phase A, all of it: built, tested, committed and pushed.
- **Not done:** Phase B (no real run yet), the approval of the new words, the merge.
- **Exact next step:** Chinmay adds `ANTHROPIC_API_KEY` to `.env.local`, names five companies (name, website, job title) and what he sells, and types **go PF-73-B**. The builder then writes `private/pf73-b/companies.json` and runs `PF73_B_GO=yes npm run pf73:b -- profile`, then `drafts`, then `research`.
- **Batches running:** none, so there are no batch IDs. No background job is running either.
- **Left uncommitted on purpose, not from this round:** the changed pictures in `screenshots/pf-64/`, `docs/rounds/NEXT.md` and the GIF in `docs/n8n/`.

## What is built

In a lead's panel there is a new part, "Company research", with one button.

- **Reads the company's website:** up to 5 pages (home, about, product, careers, news), obeying robots.txt, with time and size limits, and only public web addresses.
- **Why now:** reasons to call, each with the company's own words and the page. Code looks every quote up on the page; one that is not there word for word is not shown.
- **Fit score 1 to 10:** added up by code, every point listed. No AI.
- **Call prep brief:** what they do, likely pains, 5 questions, 2 openers. Every fact has a quote, and every sentence goes through the claim checker the email drafts use.
- **"Report wrong research":** the note is saved in the browser.
- **Anthropic directly:** `AI_PROVIDER=anthropic` switches it on. All models are in one file, `lib/ai/models.ts`. Every AI call has a token limit, a prompt under 100,000 tokens, at most 2 at once, retries when the service is busy, the daily cap, and a log line with its cost in dollars.

In the demo, the five invented US companies show a saved example (invented pages, answers written by hand, run through the same checks). Nothing is sent for it.

The PR/FAQ, pass bars and cut order are in [docs/RESEARCH.md](../RESEARCH.md), written before any real run. Nothing was cut.

## Checks

- `npm run verify`: green, 2,637 tests.
- Browser tests: the full run passed (359 passed, 22 skipped, none failed), then one small change to the panel and the panel's tests again.
- A dry run of Phase B on the saved pages: 5 of 5 researched, 0 statements without a source, the same score twice.

## Phase B: the exact plan

**Before the go, from Chinmay:**

1. An Anthropic API key in `.env.local`, named `ANTHROPIC_API_KEY` (never pasted in chat). The account needs prepaid credit; set a spend limit there too.
2. Five real companies: name and website of each, and the job title you would call.
3. Two or three sentences saying what you sell to them.
4. Type **go PF-73-B**.

**Then, in this order:**

| Step | What runs | Calls | Estimated cost |
| - | - | - | - |
| 1. `profile` | The profile builder on today's model (Groq) and on Claude Sonnet 5.5: T1 to T5 and the 3 held out. About 10 minutes | 8 + 8 | $0.17 (Groq is on its free plan) |
| 2. `drafts` | The 5 draft cases on Claude Haiku 5.5, through the claim checks | 5 | under $0.01 |
| 3. `research` | Research and brief for the 5 companies | 10 | $0.65 |
| **Total** | | **31** | **about $0.85** |

The estimate assumes about 18,000 tokens read and 3,000 written per research call. The run **stops by itself before $2**: before each call it works out the most that call could cost.

**After it:** the exact cost, the profile scores side by side, the drafts, five briefs for you to rate "useful" or "not useful", and a recommended model for each step. Nothing about the live site's model or `AI_PROVIDER` changes without your ok.

## For you to know or decide

1. **PF-72 is still not merged**, so the live home page still has the blank "Open the demo" button. This branch does not contain that fix; merge PF-72 as well.
2. **"The default stays OpenRouter":** in the code, the profile actually runs on Groq, and the drafts too unless the OpenRouter setting is on. I left both exactly as they are. Only the new research uses OpenRouter until you switch to Anthropic.
3. **60 new sentences are DRAFT** (docs/WORDS-TO-APPROVE.md), plus the two AI instruction texts. Merging puts the research part on the live demo with those words.
4. **The research robot calls itself `company-research-bot`**, with no name or contact address. Websites like to have one. Should it name Pipefinch and your contact address?
5. **The brief checker is strict.** On real websites it may drop some sentences or questions. Phase B will show how many.

## Tests whose expectations I changed

Each because this round changed the fact, recorded in DECISIONS:

- The AI log line has three new fields (step, prompt version, cost in dollars).
- The privacy page must now name Anthropic.
- The approval sheet is no longer empty, because new words are waiting.

## Not checked

No real call to Anthropic or OpenRouter: the request was built from today's documentation and tested against a stand-in. No real website. No real iPhone.

## Left out on purpose

Prompt caching, Message Batches, a backup model when Anthropic refuses a request, a German brief, saving a research after the page is closed. Reasons in DECISIONS.
