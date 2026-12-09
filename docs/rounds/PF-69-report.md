# PF-69 report: the case study, short enough for the site

Branch `pf-69-case-study-site` is not used: I stayed on `pf-68-reviewer-walk` (its round is pushed), as the round file allows, so this report and the round file ride on that branch. The case study itself is `private/CASE-STUDY-SITE.md` (git ignores it; it is not in the commit). No network, no AI call, no package installed. GitHub: left to the reviewer.

## Decide before merging

Nothing in the commit needs a decision (it holds only this report and the round file). **What needs a decision is the file in `private/`:** the owner answers the 5 questions below, then the case study can go to the site. Rule 11 holds: it stays in `private/` until he approves it in chat.

## The 5 questions (top block of the file, each with the sentence it changes)

1. Did anyone outside you and the reviewer try the live site? yes (who, what they said) / no. Changes: "What I would do next", point 1, "Nobody outside the project has used it yet."
2. Are these your words, and may "I" stand for you: "a click must show its result where the visitor is looking"? Changes: the rule sentence in the third decision.
3. Do you want the sentence that you are preparing for SaaS sales and go-to-market roles on the page? Changes: the second sentence of the last paragraph of "The problem".
4. Is this how you would describe your part: "I set the goals, approved every sentence users read, and made the calls on money, scope and launch"? Changes: the last paragraph of "What I built".
5. Do you want the tools named (Next.js, People Data Labs, Hunter, Groq, Claude Haiku, Vercel)? Changes: the "Built with" sentence.

