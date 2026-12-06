# Handoff

## START HERE

- **Branch:** `pf-35-ranking`, made from `pf-32-osm-day0` (PF-32 to PF-34 are pushed, not merged, and are under it). It holds PF-35: the ranking set scored before and after (docs/quality/), the new ranking rules (levels have an order, industry families, new title words, "New in role"), the front door that works with no AI, the import page, the outreach board filled only by "Add to outreach", plain reasons and polish. Report: docs/rounds/PF-35-REPORT.md. Pushed, not merged; the new sentences are DRAFT in docs/WORDING.md until the owner approves them.
- **"Real companies for visitors" is dropped (PF-33, the reviewer, 2026-12-06):** the first-day test's pass bar was not met (1 of 4 cities), and a version for Mannheim alone would not serve visitors elsewhere. Nothing of it is built. Records: docs/day0/OSM-DAY0.md, docs/PLAN-REAL-COMPANIES.md (marked "Not built"; its open questions are closed), and a section in docs/CASE-STUDY.md, approved by the reviewer (PF-34). The test's code stays, used by no page: lib/osm/ and scripts/osmDay0.ts (`--go` asks the public Overpass server and **needs the owner's go**; `--report` rewrites the report and removes its hand-written parts). The trimmed answers are in local-data/ on the owner's Mac only.
- **GitHub:** https://github.com/kashyap1551/pipefinch.git, **public**. PRs #8 (PF-9) to #22 (PF-31) are merged into `main`, now at 3f626d4, which deploys the demo at https://pipefinch.vercel.app. On 2026-12-05, about 14:35 Berlin time, the reviewer sent one invented demo lead from the live site to a webhook.site test address: passed (docs/CRM-WEBHOOK.md). On 2026-12-05, about 10:50 Berlin time, after the merge of PR #19 at 10:48, the reviewer checked /plans and /outreach on the live address: both passed (docs/DECISIONS.md, PF-29, with the time corrected under PF-30). On 2026-12-05, about 05:02, the reviewer checked a prepared draft on the live address after PR #16: shown with its label of that time, no request to /api; about 05:45 the template for a lead without a prepared draft; about 07:00, after PR #17, the prepared draft under its new label (docs/LAUNCH-CHECKLIST.md). **Launch target: 10 December 2026.**
- **State on 2026-12-05:** round PF-19 done: records, the approved greeting sentence, both eval switches denied to Claude Code, a shorter case study (still DRAFT; changes in docs/PF-19-CHANGED-SENTENCES.md). Round PF-20 done: the label over a prepared draft now says it was "read by an AI reviewer" (approved), and the case study holds the owner's two approved sentences on why this problem. Round PF-21 done: **the owner approved the whole case study**, with one correction ("a product management student"). Round PF-22 done: the owner confirmed the one reason still marked in the case study, README.md no longer calls it a draft, and CLAUDE.md calls the owner a product management student. Round PF-23 done: records of the merge of PR #17, the reviewer's live check of the new label, and the deleted leftover test file. Round PF-24 done: the owner's approved shorter sentence in the case study, "What is left". Round PF-25 done: **the owner approved the ranking rules and word tables**; a Plans page (/plans) and a one-page business case (docs/BUSINESS-CASE.md). Round PF-26 done: an outreach board (/outreach) for the leads of the saved lists, kept in the browser. Round PF-27 done: on the Plans page "Send to my CRM" and "Saved lists" moved to Free, the reviewer accepted the business case, the README's pictures were retaken, and a panel reopened at once no longer shuts itself (app/Drawer.tsx). Round PF-28 done: Pro on the Plans page starts with "Everything in Free, and:", and the two delete questions name the board's notes. Round PF-29 done: **the owner approved every wording of PF-25 to PF-28**; records of the merge of PR #19 and of the reviewer's live check. Round PF-30 done: records of the merge of PR #20, the live check's time corrected, and "as a draft" taken out of the case study's line on the business case. Round PF-31 done: by the owner's decision there is no n8n test; "Send to my CRM" was tried for real with a webhook.site test address, and the docs say so. **lib/demo/preparedDrafts.json holds the 33 drafts that pass the checks and the reviewer's read**: US 7, UK 6, India 4, Sweden 5, Germany 7 English and 4 German. Claude Code has never called a lead, email or AI provider.
- **Do not just run the generator again:** it would add drafts nobody has read, and `npm run verify` fails until they are read and listed in tests/demoDraftsReview.test.ts. Claude Code is denied any command that sets a real-run switch (`DEMO_DRAFTS_GO`, `EMAIL_EVAL_GO`, `ICP_EVAL_GO`).
- **Owner's decisions (2026-12-05):** the email instructions do not change before the launch. The checks changed once more in PF-18, by the owner's decision.
- **Last measured runs (owner; console output not in the repo):** email, 2026-12-05 about 00:10 Berlin time, with rules 14 and 16: **3 of 4 accepted** (request `7b874ff92b`); warehouse-de rejected for the English word "motion-sensing". Known limits for the launch: "more efficiently" in the accepted English bakery draft (a claim no listed word catches), "POS" and "Supply‑Chain" in German, a capital after the greeting's comma. Profile, after PF-6b (date not recorded): T1 to T5 3 of 5, held-out 3 of 3, 46 of 48 checks (request `4aee38700a`); target 4 of 5 not reached, accepted by the owner.
- **Next:** the one open owner step before 10 December, the new access code ("Before 10 December" below), then the reviewer's next round. Never tune the instructions to H1 to H3. Rounds are run with `/next-round`.

## Done

- App scaffold: Next.js 16.5.0, TypeScript strict, Tailwind 4.
- Safety: CLAUDE.md rules, .claude/settings.json rules, `npm run verify`, CI file (runs on GitHub since the PF-1c push; first result not read yet), tests with a cleared environment and blocked network.
- Core: lead record, confirmed profile (may say "any industry"; a buyer may have no role when its levels include owner or cxo), PDL search and Hunter modules, daily caps, kill switches, invented fixtures.
- Ranking with checkable reasons (lib/ranking, docs/RANKING.md). Where a record states no role or level, they may be read from the job title. Since PF-35: levels have an order (a level up to two steps above the highest asked counts), industries have families (lib/leads/industryFamilies.ts), "New in role" orders a fit, and the set of 56 leads in docs/quality/ is scored by tests/rankingSet.test.ts.
- Switches: `DATA_ENABLED`, `AI_ENABLED`, `OWN_KEYS_ENABLED`. The access code needs at least 24 characters (instrumentation.ts). Daily caps include `AI_DAILY_CALL_CAP` (default 20).
- Live data runs only on the owner's machine; the public deployment is demo only.
- Routes: `POST /api/search`, `/api/email`, `/api/profile`, `/api/draft`. The shared keys need the access code; each has a cap.
- Customer profile (lib/icp) and first-email drafts (lib/email/draft.ts, checks in draftCheck.ts with word lists in draftWords.ts, among them the approved claims list and the English words not allowed in a German draft, template without AI in template.ts). Instruction texts in docs/wording/, both marked approved (profile: second version; email: 16 rules); hashes pinned in tests/aiModel.test.ts and tests/draft.test.ts. Our code puts the industry list into the profile text (lib/icp/instructions.ts).
- Pages: `/` (landing, outside the app frame), `/start` ("Find leads": description, example or "fill it in myself" → editable profile → confirm; searchable industry picker in app/profile/IndustryPicker.tsx, groups in lib/leads/industryGroups.ts; up to 5 industries; the AI proposes at most 3 and code adds those its quote names, lib/icp/ownWords.ts; a warning when one is also "never sell to"), `/results` ("Leads": table, filters, lead panel, bar for ticked leads, Export; shows the US example until there is a list), `/workspace` ("Saved lists"), `/outreach` ("Outreach": the leads of the saved lists with a status, a next step date and a note; export with those three columns; asks no server for anything), `/import` (own CSV, read in the browser), `/settings` (webhook address, theme, delete everything), `/privacy`, `/plans` (planned prices, nothing sold, sends nothing; words in app/plans/text.ts, linked from the footer and the first page). `/profile` redirects to `/start`. Owner mode: access code in page memory only (app/session.tsx, which also holds the open list).
- Prepared drafts (PF-17): `npm run demo:drafts` (lib/eval/demoDraftsRun.ts) writes accepted AI drafts for the demo leads to lib/demo/preparedDrafts.json; lib/demo/prepared.ts decides what is shown (demo lead, its example's own description, today's checks pass). The browser tests' build swaps in fixtures/demo/preparedDrafts.json (hand-written, next.config.ts). The reviewer's read is docs/quality/demo-drafts-review-2026-12-05.md; tests/demoDraftsReview.test.ts holds the file to it. To check the demo with the real file in a browser: `npx playwright test -c playwright.filled.config.ts` (not part of `npm run e2e`; its screenshots go to e2e/screenshots/pf-18/, not committed).
- Narrow screens (PF-9): the profile on /results folds (app/results/ProfileFold.tsx); below 640px a lead is a compact row (app/RankedList.tsx; app/useMedia.ts). The browser tests measure both (e2e/polish.e2e.ts) and print where the first row starts: on the Mac 357.5px (example) and 373.5px (searched, saved), limit 422; GitHub's Linux wraps text a little more. Their screenshots are in docs/rounds/pf-9/ (`--update-snapshots=all` takes them again). The contact on /privacy is `CONTACT` in app/privacy/text.ts.
- Frame: app/Shell.tsx (sidebar; on a phone a drawer), app/TopBar.tsx, app/Drawer.tsx (modal dialog for the phone menu and the lead panel). Table logic: lib/results/table.ts; plain-words reasons: app/results/plainReason.ts.
- Workspace (lib/workspace/store.ts): saved in the browser's storage under keys starting `pipefinch.`; a change to what is kept or sent changes app/privacy/text.ts too. It also holds the board's marks (lib/workspace/board.ts), by lead; a lead is on the board only after "Add to outreach" (PF-35), and its mark goes when no saved list holds its lead any more. An imported file is a list of its own, named "Imported: {file name}".
- Look: tokens and shared classes in app/globals.css, light and dark; Inter via next/font (app/layout.tsx); contrast checked by tests/theme.test.ts.
- Webhook (lib/crm/webhook.ts, docs/CRM-WEBHOOK.md): from the browser, after a confirm step; no email addresses, keys or access code. https only, except `http://localhost` or `127.0.0.1` from a page that itself runs there (PF-10; app/useOwnComputer.ts). Tried for real on 2026-12-05 with a webhook.site test address; the receiver must accept requests from a web page (CORS). No CRM and no n8n has been tried.
- README.md (approved 2026-12-05) shows three pictures from docs/img/; to take them again: `npx playwright test e2e/readme.e2e.ts --project=desktop --update-snapshots=all`.
- Downloads: a lead with only a full name is split (lib/leads/names.ts) and marked in "Pipefinch name split". A city the record holds in small letters is written with capitals (`cityName`, lib/leads/display.ts).
- Documents: README.md, docs/CASE-STUDY.md (approved 2026-12-05; PF-31's changed sentences approved by the reviewer the same day), docs/BUSINESS-CASE.md (approved 2026-12-05; tests/businessCase.test.ts holds its numbers), docs/LAUNCH-CHECKLIST.md.
- Demo data: five examples in five markets with 8 invented leads each (lib/demo/examples.ts, exampleLeads.ts); a demo search with the user's own profile ranks all 40. The older 20 leads (lib/demo/leads.ts) are for tests. T1 to T5 are in lib/eval/businesses.ts.
- Eval: `npm run eval:icp -- --dry` and `npm run eval:email -- --dry` on saved answers (fixtures/groq). The profile eval asks about T1 to T5 and the held-out H1 to H3 (lib/eval/cases.ts) and counts them apart. Real runs need `ICP_EVAL_GO=yes` / `EMAIL_EVAL_GO=yes` from the owner. `--only <id>` runs one item (a real run: exactly one request). Under the profile table: the two match counts, the field score (checks passed), then one line for why each rule failed (lib/eval/explain.ts).
- A failed AI call explains itself in one line (eval output and server log, lib/ai/failure.ts); the evals add the start of Groq's `failed_generation` when it comes. tests/answerFormat.test.ts guards what the answer formats may hold: no `null`, no unions. "No value" is `"none"` (lib/icp/proposal.ts).

## Known limits

- **A new ranking of a profile can remove a note without asking.** The board follows the saved list: a lead that the new ranking no longer holds leaves the board with its status, date and note (accepted by the reviewer, PF-28). A profile pushed out by the 20-profile limit takes its marks with it too.

## Not built yet

- A lasting, shared store for the cap counter (it is in memory now).
- Own provider keys on the Settings page, Apollo, email verifier route, sending to HubSpot directly, Gmail drafts, dashboard.
- Company-domain and title-word exclusions on the profile page.

## Next (docs/PLAN.md)

The reviewer writes the next round.

## Before 10 December

The only open owner step before 10 December (docs/LAUNCH-CHECKLIST.md):

- **Rotate the access code** (left for now, the owner's decision of 2026-12-05).

The n8n try of "Send to my CRM" is closed (PF-31): the owner chose a real test without n8n, and it passed. The n8n steps in docs/CRM-WEBHOOK.md stay unapproved by the owner: read by the reviewer, not by the owner, and not tried against a running n8n.

## Waiting for the owner

None of these is a step that has to happen before 10 December.

- The GitHub token, renewed on 2026-12-05, runs for about 90 days from then (early March 2027).
- In the example env file (the builder may not open it): check that it names `AI_DAILY_CALL_CAP`. The model comment of PF-9 part F is done (c6c06bb).
- Make sure the access code in `.env.local`, if set, has at least 24 characters.
- Send HubSpot's list of Industry options; until then HubSpot's "Industry" column is almost always empty.
- Points to settle on the first approved live call: docs/DECISIONS.md, "Unclear in the docs". CSV imports are untested in HubSpot, Pipedrive and Apollo.

## Good to know

- First browser test on a new machine: `npm run e2e:install`.
- Test server uses port 3200, with an invented access code and data and AI off.
- The deny rules refuse any command that names an env file, even to leave it out.
