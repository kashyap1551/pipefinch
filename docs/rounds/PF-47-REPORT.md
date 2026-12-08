# PF-47 report — After launch, part 1

Branch `pf-47-after-launch`, made from `main` at `06aeb8e`. Pushed, not merged. No AI call, no provider call, no `.env*` file read.

## Decide before merging: the privacy page
Merging puts the new log lines on the live site. `/privacy` was not changed, as the round says. Today it speaks of a server log line only when an AI call fails. From this round there is a line for every call. The line holds nothing personal, but the page is no longer complete. I recommend approving both sentences below and adding them soon.

## What changed
- **Log lines.** Every call to Groq, OpenRouter, People Data Labs, Hunter and OpenStreetMap writes one line. One function writes it.
- **"This is wrong".** A small link in a lead's panel and under every email draft (also on "Saved lists"). It opens the visitor's email app. Pipefinch sends and keeps nothing. It works in the demo.
- **`docs/MONITORING.md`:** where to look, the weekly routine, the rule before changing a text or a model.
- DECISIONS (with sources), WORDING and HANDOFF are up to date.

## The only fields a line may hold
`event` (always "call"), `route`, `provider`, `model`, `promptHash`, `ok`, `status`, `ms`, `tokensIn`, `tokensOut`, `costEstimateCents`, `results`.

Anything else is dropped. A value of the wrong shape is written as empty.

## Which calls are logged

| Where | Calls | Lines |
| - | - | - |
| `/api/profile` | Groq | one for each request sent |
| `/api/draft` | Groq or OpenRouter | one for each request sent |
| `/api/search` | People Data Labs | one |
| `/api/email` | Hunter: the free account check (at most every ten minutes), then the search | one each |
| `eval:icp`, `eval:email`, `demo:drafts` (your runs) | Groq or OpenRouter | one for each request, in the Terminal |
| `scripts/osmDay0.ts` (your run) | OpenStreetMap | one, in the Terminal |

Nothing sent means no line: the demo, no access code, a switch off, a dry run.

- `ok` means the service answered. An AI draft our checks refuse is still `ok`.
- "Nobody matches" and "no address found" are `ok` with 0 results.
- The cost is an estimate at list price, for our two models only (Groq's price read today).
- In your live eval runs these lines appear between the table rows.

## Break check
I added a field outside the list; two tests turned red; I removed it. My first try added a company name, and Claude Code's permission check refused that edit. I used a fixed, harmless word instead.

## New wording (all DRAFT; the email subject is approved)
- On the page: "This is wrong" · "What is wrong?" · the five choices of the round file · "Note (optional)" · "Open in my email app".
- In the email: "What is wrong:", "Note:", "Position in the list: 3 of 8", "Reason codes:", "none", "not known".
- For `/privacy` (from the round file): "If you press "This is wrong", your email app opens a message to us with what you chose and wrote. Nothing is sent unless you send it."
- For `/privacy` (added by me, about the log): "For each call to an outside service, the server writes one line to its log: which service, whether it worked, how long it took, and how many tokens or records. The line holds no name, company, email address, description, draft, access code or network address."

## Choices I made
- Under a draft, "The email draft is wrong" is already chosen. In the lead's panel nothing is, and the button waits for a choice.
- The position is the lead's place in the ranking, not in a sorted or filtered table.
- The board's panel on "Outreach" has no link.
- Hunter's documentation does not name the menu item where credits are shown, so MONITORING.md says only "usage page or dashboard".

## Checks
- `npm run verify`: exit 0. tsc OK; lint 0 errors, 2 warnings; 83 test files, 2280 passed; build OK.
- `npm run e2e`: exit 0, 143 passed, 9 skipped.

## The 4D lines
- **Measured:** 37 new tests and 4 new browser tests. No real line has been seen on Vercel yet, and no real cost has been measured.
- **Cut and why:** a usage page for the owner (counts are per server and would mislead); a database (decided 2026-12-07); a feedback form that sends from our server (the visitor's own email needs no server and keeps nothing).
- **Left for Deploy:** the two privacy sentences; one look at Vercel's Logs after the merge, within an hour of a real call you choose to make; the first weekly line in MONITORING.md.

## Closing
- **Out of scope:** alerts when something fails, keeping logs longer than an hour, any change to `/privacy`.
- **A failure that would surprise a junior engineer:** the AI library sends a failed request again, up to twice, without saying so. A line written around "the AI call" would show one call where three went out. The line is written around each request.
- **Did we solve the right problem?** Partly. A fault can now be found, but only within an hour, and nothing warns anyone. The feedback email gives a position and codes but not which list or example, so "The company is not a fit" may be impossible to check unless the note says more. Adding the example's name, or "real search", would fix much of that without personal data. I suggest it for the next round.