The long draft had 14 open items at its top. I kept these five because each changes one sentence of the short version and only he can answer. The rest went with the parts they belonged to (the design story, the n8n try, OpenRouter's cost, the credit counts, the table of profile runs), which the short version does not tell. The leftover question about the People Data Labs credits is not asked: no sentence of the short version uses it.

## Word count

**832 words** for the case study (from "## The problem" to the end, headings and links counted, the picture's description left out); **848** with it. The limit is 650 to 850. The sections: the problem 61, what I built 172, three decisions 217, how I know it works 183, what I cut 85, what I would do next 80 (approximate; the total is exact). The first version was 1,012 words, and I cut it by removing detail, not by thinning claims. There are no dates, no em dashes, no emoji, and none of the hype words the round names ("seamless", "powerful", "leverage", "cutting-edge"; I also looked for "robust" and "revolution").

## Every number and its source

| Number or claim in the case study | Source in the repo |
| - | - |
| 40 demo leads, five markets, 8 each | docs/DECISIONS.md PF-8; tests/exampleLeads.test.ts ("are the five sets, 40 people") |
| Real search returns at most 5 leads | docs/DECISIONS.md, 2026-12-07 "At most 5 real leads per search" |
| 10 leads cut to 5; 100 monthly credits shared by everyone with the code | same entry; docs/DECISIONS.md PF-41 (first real search) |
| 32 drafts that had passed the checks were read by the reviewer; 9 broke one rule the checks missed; 23 passed | docs/quality/demo-drafts-review-2026-12-07.md (top: "32 drafts", "No: 9, all for one reason", "23") |
| Asked again for the 10 refused drafts (9 plus the one the checks refused); 6 passed | docs/rounds/PF-44-REPORT.md ("`--redo-refused` run (10 calls …; 6 replaced, 4 refused again)") |
| The demo shows 29 AI drafts | docs/rounds/PF-44-REPORT.md ("29 of the 33") ; docs/HANDOFF.md |
| The first real search: the list was in the page's memory only and was lost on reload; saved on arrival now | docs/DECISIONS.md PF-41 ("The second search returned 200 but its results were lost") |
| "Draft first email" put the draft out of view for all 40 demo leads | docs/rounds/PF-60-report.md ("below the fold for 40 of 40 leads … After: 0 of 40") |
| A button called "Open" in another project did nothing; the rule | docs/DECISIONS.md PF-61 |
| The click test's first run flagged 9 clicks; 2 were real | docs/rounds/PF-61-report.md ("The first run flagged 9. Two were real") |
| 373 controls pressed; 480 presses in the 40 lead panels; 0 dead | docs/rounds/PF-61-report.md ("396 found, 373 pressed, 0 dead"; "480 presses … 0 dead") |
| More than 2,400 unit tests, 351 browser tests | docs/rounds/PF-68-report.md (2,452 unit tests, 351 browser tests passed) |
| 104 of 104 checks of the live site, on a computer and a phone-sized screen | docs/rounds/PF-67-report.md (`npm run smoke:live`, "VERDICT: SHIP") |
| Two clicks to ranked leads; about 1 second on a computer, about 2 on a phone | docs/rounds/PF-67-report.md (the first-minute table: 1.1 s and 2.2 s) |
| Profile builder: target 4 of 5 set before the first run; got 3 of 5; 3 of 3 held out; accepted | docs/quality/TEST-BUSINESSES.md; docs/rounds/PF-9.md; docs/DECISIONS.md PF-9 |
| The instructions were rewritten after the first five failed, so the score likely flatters them | docs/rounds/PF-5c-REPORT.md |
| The last scored email check met all four bars; code accepted 4 of 5; the reviewer would have sent 4 of 5; one run of five | docs/quality/EMAIL-2-PLAN.md, "Live check 4 (scored)" |
| Free map data: bar of 3 of 4 German cities; 1 of 4 passed; dropped | docs/day0/OSM-DAY0.md ("Result: NOT MET. Cities that pass: 1 of 4"); docs/DECISIONS.md PF-32, PF-33 |
| Apollo's free plan did not allow people search (when tested) | docs/DECISIONS.md, "Data providers" (tested on day 0, not re-checked: said so) |
| Free plans stop each service at its own limit; counters only keep use fair | docs/DECISIONS.md, 2026-12-07 (the shared store decided against); docs/LIVE-FOR-CODE-PLAN.md section 3 |
| No direct send to HubSpot, no dashboard (not built) | docs/HANDOFF.md, "Not built yet" |
| About 18 real searches a month for everyone together | README.md ("Status and limits"); docs/DECISIONS.md, 2026-12-07 |
| CSV files not test-imported; no real iPhone or screen reader yet; one real check of live search and email lookup | README.md ("Not tried yet"); docs/DECISIONS.md "CSV columns"; docs/rounds/PF-56-REPORT.md |
| Built with Next.js, TypeScript, Tailwind, People Data Labs, Hunter, Groq, Claude Haiku, Vercel | README.md ("Built with") |
| Claude in chat reviewed each round; Claude Code built it; the owner approves wording and decides money, scope and launch | docs/rounds/README.md; CLAUDE.md ("Claude in chat reviews each report and writes the next prompt") |
| The first-person facts "I do not code", "I did no user research", "preparing for SaaS sales and go-to-market roles" | the long draft (the owner's own words, approved by him earlier); the records hold no user interviews. Questions 3 and 4 ask him again |

What I could not trace, and therefore left out: nothing. Where a record gave a figure I did not reuse (for example the 17 drafts rejected for "designed for" in the long draft, which I could not find in the PF-18 report as a single figure), the short version does not use it.

One caution: "More than 2,400 unit tests" and "351 browser tests" are the numbers of the last full runs (PF-68). They will drift as rounds add tests; "more than" is safe, the 351 is not. Rerun before the page goes out, or write "hundreds of browser tests".

## The sentence a recruiter will remember

"A passing check is not a good email." (From the first decision, where nine drafts the code accepted broke a rule, and only a person reading them saw it.) A close second: "I did no user research, and I will not pretend I did", which I shortened to "I did no user research."

## Out of scope

- Putting the case study on the owner's site (his repo; he approves first).
- Replacing `docs/CASE-STUDY.md` or `private/CASE-STUDY-DRAFT.md`; both are untouched.
- A picture other than the README's main one; the page uses `docs/img/lead-panel.jpg`, retaken in PF-68.
- Checking the live site or the drafts again; no number was re-measured, all come from records.

## A failure that would surprise a junior engineer

A word count depends on what is counted. My first count said 273 words because the marker line I used to cut the file ("THE CASE STUDY STARTS HERE") is also named in the top block's first paragraph, so the split took the wrong piece; the right count was 1,012, and the file went over the limit before I saw it. Counting from the last marker fixed it. The report gives the method (headings and links counted, the picture's description left out; both figures stated), because a reviewer who counts differently should still land inside 650 to 850.

## Did we solve the right problem?

Yes for what the owner could not do: he cannot approve 6,352 words in one sitting, and a hiring manager will not read them. He can now answer five questions and read about three minutes of text. The honest cost is what was left out: the design story and the n8n try are good evidence of range and are not in the short version. If a recruiter reads only this page, they will not learn that the project had three looks in a day. The first decision and the click rule carry the product thinking instead, because those are the ones about being wrong and then changing.
