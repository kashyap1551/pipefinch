# PF-41 report — after the first real check

Branch `pf-41-after-first-check`, made from `main` at 3569707 (PR #29, PF-40, merged). No AI call, no provider call, nothing deployed. No name or detail of any real person is in any file. Pushed, not merged.

## What changed

- **A. Records.** DECISIONS has one dated line each for the Vercel settings, the 401, the lost results, and the third (good) search. "Real leads left this month: about 70" answers PF-40's open question: the credits-left header is on a search answer. The LAUNCH-CHECKLIST box is ticked with the date.
- **B. A real search is kept at once.** The list is written to the browser the moment the answer arrives, before the move to the Leads page. After a reload, the Leads page says "Your last search was kept in this browser." and offers a button that opens it. Only a *live* list is offered; a demo search, an imported file or a fresh browser gets no offer. Browser tests: the write comes before the move (recorded in the page); a reload right after the answer; the page that never arrives; no offer for a demo. I took the early save out once to check that the tests fail without it. They did, and I put it back.
- **C. Buyers from the description.** See below.
- **D. Four small fixes.**
  1. The note by "Draft first email" says "to the AI service named on the privacy page".
  2. "Owner mode" is now "Access code" (on Find leads and Leads).
  3. Countries: see below.
  4. A profile answer that did not fit the format now logs where it broke. The line ends with `cause AI_TypeValidationError > ZodError (buyers.values.0.role invalid_value)`: only our format's key names and the validator's codes, never a word the model wrote.
- **E. Five leads per search.**
  - The page offers 1 and 5 (5 is the default). The server **refuses** more than 5 for the shared key, before any request and before the daily cap is touched. It used to send 5 anyway.
  - Demo answers and the user's own key are not limited.
  - The plan, the checklist, the README and the privacy page say 5. A month of 100 credits is about 20 searches; the 10-credit reserve stays, so about 18 in practice.
  - The Leads page of a live search carries the free-version line, with "Plans" as a link.
  - The Plans page lists bring-your-own-key after Pro. `OWN_KEYS_ENABLED` stays off.
  - DECISIONS has the two dated lines.

## C. Why the buyers were empty, and the numbers

**Cause (no call).** The profile's buyers come out empty in two ways, and the page shows both as "nothing chosen, not enough information":

1. The model's quote for the buyers is not an exact piece of the description, so the checks empty the field.
2. None of the model's values is on our lists.

For a description like the owner's ("founders, CEOs and heads of marketing or product") the likely one is **1**. A quote with a comma where the text says "and" is refused, and the instruction text gives the model no good way to quote a list of titles. **I cannot tell which of the two happened in the live answer.** The refusal is not a failed call, so no log line was written, and the page does not show it.

**Fix.** Our code now reads the buyers the description names, but only when the model's buyers come out empty (lib/icp/ownBuyers.ts). The model's own buyers are never changed. The evals keep counting the model and the checks alone, so the eight businesses' numbers and request hash do not move. The instruction text (approved) was not touched.

**The case.** The owner's exact text is not in the repository. **O1 uses an invented stand-in of the same shape** (6-person team, SaaS startups, "founders, CEOs and heads of marketing or product", United States, United Kingdom, Germany). Its saved answer is **hand-made** in the failing shape (quote with a comma), not a recorded run. Its key is the round file's: any role at owner level, and marketing and product at director and vp. I made cxo *acceptable* (not core), because a CEO is cxo under rule 6. If you want the exact text, swap it in lib/eval/cases.ts.

| Saved answers only | Result |
| - | - |
| `npm run eval:icp -- --dry` (the eight, unchanged) | T1 to T5 5 of 5; held-out 3 of 3; 48 of 48 checks |
| `npm run eval:icp -- --dry --only O1`, model and checks alone | roles fail, quotes fail: **4 of 6 checks**, 0 of 1 match |
| The same answer, with our reading of the buyers (what the page now shows) | buyers: owner and cxo with no role, marketing at director, product at director; quote "founders, CEOs and heads of marketing or product"; roles and levels pass: **5 of 6 checks**, and the match still reads "no" because the *model's* quote counts against it |

The tests for the reader cover English and German titles, the chiefs, the cap of 3, the pieces-in-quotation-marks form, the seller's own title ("I'm the founder of …"), and the route end to end.

## D3. Countries

The search asks for the profile's countries as **one filter**: `terms` on `job_company_location_country` (lib/providers/pdl.ts). People Data Labs decides the mix, so three countries can still give leads from one. I did **not** change the search. A call for each country would cost the same records but triple the requests and the cost accounting. The README names it as a known limit.

## New and changed sentences

Every sentence in the round file is used as written. These are **DRAFT** (listed in docs/WORDING.md, "PF-41"):

1. Button on the "kept search" notice: **"Open the saved leads"**
2. Refusal of more than 5 leads: **"A real search asks for 1 to 5 leads. Ask for fewer and try again."** Only a changed request can meet it, since the page offers 1 and 5.
3. Privacy page, the number in an approved sentence: "… the number of leads asked for, **at most 5**." (it said 10).

## Tests I changed, and why

- **Search sizes.** tests/search.test.ts, liveForCode, liveRoutes, searchRoute and ownKeys asked for 10. They now ask for 5, and the numbers that follow from it moved (units taken, daily-cap tests). The old test "sends at most 10, whatever was asked" is replaced by three: it asks for 5, it refuses 6 or more, and the demo and own-key paths have no limit.
- **The draft note.** tests/preparedDrafts.test.ts pinned the old note text. It now pins the owner's new words.
- **The eval's id list.** tests/icpEval.test.ts pinned "--only needs one of: T1 … H3." It now ends ", O1."
- **The access-code box.** The browser tests found the box by the words "Owner mode" and now by `ownerSummary` (e2e/helpers.ts). The box's title and its label are both "Access code".

No other expectation was touched.

## Checks

Final runs, exit status read directly: `npm run verify` **exit 0** (tsc OK, lint 0 errors and 2 old warnings, 78 test files and 2153 tests, build). `npm run e2e` **exit 0** (139 passed, 9 skipped, desktop and phone). An earlier full run had failed on two tests of my new file, a race in the test and not in the page; I rewrote them and re-ran the whole suite.

One slip, for honesty: I first tried `sed -i` on a test file. The permission rule denied it and I redid the edit with the Edit tool.

## The owner's optional step

`DRAFT_PROVIDER=openrouter DRAFT_MODEL=anthropic/claude-haiku-5.5 npm run demo:drafts` (with the two real-run switches set by the owner, never by Claude Code). It prints a cost estimate first and keeps a 50 cent cap. After it, the reviewer reads every new draft and lists it in tests/demoDraftsReview.test.ts before the demo shows it. Nothing in PF-41 needs it.
