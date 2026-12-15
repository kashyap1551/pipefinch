# PF-81 report: tests where it can break

Branch `pf-81-tests`, stacked on `pf-80-diagram`. Pushed, not merged. No paid call, no network. No code of the app was changed: the new tests found no fault.

## How the ten were picked

I read the git history of fixes (the commit lines of PF-4, PF-40, PF-41, PF-61, PF-72, PF-73 to PF-77) and PF-61's silent-failure hunt (docs/rounds/PF-61-report.md), then checked, file by file, which code no test touches. There is no coverage tool in the project, so "no test" means: no test file imports it or calls it, by search. Paths I expected to be bare and found already held were dropped (the access-code limiter, the private-address guard, the spreadsheet-formula guard, the CSV encoding, the name split, the draft's provider choice, the research daily cap).

## The ten, and what holds each now

| # | Path (why it is risky) | From the history | Test |
| - | - | - | - |
| 1 | The step every AI call takes from the daily cap (`takeFromCap`): spends the owner's money | PF-4: AI route behind a daily cap | tests/aiCap.test.ts: exactly the cap passes, all-or-none, per provider, new UTC day, zero cap, two calls at once, refund of a call never sent |
| 2 | `/api/research` when something of ours breaks | PF-61 SILENT-1 fixed four routes; research (PF-73) came later and was not in the table | tests/routeErrors.test.ts: one more row; an honest sentence, one log line, none of the error's words |
| 3 | The status of every refusal: a new kind of error silently becomes 502 | PF-73 added kinds (`no_website`, `site_*`) | tests/apiHttp.test.ts: a table of all 23 kinds in the message files; only kind and sentence leave; no-store |
| 4 | Reading a request body: bad JSON, wrong shape | PF-61 | tests/apiHttp.test.ts: six bad bodies give null, none throws |
| 5 | Who is asking (`clientOf`): the limit on wrong codes depends on it | PF-40 B: limit on wrong codes | tests/apiHttp.test.ts: first address, fallbacks, 100 characters |
| 6 | `post()`, the way every screen asks our server | PF-61 SILENT-5 | tests/post.test.ts: header only when a code was typed, encoding, an answer that is not JSON reads as "could not be reached" |
| 7 | `looksLikeKey`: a key goes into a request header | PF-40 | tests/keysAndReserve.test.ts: a line break, space, tab, accent or 201 characters is refused |
| 8 | The monthly reserve (when a free plan counts as used up) | PF-40 B, PF-41 | tests/keysAndReserve.test.ts: unknown is not used up; the edges of 10 and 2; 10 minutes for Hunter's answer |
| 9 | Saved lists that cannot be read | PF-61 SILENT-3 | tests/workspaceUnreadable.test.ts: reading never writes or deletes; a todo for the part not built |
| 10 | One cap for the three AI jobs (`serverAllowance`) | PF-4, PF-73 | tests/aiCap.test.ts: profile, drafts and research draw on one counter; yesterday's calls do not count |

Also checked by hand: I broke the cap rule on purpose, the cap tests failed (I looked at the first five of them), and I put the code back (`git diff` of `lib/` and `app/` is empty).

## Not fixed, for a decision (path 9)

If the saved lists cannot be read (damaged text, or written by a newer version), they read as empty, and the next save writes over them. PF-61 listed this and left it. A fix keeps a copy before writing. It adds a stored item, so it needs a decision, a sentence and a change to the privacy page. The todo in tests/workspaceUnreadable.test.ts marks it.

## Left out

Paths that only a browser can reach are held by the browser tests (the panel, the dead-click sweep). Not tested here: `lib/crm/webhook.ts`, `lib/osm/` (the experiment of PF-32), `lib/eval/` (the owner's scripts).

## Checks

`npm run verify`: tsc OK, lint 0 errors and 0 warnings, 122 files, 2,925 tests passed (78 more than before), 1 todo, build OK. The browser tests were not repeated: only tests changed.
